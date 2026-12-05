import { useCallback, useEffect, useRef, useState } from 'react';
import { Auth, type Player } from './auth';
import { Sheet } from './components/Sheet';
import { loadConfig } from './config';
import { createCharacter } from './data/character';
import { CHARACTER_TYPE_LABELS, characterTypeKey, mainClassLabel } from './data/rules';
import { CharacterType, type CharacterData, type CharacterTypeId, type MainClassId, keysOf } from './data/types';
import { ApiStore, type CharacterStore, type CharacterSummary, LocalStore, StoreError, newCharacterId } from './store';

type Boot =
  | { state: 'loading' }
  | { state: 'signed-out'; auth: Auth; error: string | null }
  | { state: 'ready'; store: CharacterStore; auth: Auth | null; player: Player | null };

interface OpenSheet {
  id: string;
  data: CharacterData;
  /** Version on the server that `data` was last saved as. */
  version: number;
}

type SaveState = { kind: 'saved' } | { kind: 'pending' } | { kind: 'saving' } | { kind: 'error'; message: string; conflict: boolean };

const SAVE_DELAY_MS = 800;

function ago(ms: number): string {
  const s = Math.round((Date.now() - ms) / 1000);
  if (s < 60) return 'just now';
  if (s < 3600) return `${Math.floor(s / 60)} min ago`;
  if (s < 86400) return `${Math.floor(s / 3600)} h ago`;
  return new Date(ms).toLocaleDateString();
}

export default function App() {
  const [boot, setBoot] = useState<Boot>({ state: 'loading' });

  useEffect(() => {
    (async () => {
      const config = await loadConfig();
      if (!config) {
        setBoot({ state: 'ready', store: new LocalStore(), auth: null, player: null });
        return;
      }
      const auth = new Auth(config);
      const error = await auth.completeSignIn();
      const player = auth.player();
      if (!player || !(await auth.accessToken())) setBoot({ state: 'signed-out', auth, error });
      else setBoot({ state: 'ready', store: new ApiStore(config.apiUrl, auth), auth, player });
    })();
  }, []);

  if (boot.state === 'loading') {
    return (
      <main className="app">
        <p className="center muted">Loading…</p>
      </main>
    );
  }
  if (boot.state === 'signed-out') return <SignIn auth={boot.auth} error={boot.error} />;
  return <Library store={boot.store} auth={boot.auth} player={boot.player} />;
}

function Brand() {
  return (
    <header className="brand">
      <h1>WoD Tempest</h1>
      <p className="tagline">Character sheets for our World of Darkness chronicles</p>
    </header>
  );
}

function SignIn({ auth, error }: { auth: Auth; error: string | null }) {
  return (
    <main className="app">
      <div className="home">
        <Brand />
        <section className="panel signin">
          <p>Sign in to keep your characters safe and open them on any device.</p>
          <button type="button" className="btn primary google" onClick={() => auth.signIn()}>
            <span className="g" aria-hidden="true">
              G
            </span>{' '}
            Sign in with Google
          </button>
          {error && <p className="error">{error}</p>}
        </section>
      </div>
    </main>
  );
}

