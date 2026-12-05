// Opening, editing and autosaving one character sheet. Used on its own page and
// inside a game room.
import { useCallback, useEffect, useRef, useState } from 'react';
import { createCharacter } from './data/character';
import type { CharacterData, CharacterTypeId } from './data/types';
import { type CharacterStore, StoreError, newCharacterId } from './store';

export interface OpenSheet {
  id: string;
  data: CharacterData;
}

export type SaveState = { kind: 'saved' } | { kind: 'pending' } | { kind: 'saving' } | { kind: 'error'; message: string; conflict: boolean };

const SAVE_DELAY_MS = 800;

export function useSheetEditor(store: CharacterStore, describeError: (e: unknown) => string) {
  const [open, setOpen] = useState<OpenSheet | null>(null);
  const [save, setSave] = useState<SaveState>({ kind: 'saved' });

  const latest = useRef<OpenSheet | null>(null);
  const savedVersion = useRef(0);
  const dirty = useRef(false);
  const inFlight = useRef<Promise<void> | null>(null);
  const timer = useRef<number | undefined>(undefined);
  const conflict = useRef(false);

  const flush = useCallback(async (): Promise<boolean> => {
    window.clearTimeout(timer.current);
    if (inFlight.current) await inFlight.current;
    const sheet = latest.current;
    if (!sheet || !dirty.current) return true;
    dirty.current = false;
    setSave({ kind: 'saving' });
    let ok = true;
    const run = (async () => {
      try {
        const s = await store.save(sheet.id, sheet.data, savedVersion.current);
        savedVersion.current = s.version;
        setSave(dirty.current ? { kind: 'pending' } : { kind: 'saved' });
      } catch (e) {
        ok = false;
        dirty.current = true;
        conflict.current = e instanceof StoreError && e.isConflict;
        setSave({ kind: 'error', message: describeError(e), conflict: conflict.current });
      }
    })();
    inFlight.current = run;
    await run;
    inFlight.current = null;
    if (ok && dirty.current) return flush();
    return ok;
  }, [store, describeError]);

  const load = useCallback(
    async (id: string) => {
      const c = await store.get(id);
      const sheet = { id, data: c.data };
      latest.current = sheet;
      savedVersion.current = c.version;
      dirty.current = false;
      conflict.current = false;
      setSave({ kind: 'saved' });
      setOpen(sheet);
      return sheet;
    },
    [store],
  );

  const create = useCallback(
    async (type: CharacterTypeId) => {
      const id = newCharacterId();
      const data = createCharacter(type);
      const s = await store.save(id, data, 0);
      const sheet = { id, data };
      latest.current = sheet;
      savedVersion.current = s.version;
      dirty.current = false;
      conflict.current = false;
      setSave({ kind: 'saved' });
      setOpen(sheet);
      return sheet;
    },
    [store],
  );

  const change = useCallback(
    (data: CharacterData) => {
      const current = latest.current;
      if (!current) return;
      const next = { ...current, data };
      latest.current = next;
      setOpen(next);
      dirty.current = true;
      if (conflict.current) return; // wait for the player to reload
      setSave({ kind: 'pending' });
      window.clearTimeout(timer.current);
      timer.current = window.setTimeout(() => {
        flush();
      }, SAVE_DELAY_MS);
    },
    [flush],
  );

  /** Saves what is pending, then forgets the sheet. Resolves false if the save failed. */
  const close = useCallback(async () => {
    const ok = await flush();
    if (ok) {
      latest.current = null;
      dirty.current = false;
      setOpen(null);
    }
    return ok;
  }, [flush]);

  const discard = useCallback(() => {
    window.clearTimeout(timer.current);
    latest.current = null;
    dirty.current = false;
    setOpen(null);
  }, []);

  const reload = useCallback(async () => {
    if (!latest.current) return;
    dirty.current = false;
    await load(latest.current.id);
  }, [load]);

  useEffect(() => {
    const warn = (e: BeforeUnloadEvent) => {
      if (dirty.current) {
        flush();
        e.preventDefault();
      }
    };
    const hidden = () => {
      if (document.visibilityState === 'hidden') flush();
    };
    window.addEventListener('beforeunload', warn);
    document.addEventListener('visibilitychange', hidden);
    return () => {
      window.removeEventListener('beforeunload', warn);
      document.removeEventListener('visibilitychange', hidden);
    };
  }, [flush]);

  return { open, save, load, create, change, flush, close, discard, reload };
}

export type SheetEditor = ReturnType<typeof useSheetEditor>;
