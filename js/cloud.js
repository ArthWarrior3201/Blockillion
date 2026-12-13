// Accounts (Google / Discord), cloud saves, usernames and the leaderboard, via Supabase.
// Everything here is optional: when the service can't be reached the game keeps working
// offline with the local save.
import { SUPABASE } from './config.js';

const listeners = new Set();
let sb = null;
let pushTimer = null;
let pendingPush = null;

export const cloud = {
  available: false, // client library loaded and configured
  user: null, // signed-in auth user
  profile: null, // row from public.profiles
  provider: null, // 'google' | 'discord'
  setupMissing: false, // tables not created yet (schema.sql not run)

  onChange(fn) { listeners.add(fn); return () => listeners.delete(fn); },
  emit() { for (const fn of listeners) { try { fn(this); } catch (e) { console.warn(e); } } },

  async init() {
    if (!window.supabase || !SUPABASE.url || !SUPABASE.key) return;
    try {
      sb = window.supabase.createClient(SUPABASE.url, SUPABASE.key, {
        auth: { flowType: 'pkce', persistSession: true, autoRefreshToken: true, detectSessionInUrl: true },
      });
      this.available = true;
      sb.auth.onAuthStateChange((event, session) => {
        // Defer: running Supabase calls inside this callback can deadlock the auth lock.
        setTimeout(() => this.setSession(session, event), 0);
      });
      const { data } = await sb.auth.getSession();
      await this.setSession(data.session, 'INITIAL');
      // Tidy the address bar after an OAuth redirect.
      if (/[?&](code|error)=/.test(location.search) || /access_token|error_description/.test(location.hash)) {
        const err = new URLSearchParams(location.search).get('error_description') || new URLSearchParams(location.hash.slice(1)).get('error_description');
        history.replaceState(null, '', location.pathname);
        if (err) this.lastError = err;
      }
    } catch (e) {
      console.warn('Cloud unavailable', e);
      this.available = false;
    }
  },

  async setSession(session, event) {
    const user = session ? session.user : null;
    if ((user && user.id) === (this.user && this.user.id) && event !== 'INITIAL' && event !== 'USER_UPDATED') return;
    this.user = user;
    this.provider = user ? (user.app_metadata && user.app_metadata.provider) || null : null;
    this.profile = null;
    if (user) await this.loadProfile();
    this.emit();
  },

  async signIn(provider) {
    if (!sb) throw new Error('Login is unavailable right now.');
    const redirectTo = location.origin + location.pathname;
    const { error } = await sb.auth.signInWithOAuth({ provider, options: { redirectTo } });
    if (error) throw error;
  },

  async signOut() {
    if (!sb) return;
    await this.flush();
    await sb.auth.signOut();
    this.user = null; this.profile = null;
    this.emit();
  },

  async loadProfile() {
    if (!sb || !this.user) return null;
    const { data, error } = await sb.from('profiles').select('*').eq('id', this.user.id).maybeSingle();
    if (error) { this.noteError(error); return null; }
    if (data) { this.profile = data; return data; }
    const ins = await sb.from('profiles').insert({ id: this.user.id }).select().single();
    if (ins.error) { this.noteError(ins.error); return null; }
    this.profile = ins.data;
    return ins.data;
  },

  noteError(error) {
    if (error && (error.code === 'PGRST205' || error.code === '42P01' || /schema cache|does not exist/i.test(error.message || ''))) this.setupMissing = true;
    console.warn('Cloud error', error);
  },

  // ---- usernames ----
  validName(name) { return /^[A-Za-z0-9_]{3,16}$/.test(name); },
  nextChangeDate() {
    const p = this.profile;
    if (!p || !p.username || !p.username_changed_at) return null;
    const d = new Date(p.username_changed_at);
    d.setDate(d.getDate() + SUPABASE.usernameDays);
    return d > new Date() ? d : null;
  },
  async isAvailable(name) {
    if (!sb || !this.validName(name)) return false;
    const { data, error } = await sb.rpc('username_available', { name });
    if (error) { this.noteError(error); return null; }
    return !!data;
  },
  async setUsername(name) {
    if (!sb || !this.user) throw new Error('Log in first.');
    if (!this.validName(name)) throw new Error('Use 3-16 letters, numbers or _');
    const { data, error } = await sb.from('profiles').update({ username: name }).eq('id', this.user.id).select().single();
    if (error) {
      const m = error.message || '';
      if (error.code === '23505') throw new Error('That username is taken.');
      const lock = m.match(/USERNAME_LOCKED:(\d{4}-\d{2}-\d{2})/);
      if (lock) throw new Error(`You can change your username again on ${new Date(lock[1] + 'T00:00:00').toLocaleDateString()}.`);
      this.noteError(error);
      throw new Error('Could not save the username. Try again.');
    }
    this.profile = data;
    this.emit();
    return data;
  },

  // ---- cloud save ----
  async loadSave() {
    if (!sb || !this.user) return null;
    const { data, error } = await sb.from('saves').select('data, updated_at').eq('user_id', this.user.id).maybeSingle();
    if (error) { this.noteError(error); return null; }
    return data;
  },
  // Debounced: the latest save and stats are pushed a few seconds after the last change.
  queuePush(save, stats) {
    if (!sb || !this.user || this.setupMissing) return;
    pendingPush = { save, stats };
    clearTimeout(pushTimer);
    pushTimer = setTimeout(() => this.flush(), 4000);
  },
  async flush() {
    clearTimeout(pushTimer);
    if (!pendingPush || !sb || !this.user) return;
    const { save, stats } = pendingPush;
    pendingPush = null;
    const uid = this.user.id;
    const [a, b] = await Promise.all([
      sb.from('saves').upsert({ user_id: uid, data: save }),
      sb.from('profiles').update(stats).eq('id', uid),
    ]);
    if (a.error) this.noteError(a.error);
    if (b.error) this.noteError(b.error);
    else if (this.profile) Object.assign(this.profile, stats);
  },

  // ---- leaderboard ----
  async leaderboard(column, limit = 50) {
    if (!sb) return null;
    const { data, error } = await sb.from('profiles')
      .select('id, username, head_seed, level, stars, deepest_dig, endless_best, total_score')
      .not('username', 'is', null)
      .order(column, { ascending: false })
      .order('updated_at', { ascending: true })
      .limit(limit);
    if (error) { this.noteError(error); return null; }
    return data;
  },
  async rankOf(column, value) {
    if (!sb) return null;
    const { count, error } = await sb.from('profiles').select('id', { count: 'exact', head: true })
      .not('username', 'is', null).gt(column, value);
    if (error) return null;
    return (count || 0) + 1;
  },
};
