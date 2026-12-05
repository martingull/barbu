import type { Page } from "@playwright/test";

export function measureDrillLayout(page: Page) {
  return page.locator(".table-play-surface").evaluate(surface => {
    const bounds = (element: Element) => {
      const { x, y, width, height } = element.getBoundingClientRect();
      return [x, y, width, height].map(value => Math.round(value * 10) / 10);
    };
    const region = (selector: string) => bounds(surface.querySelector(selector)!);
    return { header: bounds(document.querySelector(".table-play-topbar")!),
      summary: region(".full-hand-summary, .reference-hand"),
      cells: Array.from(surface.querySelectorAll(".full-hand-summary-row > div, .reference-hand .hand"), bounds),
      table: region(".card-table"), feedback: region(".coach-feedback"),
      hand: region(".drill-hand"), actions: region(".action-row") };
  });
}
