import type { Json } from "./supabase/database.types";

/**
 * The PIN that locks folders ("the vault"). The rules live in the database
 * (supabase/migrations/*_locked_folders.sql, *_folder_pin_per_visit.sql and *_my_eyes_only.sql);
 * this is what the app sees of them.
 *
 * A locked folder works like a password-protected folder: the PIN opens that one
 * folder for one visit, and it locks again after a quiet spell or when the tab is closed.
 */

/**
 * "My eyes only": the sidebar entry that holds every locked folder. Until it's opened with the
 * PIN, the page never receives a locked folder's name. Opening it is stored like opening a
 * folder (a vault_unlocks row), under this id, which no real folder has. The all-zero id is
 * already taken by "PIN just checked".
 */
export const EYES_ONLY_ID = "00000000-0000-0000-0000-000000000001";

export type VaultStatus = {
  /** A PIN has been set for this account. */
  hasPin: boolean;
  /** Too many wrong tries: PIN entry is paused until then, or null. */
  blockedUntil: string | null;
  /** Locked folders opened with the PIN in this browser, for the current visit. */
  openFolders: string[];
  /** My eyes only is open in this browser, so locked folders are listed (by name) under it. */
  eyesOnlyOpen: boolean;
  /** The PIN was checked in this browser moments ago (to lock a folder, or change the PIN). */
  pinChecked: boolean;
  /** How many folders are locked. The database hides their rows while My eyes only is closed. */
  lockedFolders: number;
};

export function readVaultStatus(value: Json | null): VaultStatus {
  const raw = (value && typeof value === "object" && !Array.isArray(value) ? value : {}) as Record<string, unknown>;
  const open = Array.isArray(raw.openFolders) ? raw.openFolders.filter((id): id is string => typeof id === "string") : [];
  return {
    hasPin: raw.hasPin === true,
    blockedUntil: typeof raw.blockedUntil === "string" && raw.blockedUntil ? raw.blockedUntil : null,
    openFolders: open.filter((id) => id !== EYES_ONLY_ID),
    eyesOnlyOpen: open.includes(EYES_ONLY_ID),
    pinChecked: raw.pinChecked === true,
    lockedFolders: typeof raw.lockedFolders === "number" ? raw.lockedFolders : 0,
  };
}

/**
 * The folders a page may show by name: locked folders stay out (name, icon and all) until
 * My eyes only is open. The database already hides those rows (*_my_eyes_only.sql); pages
 * still run this on the server, so a hidden name never reaches the browser either way.
 */
export function visibleFolders<T extends { is_locked: boolean }>(folders: T[], vault: VaultStatus): T[] {
  return vault.eyesOnlyOpen ? folders : folders.filter((folder) => !folder.is_locked);
}

export type VaultResult =
  | { ok: true }
  | {
      ok: false;
      message: string;
      /** Wrong tries left before a pause. */
      attemptsLeft?: number;
      blockedUntil?: string | null;
      /** Removing a forgotten PIN needs a fresh sign-in with the password. */
      signInAgain?: boolean;
    };
