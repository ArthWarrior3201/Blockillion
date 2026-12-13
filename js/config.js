// Blockillion configuration.
export const LIVE = {
  // Live rarity: every correct answer is counted on a shared, free counter service.
  // When a prompt has collected `minAnswers` answers, the game automatically switches
  // that prompt from ESTIMATED rarity to LIVE rarity based on what real players said.
  enabled: true,
  // Free, no-signup counter API (https://abacus.jasoncameron.dev). Swap for your own if you like.
  base: 'https://abacus.jasoncameron.dev',
  namespace: 'blockillion-v1',
  minAnswers: 100,
  // Smoothing: how many "virtual answers" the estimate is worth once live.
  // Keeps rarity stable while live data is still thin.
  prior: 25,
  // Players needed on a dig before "You beat X% of players" is shown.
  minPlaysForPercentile: 10,
  timeoutMs: 2500,
};

// Accounts, cloud saves and the leaderboard (https://supabase.com).
// The publishable key is meant to be public: row level security in supabase/schema.sql
// decides what each player may read and write.
export const SUPABASE = {
  url: 'https://ogcefxcnwffourdtjrab.supabase.co',
  key: 'sb_publishable_N1Csr9YnS_Ex8PJW3sd9TQ_H0tpWlUZ',
  usernameDays: 50,
  // Google sign-in redirects straight to Google and back to this site, so Google shows this
  // site instead of the Supabase address. In Google Cloud, add the site URL
  // (https://arthwarrior3201.github.io/Blockillion/) as an Authorised redirect URI, and in
  // Supabase add this ID under Authentication -> Providers -> Google -> Authorized Client IDs.
  googleClientId: '537156927224-3d0gt5lppols1iqjdiavhcb0ile52d3p.apps.googleusercontent.com',
};
