interface CooldownState {
  active: boolean;
  unlocksAt: number | null;
  triggeredAt: number | null;
}

let state: CooldownState = {
  active: false,
  unlocksAt: null,
  triggeredAt: null,
};

export function getCooldownStatus(): CooldownState {
  if (state.active && state.unlocksAt && Date.now() > state.unlocksAt) {
    state = { active: false, unlocksAt: null, triggeredAt: null };
  }
  return { ...state };
}

export function activateCooldown(): void {
  const hoursToLock = 4 + Math.random() * 2;
  state = {
    active: true,
    unlocksAt: Date.now() + hoursToLock * 3600 * 1000,
    triggeredAt: Date.now(),
  };
}
