// @ts-nocheck
/* Clean slate for the experiments (t434u, 10 Dec 2026). Will's settings became the defaults for everyone, so anything
   stored before this release ('zuli.exp', 'zuli.avatars', the panel position) is discarded once per browser and the
   version marker is written. Imported first by lib/avatars.ts and lib/exp.ts so it runs before either reads storage.
   Bump EXP_VERSION to wipe everyone's experiment settings again the next time defaults change. */
export const EXP_VERSION = 2
const VK = 'zuli.exp.v'
try {
  if (typeof localStorage !== 'undefined' && localStorage.getItem(VK) !== String(EXP_VERSION)) {
    for (const k of ['zuli.exp', 'zuli.avatars', 'zuli.exp.pos']) localStorage.removeItem(k)
    localStorage.setItem(VK, String(EXP_VERSION))
  }
} catch { /* storage blocked: defaults apply anyway */ }
