-- My eyes only: a locked folder is now hidden by name too, not just its links. Until My eyes
-- only is opened with the PIN in this browser, a locked folder's row (name, icon and all) can't
-- be read, so the sidebar shows one "My eyes only" entry where the locked folders were.
--
-- Opening My eyes only is stored like opening a folder: a vault_unlocks row whose folder_id is
-- 00000000-0000-0000-0000-000000000001, which no real folder has (the all-zero id stays "PIN
-- just checked"). unlock_vault, keep_folder_open and lock_vault already handle it as it is,
-- and it expires after the same 15 idle minutes. Opening it opens each locked folder too (the
-- app does that with the same PIN), so folder_is_open and the links' policies are unchanged.
--
-- Folder names stay unique per account, so creating a folder with a hidden folder's exact
-- name is still refused; the app words that as "you already have a folder with that name".
-- Run after 20261202010000_saved_searches.sql.

/** Whether this locked folder may be read here: it, or My eyes only, is open in this browser. */
create or replace function public.locked_folder_visible(folder uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.vault_unlocks u
    where u.user_id = auth.uid()
      and u.session_id = public.current_session_id()
      and u.folder_id in (folder, '00000000-0000-0000-0000-000000000001'::uuid)
      and u.expires_at > now()
  );
$$;

-- ─── Locked folders: unreadable until My eyes only is open ──────────────────
-- Links filed into a folder check that the folder is readable (the policies on links), so a
-- closed locked folder takes no links, as before (folder_is_open already refused them).

drop policy if exists "Users see their own folders" on public.collections;
create policy "Users see their own folders"
  on public.collections for select
  to authenticated
  using ((select auth.uid()) = user_id and (not is_locked or public.locked_folder_visible(id)));

-- ─── What the app may still know about hidden folders, without names ───────

/**
 * Whether this id is one of the user's locked folders. Lets a link to a hidden folder show
 * the My eyes only lock screen instead of "not found", without revealing anything else.
 */
create or replace function public.is_locked_folder(folder uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.collections c
    where c.id = folder and c.user_id = auth.uid() and c.is_locked
  );
$$;

/**
 * { hasPin, blockedUntil, openFolders, pinChecked, lockedFolders } for this browser.
 * openFolders includes My eyes only's id while it's open. lockedFolders is how many folders
 * are locked: a count only, for the profile page, since their rows may be hidden.
 */
create or replace function public.vault_status()
returns json
language sql
stable
security definer
set search_path = ''
as $$
  select json_build_object(
    'hasPin', exists (select 1 from public.vaults where user_id = auth.uid()),
    'blockedUntil', (
      select v.blocked_until from public.vaults v where v.user_id = auth.uid() and v.blocked_until > now()
    ),
    'openFolders', coalesce((
      select json_agg(u.folder_id)
      from public.vault_unlocks u
      where u.user_id = auth.uid()
        and u.session_id = public.current_session_id()
        and u.expires_at > now()
        and u.folder_id <> '00000000-0000-0000-0000-000000000000'
    ), '[]'::json),
    'pinChecked', public.vault_is_unlocked(),
    'lockedFolders', (
      select count(*) from public.collections c where c.user_id = auth.uid() and c.is_locked
    )
  );
$$;

-- The select policy calls locked_folder_visible as the signed-in user, so they may run it.
revoke all on function public.locked_folder_visible(uuid) from public, anon;
revoke all on function public.is_locked_folder(uuid) from public, anon;
grant execute on function public.locked_folder_visible(uuid) to authenticated;
grant execute on function public.is_locked_folder(uuid) to authenticated;
