"use client";

import { useSyncExternalStore } from "react";

const subscribeNever = () => () => {};

/**
 * Read a browser-only value (feature detection, platform, media queries that
 * never change) without a setState-in-effect round trip. Renders `server`
 * during SSR and hydration, then the real value. `get` must return a stable
 * primitive or a cached object.
 */
export function useClientValue<T>(get: () => T, server: T): T {
  return useSyncExternalStore(subscribeNever, get, () => server);
}

/** Apple keyboards show ⌘ for the palette shortcut; everything else shows Ctrl. */
export const detectMac = () => /Mac|iPhone|iPad/.test(navigator.platform || navigator.userAgent);

let webgl: boolean | undefined;
export function detectWebGL(): boolean {
  if (webgl === undefined) {
    try {
      const c = document.createElement("canvas");
      webgl = !!(c.getContext("webgl2") || c.getContext("webgl"));
    } catch {
      webgl = false;
    }
  }
  return webgl;
}
