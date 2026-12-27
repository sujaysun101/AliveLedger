"use client";

import { useCallback, useSyncExternalStore } from "react";

const listeners = new Set<() => void>();
const snapshotCache = new Map<string, { raw: string | null; value: unknown }>();

function emitChange() {
  for (const listener of listeners) listener();
}

function subscribe(callback: () => void): () => void {
  listeners.add(callback);
  const onStorage = () => {
    snapshotCache.clear();
    callback();
  };
  if (typeof window !== "undefined") {
    window.addEventListener("storage", onStorage);
  }
  return () => {
    listeners.delete(callback);
    if (typeof window !== "undefined") {
      window.removeEventListener("storage", onStorage);
    }
  };
}

export function useWorkspaceStore<T>(
  uid: string,
  slot: string,
  fallback: T
): [T, (next: T | ((prev: T) => T)) => void] {
  const storageKey = `aliveledger:v1:${uid}:${slot}`;

  const getSnapshot = useCallback((): T => {
    if (typeof window === "undefined") return fallback;
    try {
      const raw = window.localStorage.getItem(storageKey);
      const cached = snapshotCache.get(storageKey);
      if (cached && cached.raw === raw) {
        return cached.value as T;
      }
      const parsed = raw ? (JSON.parse(raw) as T) : fallback;
      snapshotCache.set(storageKey, { raw, value: parsed });
      return parsed;
    } catch {
      return fallback;
    }
  }, [storageKey, fallback]);

  const getServerSnapshot = useCallback((): T => fallback, [fallback]);

  const value = useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot);

  const setValue = useCallback(
    (next: T | ((prev: T) => T)) => {
      if (typeof window === "undefined") return;
      const current = getSnapshot();
      const resolved =
        typeof next === "function" ? (next as (prev: T) => T)(current) : next;
      try {
        const raw = JSON.stringify(resolved);
        window.localStorage.setItem(storageKey, raw);
        snapshotCache.set(storageKey, { raw, value: resolved });
      } catch {
        // Ignore quota errors gracefully
      }
      emitChange();
    },
    [storageKey, getSnapshot]
  );

  return [value, setValue];
}

export function clearWorkspaceCache(uid: string) {
  const prefix = `aliveledger:v1:${uid}:`;
  for (const k of Array.from(snapshotCache.keys())) {
    if (k.startsWith(prefix)) snapshotCache.delete(k);
  }
  emitChange();
}
