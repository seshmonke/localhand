/**
 * `ScreenState` renders the heading, so the owning page makes the already
 * rendered heading programmatically focusable instead of duplicating markup.
 */
export function focusOrderListStateHeading(container: HTMLElement | null): void {
  const heading = container?.querySelector<HTMLElement>("h2");
  if (!heading) {
    return;
  }
  heading.tabIndex = -1;
  heading.focus();
}
