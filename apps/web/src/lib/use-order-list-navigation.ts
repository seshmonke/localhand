import { useEffect, useMemo } from "react";
import { useLocation, useNavigate } from "react-router";
import {
  buildOrderListSearch,
  clearOrderListTrail,
  hasStrayOrderListParams,
  nextOrderListTrail,
  previousOrderListTrail,
  readOrderListUrlCursor,
  syncOrderListTrail,
} from "./order-list-navigation.js";
import type { OrderListScope } from "./queries.js";

/** URL cursor, session cursor trail and URL normalization for order lists. */
export function useOrderListNavigation(scope: OrderListScope) {
  const location = useLocation();
  const navigate = useNavigate();
  const cursor = readOrderListUrlCursor(location.search);
  // Synced during render so the trail and the page always agree: a deep link
  // resets history, while back from a card keeps it.
  const trail = useMemo(() => syncOrderListTrail(scope, cursor), [scope, cursor]);
  const prevAvailable = trail.previous.length > 0;

  useEffect(() => {
    if (hasStrayOrderListParams(location.search)) {
      navigate(
        { pathname: location.pathname, search: buildOrderListSearch(location.search, cursor) },
        { replace: true },
      );
    }
  }, [cursor, location.pathname, location.search, navigate]);

  function goTo(nextCursor: string | null) {
    navigate({
      pathname: location.pathname,
      search: buildOrderListSearch(location.search, nextCursor),
    });
  }

  return {
    cursor,
    prevAvailable,
    next(nextCursor: string) {
      nextOrderListTrail(scope, cursor, nextCursor);
      goTo(nextCursor);
    },
    prev() {
      const target = previousOrderListTrail(scope);
      if (!target) {
        return;
      }
      goTo(target.cursor);
    },
    reset() {
      clearOrderListTrail(scope);
      goTo(null);
    },
  };
}
