"use client";

import { useCallback, useSyncExternalStore } from "react";

/** Comparison tray persisted in localStorage and shared across tabs. */
const KEY = "twi.compare.v1";
export const COMPARE_MAX = 4;
const EVENT = "twi:compare";
const EMPTY: string[] = [];

let cache: { raw: string | null; value: string[] } = { raw: null, value: EMPTY };

function read(): string[] {
  if (typeof window === "undefined") return EMPTY;
  const raw = window.localStorage.getItem(KEY);
  if (raw === cache.raw) return cache.value;
  let value: string[] = EMPTY;
  try {
    const parsed = raw ? JSON.parse(raw) : [];
    if (Array.isArray(parsed)) value = parsed.filter((s): s is string => typeof s === "string").slice(0, COMPARE_MAX);
  } catch {
    value = EMPTY;
  }
  cache = { raw, value };
  return value;
}

function write(list: string[]) {
  window.localStorage.setItem(KEY, JSON.stringify(list.slice(0, COMPARE_MAX)));
  window.dispatchEvent(new Event(EVENT));
}

function subscribe(cb: () => void) {
  const onStorage = (e: StorageEvent) => e.key === KEY && cb();
  window.addEventListener("storage", onStorage);
  window.addEventListener(EVENT, cb);
  return () => {
    window.removeEventListener("storage", onStorage);
    window.removeEventListener(EVENT, cb);
  };
}

export function useCompare() {
  const items = useSyncExternalStore(subscribe, read, () => EMPTY);
  const has = useCallback((slug: string) => items.includes(slug), [items]);
  const add = useCallback((slug: string) => {
    const cur = read();
    if (cur.includes(slug) || cur.length >= COMPARE_MAX) return false;
    write([...cur, slug]);
    return true;
  }, []);
  const remove = useCallback((slug: string) => write(read().filter((s) => s !== slug)), []);
  const toggle = useCallback((slug: string) => (read().includes(slug) ? (write(read().filter((s) => s !== slug)), true) : add(slug)), [add]);
  const set = useCallback((list: string[]) => write([...new Set(list)]), []);
  const clear = useCallback(() => write([]), []);
  return { items, has, add, remove, toggle, set, clear, full: items.length >= COMPARE_MAX };
}
