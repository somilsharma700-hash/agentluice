/** Password step-up window for sensitive (money/team) actions. */
export const STEP_UP_MINUTES = 5;
export const stepUpValid = (until: Date | null | undefined, now = new Date()): boolean =>
  !!until && until > now;
