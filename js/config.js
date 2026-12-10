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
