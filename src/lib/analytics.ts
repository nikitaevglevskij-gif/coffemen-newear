declare global {
  interface Window {
    ym?: (counterId: number, method: "reachGoal", goal: string) => void;
  }
}

// Reuse the existing counter from index.html; do not initialize another one.
export function trackTipsBankClick(): void {
  try {
    window.ym?.(115399223, "reachGoal", "tips_bank_click");
  } catch {
    // A blocked or unavailable counter must never prevent the bank link opening.
  }
}
