// Mobile-only strings for the workspace screens (web strings come from ../web).
// `ru` defines the key set; kk and en must match it.
const ru = {};

type Keys = Record<keyof typeof ru, string>;
const kk: Keys = {};
const en: Keys = {};

export const workspaceStrings = { ru, kk, en };
