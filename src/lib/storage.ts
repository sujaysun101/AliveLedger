// Client-side persistence keyed by userId.
// Designed as a clean adapter boundary so workspace data works on Vercel without
// requiring an external database yet. To wire Postgres or the Kotlin backend in
// `backend/`, replace the read/write helpers here with API fetch calls.

import {
  DEFAULT_LEDGER,
  DEFAULT_SCENARIOS,
  DEFAULT_SETTINGS,
  DEFAULT_SNAPSHOT,
  type LedgerEntry,
  type Scenario,
  type SnapshotInputs,
  type WorkspaceSettings,
} from "./finance";

function key(uid: string, slot: string): string {
  return `aliveledger:v1:${uid}:${slot}`;
}

function readJson<T>(storageKey: string, fallback: T): T {
  if (typeof window === "undefined") return fallback;
  try {
    const raw = window.localStorage.getItem(storageKey);
    if (!raw) return fallback;
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

function writeJson<T>(storageKey: string, value: T): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(storageKey, JSON.stringify(value));
  } catch {
    // Ignore quota errors gracefully
  }
}

export function loadSnapshot(uid: string): SnapshotInputs {
  return readJson<SnapshotInputs>(key(uid, "snapshot"), DEFAULT_SNAPSHOT);
}

export function saveSnapshot(uid: string, data: SnapshotInputs): void {
  writeJson(key(uid, "snapshot"), data);
}

export function loadScenarios(uid: string): Scenario[] {
  return readJson<Scenario[]>(key(uid, "scenarios"), DEFAULT_SCENARIOS);
}

export function saveScenarios(uid: string, data: Scenario[]): void {
  writeJson(key(uid, "scenarios"), data);
}

export function loadLedger(uid: string): LedgerEntry[] {
  return readJson<LedgerEntry[]>(key(uid, "ledger"), DEFAULT_LEDGER);
}

export function saveLedger(uid: string, data: LedgerEntry[]): void {
  writeJson(key(uid, "ledger"), data);
}

export function loadSettings(uid: string, defaults?: Partial<WorkspaceSettings>): WorkspaceSettings {
  return readJson<WorkspaceSettings>(key(uid, "settings"), {
    ...DEFAULT_SETTINGS,
    ...defaults,
  });
}

export function saveSettings(uid: string, data: WorkspaceSettings): void {
  writeJson(key(uid, "settings"), data);
}

export function resetWorkspaceData(uid: string): void {
  if (typeof window === "undefined") return;
  for (const slot of ["snapshot", "scenarios", "ledger", "settings"]) {
    window.localStorage.removeItem(key(uid, slot));
  }
}