function Library({ store, auth, player }: { store: CharacterStore; auth: Auth | null; player: Player | null }) {
  const [list, setList] = useState<CharacterSummary[] | null>(null);
  const [listError, setListError] = useState<string | null>(null);
  const [newType, setNewType] = useState<CharacterTypeId>(CharacterType.VAMPIRE);
  const [open, setOpen] = useState<OpenSheet | null>(null);
  const [busy, setBusy] = useState(false);
  const [save, setSave] = useState<SaveState>({ kind: 'saved' });

  // Latest sheet + version, read by the save loop without re-creating timers.
  const latest = useRef<OpenSheet | null>(null);
  const savedVersion = useRef(0);
  const dirty = useRef(false);
  const inFlight = useRef<Promise<void> | null>(null);
  const timer = useRef<number | undefined>(undefined);

  const fail = useCallback(
    (e: unknown) => {
      if (e instanceof StoreError && e.needsSignIn && auth) {
        auth.signIn();
        return 'Signing you in again…';
      }
      return e instanceof Error ? e.message : 'Something went wrong.';
    },
    [auth],
  );

  const refresh = useCallback(async () => {
    setListError(null);
    try {
      setList(await store.list());
    } catch (e) {
      setListError(fail(e));
    }
  }, [store, fail]);

  useEffect(() => {
    refresh();
  }, [refresh]);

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
        setSave({ kind: 'error', message: fail(e), conflict: e instanceof StoreError && e.isConflict });
      }
    })();
    inFlight.current = run;
    await run;
    inFlight.current = null;
    if (ok && dirty.current) return flush();
    return ok;
  }, [store, fail]);

  const change = (data: CharacterData) => {
    if (!open) return;
    const next = { ...open, data };
    setOpen(next);
    latest.current = next;
    dirty.current = true;
    setSave((s) => (s.kind === 'error' && s.conflict ? s : { kind: 'pending' }));
    if (save.kind === 'error' && save.conflict) return; // don't keep hammering a conflict
    window.clearTimeout(timer.current);
    timer.current = window.setTimeout(() => {
      flush();
    }, SAVE_DELAY_MS);
  };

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

  useEffect(() => {
    document.title = open ? `${open.data.Name || 'Unnamed'} · WoD Tempest` : 'WoD Tempest';
  }, [open]);

  const openSheet = async (id: string) => {
    setBusy(true);
    setListError(null);
    try {
      const c = await store.get(id);
      const sheet = { id, data: c.data, version: c.version };
      latest.current = sheet;
      savedVersion.current = c.version;
      dirty.current = false;
      setSave({ kind: 'saved' });
      setOpen(sheet);
    } catch (e) {
      setListError(fail(e));
    } finally {
      setBusy(false);
    }
  };

  const create = async () => {
    setBusy(true);
    setListError(null);
    const id = newCharacterId();
    const data = createCharacter(newType);
    try {
      const s = await store.save(id, data, 0);
      const sheet = { id, data, version: s.version };
      latest.current = sheet;
      savedVersion.current = s.version;
      dirty.current = false;
      setSave({ kind: 'saved' });
      setOpen(sheet);
    } catch (e) {
      setListError(fail(e));
    } finally {
      setBusy(false);
    }
  };

  const back = async () => {
    if (!(await flush()) && !window.confirm('Your latest changes have not been saved. Leave anyway?')) return;
    latest.current = null;
    dirty.current = false;
    setOpen(null);
    refresh();
  };

  const reloadAfterConflict = async () => {
    if (!open) return;
    dirty.current = false;
    await openSheet(open.id);
  };

  const remove = async (s: CharacterSummary) => {
    if (!window.confirm(`Delete ${s.name || 'this unnamed character'}? This cannot be undone.`)) return;
    try {
      await store.remove(s.characterId);
      setList((l) => l?.filter((x) => x.characterId !== s.characterId) ?? null);
    } catch (e) {
      setListError(fail(e));
    }
  };

  if (open) {
    const status =
      save.kind === 'error' ? (
        <span className="status error" title={save.message}>
          {save.conflict ? (
            <button type="button" className="btn small" onClick={reloadAfterConflict}>
              Changed elsewhere: reload
            </button>
          ) : (
            <button type="button" className="btn small" onClick={() => flush()}>
              Not saved: retry
            </button>
          )}
        </span>
      ) : (
        <span className="status muted small">{save.kind === 'saved' ? 'Saved' : 'Saving…'}</span>
      );
    return (
      <main className="app">
        {save.kind === 'error' && <p className="banner error">{save.message}</p>}
        <Sheet character={open.data} onChange={change} onBack={back} status={status} />
      </main>
    );
  }

  return (
    <main className="app">
      <div className="home">
        <div className="account">
          {player ? (
            <>
              <span className="muted small">Signed in as {player.email || player.name}</span>
              <button type="button" className="btn small ghost" onClick={() => auth?.signOut()}>
                Sign out
              </button>
            </>
          ) : (
            <span className="muted small">Local mode: characters stay in this browser (no server configured).</span>
          )}
        </div>
        <Brand />

        <section className="panel">
          <h2>New character</h2>
          <div className="new-row">
            <label className="field grow">
              <span>Creature type</span>
              <select value={newType} onChange={(e) => setNewType(Number(e.target.value) as CharacterTypeId)}>
                {keysOf(CharacterType).map((k) => (
                  <option key={k} value={CharacterType[k]}>
                    {CHARACTER_TYPE_LABELS[k]}
                  </option>
                ))}
              </select>
            </label>
            <button type="button" className="btn primary" onClick={create} disabled={busy}>
              Create
            </button>
          </div>
        </section>

        <section className="panel">
          <h2>Your characters</h2>
          {listError && <p className="error">{listError}</p>}
          {list === null && !listError && <p className="muted">Loading…</p>}
          {list?.length === 0 && <p className="muted">No characters yet. Create one above.</p>}
          <ul className="char-list">
            {list?.map((s) => (
              <li key={s.characterId}>
                <button type="button" className="char-open" onClick={() => openSheet(s.characterId)} disabled={busy}>
                  <span className="char-name">{s.name || 'Unnamed'}</span>
                  <span className="muted small">
                    {CHARACTER_TYPE_LABELS[characterTypeKey(s.characterType as CharacterTypeId)]}
                    {s.mainClass != null ? ` · ${mainClassLabel(s.mainClass as MainClassId)}` : ''} · edited {ago(s.updatedAt)}
                  </span>
                </button>
                <button type="button" className="icon-btn danger" aria-label={`Delete ${s.name || 'unnamed character'}`} onClick={() => remove(s)}>
                  ✕
                </button>
              </li>
            ))}
          </ul>
        </section>
      </div>
    </main>
  );
}
