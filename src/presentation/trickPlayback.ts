type ReviewPlayback = { automatic: boolean; key: string };

export const trickReviewDelay = 2400;

// The review button remains the only advancing action; the timer is presentation-only.
export function autoAdvanceReview(button: HTMLButtonElement, initial: ReviewPlayback) {
  let config = initial;
  let timer: ReturnType<typeof setTimeout> | undefined;
  let hidden = document.hidden;
  function cancel() {
    if (timer !== undefined) clearTimeout(timer);
    timer = undefined;
  }
  function schedule() {
    cancel();
    if (!config.automatic || hidden) return;
    timer = setTimeout(() => {
      timer = undefined;
      if (button.isConnected && !button.disabled && !document.hidden) button.click();
    }, trickReviewDelay);
  }
  function visibility() { hidden = document.hidden; schedule(); }
  function pageHide() { hidden = true; cancel(); }
  function pageShow() { visibility(); }
  button.addEventListener("click", cancel);
  document.addEventListener("visibilitychange", visibility);
  window.addEventListener("pagehide", pageHide);
  window.addEventListener("pageshow", pageShow);
  schedule();
  return {
    update(next: ReviewPlayback) {
      if (next.automatic === config.automatic && next.key === config.key) return;
      config = next;
      schedule();
    },
    destroy() {
      cancel();
      button.removeEventListener("click", cancel);
      document.removeEventListener("visibilitychange", visibility);
      window.removeEventListener("pagehide", pageHide);
      window.removeEventListener("pageshow", pageShow);
    }
  };
}
