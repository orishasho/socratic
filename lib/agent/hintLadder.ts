import type { HintLevel, SessionState } from "./session";

/** Stuck Signals needed per Hint Ladder level. */
export const SIGNALS_PER_LEVEL = 2;

/** Registers one Stuck Signal and returns the ladder state after it. */
export function climb(state: Pick<SessionState, "stuckSignals">): { stuckSignals: number; hintLevel: HintLevel } {
  const stuckSignals = state.stuckSignals + 1;
  const hintLevel = Math.min(4, 1 + Math.floor(stuckSignals / SIGNALS_PER_LEVEL)) as HintLevel;
  return { stuckSignals, hintLevel };
}

/** Ends the Stuck Point: the ladder starts again from level 1. */
export const RESET = { stuckSignals: 0, hintLevel: 1 as HintLevel };
