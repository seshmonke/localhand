import { cn } from "@localhand/ui";
import { useCallback, useState } from "react";

export type OrderListAnnouncement = {
  message: string;
  sequence: number;
};

export function useOrderListAnnouncement(initialMessage = "") {
  const [announcement, setAnnouncement] = useState<OrderListAnnouncement>({
    message: initialMessage,
    sequence: 0,
  });
  const announce = useCallback((message: string) => {
    setAnnouncement((previous) => ({ message, sequence: previous.sequence + 1 }));
  }, []);
  return { announcement, announce };
}

/**
 * Two persistent polite regions take turns. Re-writing identical text into one
 * region does not change the DOM, so screen readers stay silent when two
 * neighbouring pages contain the same number of orders.
 */
export function OrderListLiveRegion({ announcement }: { announcement: OrderListAnnouncement }) {
  const firstActive = announcement.sequence % 2 === 0;
  const firstMessage = firstActive ? announcement.message : "";
  const secondMessage = firstActive ? "" : announcement.message;
  return (
    <>
      <output aria-live="polite" className={liveRegionClass(firstMessage)} data-order-list-live="">
        {firstMessage}
      </output>
      <output aria-live="polite" className={liveRegionClass(secondMessage)} data-order-list-live="">
        {secondMessage}
      </output>
    </>
  );
}

function liveRegionClass(message: string): string {
  return cn("block text-sm font-semibold", message ? "" : "sr-only");
}
