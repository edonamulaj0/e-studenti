"use client";

import { useLayoutEffect, useRef, useSyncExternalStore } from "react";

const noSubscribe = () => () => {};

/**
 * A value that only exists in the browser (storage, the URL, `navigator`).
 * While prerendering and hydrating it is `serverValue`, so the first client
 * render matches the static HTML; React then re-renders with `read()`.
 * `read` must return a primitive, or the same object each time.
 */
export function useClientValue(read, serverValue) {
  return useSyncExternalStore(noSubscribe, read, () => serverValue);
}

/** `window.location.search` in the browser, `null` while prerendering and hydrating. */
export function useLocationSearch() {
  return useClientValue(() => window.location.search, null);
}

/**
 * A ref that always holds the latest `value`, for event listeners and timers
 * set up once that must call the current callback.
 */
export function useLatest(value) {
  const ref = useRef(value);
  useLayoutEffect(() => {
    ref.current = value;
  });
  return ref;
}

/** One query parameter of the current address; `null` if absent, and while prerendering and hydrating. */
export function useSearchParam(name) {
  return useClientValue(() => new URLSearchParams(window.location.search).get(name), null);
}
