import { type FormEvent, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Auth, type Player } from './auth';
import { RoomView } from './components/RoomView';
import { Sheet } from './components/Sheet';
import { loadConfig } from './config';
import { parseCharacter } from './data/character';
import { CHARACTER_TYPE_LABELS, characterTypeKey, mainClassLabel } from './data/rules';
import { CharacterType, type CharacterTypeId, type MainClassId, keysOf } from './data/types';
import { ApiRoomService, LocalRoomService, type MyRoom, type RoomService } from './rooms';
import { ApiStore, type CharacterStore, type CharacterSummary, LocalStore, StoreError, newCharacterId } from './store';
import { useSheetEditor } from './useSheetEditor';

type Boot =
  | { state: 'loading' }
  | { state: 'signed-out'; auth: Auth; error: string | null }
  | { state: 'ready'; store: CharacterStore; rooms: RoomService; auth: Auth | null; player: Player | null };

type Route = { page: 'home' } | { page: 'character'; id: string } | { page: 'room'; id: string };

function parseRoute(hash: string): Route {
  const m = /^#\/(room|character)\/([A-Za-z0-9-]{8,64})$/.exec(hash);
  if (m) return { page: m[1] as 'room' | 'character', id: m[2] };
  return { page: 'home' };
}

function useRoute(): [Route, (hash: string) => void] {
  const [route, setRoute] = useState(() => parseRoute(window.location.hash));
  useEffect(() => {
    const onHash = () => setRoute(parseRoute(window.location.hash));
    window.addEventListener('hashchange', onHash);
    return () => window.removeEventListener('hashchange', onHash);
  }, []);
  const go = useCallback((hash: string) => {
    if (window.location.hash !== hash) window.location.hash = hash;
    else setRoute(parseRoute(hash));
  }, []);
  return [route, go];
}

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
        const store = new LocalStore();
        setBoot({ state: 'ready', store, rooms: new LocalRoomService(store), auth: null, player: null });
        return;
      }
      const auth = new Auth(config);
      const error = await auth.completeSignIn();
      const player = auth.player();
      if (!player || !(await auth.accessToken())) setBoot({ state: 'signed-out', auth, error });
      else
        setBoot({
          state: 'ready',
          store: new ApiStore(config.apiUrl, auth),
          rooms: new ApiRoomService(config.apiUrl, config.liveUrl, auth, player.id),
          auth,
          player,
        });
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
  return <Shell store={boot.store} rooms={boot.rooms} auth={boot.auth} player={boot.player} />;
}

function Brand() {
  return (
    <header className="brand">
      <h1>WoD Tempest</h1>
      <p className="tagline">Character sheets and game rooms for our World of Darkness chronicles</p>
    </header>
  );
}

function SignIn({ auth, error }: { auth: Auth; error: string | null }) {
  const invited = parseRoute(window.location.hash).page === 'room';
  return (
    <main className="app">
      <div className="home">
        <Brand />
        <section className="panel signin">
          <p>{invited ? 'You were invited to a game. Sign in to join it.' : 'Sign in to keep your characters safe and open them on any device.'}</p>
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

function Shell({ store, rooms, auth, player }: { store: CharacterStore; rooms: RoomService; auth: Auth | null; player: Player | null }) {
  const [route, go] = useRoute();
  const describeError = useCallback(
    (e: unknown) => {
      if (e instanceof StoreError && e.needsSignIn && auth) {
        auth.signIn();
        return 'Signing you in again…';
      }
      return e instanceof Error ? e.message : 'Something went wrong.';
    },
    [auth],
  );
  const playerName = player?.name || player?.email?.split('@')[0] || 'Player';

  useEffect(() => {
    if (route.page === 'home') document.title = 'WoD Tempest';
  }, [route]);

  return (
    <main className={`app${route.page === 'room' ? ' wide' : ''}`}>
      {route.page === 'home' && <Home store={store} rooms={rooms} auth={auth} player={player} go={go} describeError={describeError} />}
      {route.page === 'character' && <CharacterPage id={route.id} store={store} go={go} describeError={describeError} />}
      {route.page === 'room' && (
        <RoomView key={route.id} roomId={route.id} rooms={rooms} store={store} playerName={playerName} describeError={describeError} onExit={() => go('')} />
      )}
    </main>
  );
}

function CharacterPage({ id, store, go, describeError }: { id: string; store: CharacterStore; go: (h: string) => void; describeError: (e: unknown) => string }) {
  const editor = useSheetEditor(store, describeError);
  const [error, setError] = useState<string | null>(null);
  const { load } = editor;

  useEffect(() => {
    load(id).catch((e) => setError(describeError(e)));
  }, [id, load, describeError]);

  useEffect(() => {
    if (editor.open) document.title = `${editor.open.data.Name || 'Unnamed'} · WoD Tempest`;
  }, [editor.open]);

  const back = async () => {
    if (!(await editor.close()) && !window.confirm('Your latest changes have not been saved. Leave anyway?')) return;
    go('');
  };

  if (error) {
    return (
      <div className="panel">
        <p className="error">{error}</p>
        <button type="button" className="btn" onClick={() => go('')}>
          ← Home
        </button>
      </div>
    );
  }
  if (!editor.open) return <p className="center muted">Loading…</p>;

  const save = editor.save;
  const status =
    save.kind === 'error' ? (
      <span className="status error" title={save.message}>
        {save.conflict ? (
          <button type="button" className="btn small" onClick={editor.reload}>
            Changed elsewhere: reload
          </button>
        ) : (
          <button type="button" className="btn small" onClick={() => editor.flush()}>
            Not saved: retry
          </button>
        )}
      </span>
    ) : (
      <span className="status muted small">{save.kind === 'saved' ? 'Saved' : 'Saving…'}</span>
    );
  return (
    <>
      {save.kind === 'error' && <p className="banner error">{save.message}</p>}
      <Sheet character={editor.open.data} onChange={editor.change} onBack={back} status={status} />
    </>
  );
}

function Home({
  store,
  rooms,
  auth,
  player,
  go,
  describeError,
}: {
  store: CharacterStore;
  rooms: RoomService;
  auth: Auth | null;
  player: Player | null;
  go: (h: string) => void;
  describeError: (e: unknown) => string;
}) {
  const [list, setList] = useState<CharacterSummary[] | null>(null);
  const [games, setGames] = useState<MyRoom[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [newType, setNewType] = useState<CharacterTypeId>(CharacterType.VAMPIRE);
  const [roomName, setRoomName] = useState('');
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);
  const fileInput = useRef<HTMLInputElement>(null);
  const editor = useSheetEditor(store, describeError);

  const refresh = useCallback(async () => {
    setError(null);
    try {
      const [c, g] = await Promise.all([store.list(), rooms.list()]);
      setList(c);
      setGames(g);
    } catch (e) {
      setError(describeError(e));
    }
  }, [store, rooms, describeError]);

  useEffect(() => {
    refresh();
  }, [refresh]);

  const create = async () => {
    setBusy(true);
    setError(null);
    try {
      const sheet = await editor.create(newType);
      go(`#/character/${sheet.id}`);
    } catch (e) {
      setError(describeError(e));
    } finally {
      setBusy(false);
    }
  };

  const importFile = async (file: File | undefined) => {
    if (!file) return;
    setBusy(true);
    setError(null);
    setNotice(null);
    try {
      const data = parseCharacter(await file.text());
      const id = newCharacterId();
      await store.save(id, data, 0);
      setNotice(`Imported ${data.Name || 'an unnamed character'}.`);
      await refresh();
    } catch (e) {
      setError(e instanceof SyntaxError || (e instanceof Error && e.message.includes('character sheet')) ? 'That file is not a character save from the Unity app.' : describeError(e));
    } finally {
      setBusy(false);
      if (fileInput.current) fileInput.current.value = '';
    }
  };

  const remove = async (s: CharacterSummary) => {
    if (!window.confirm(`Delete ${s.name || 'this unnamed character'}? This cannot be undone.`)) return;
    try {
      await store.remove(s.characterId);
      setList((l) => l?.filter((x) => x.characterId !== s.characterId) ?? null);
    } catch (e) {
      setError(describeError(e));
    }
  };

  const createRoom = async (e: FormEvent) => {
    e.preventDefault();
    if (!roomName.trim()) return;
    setBusy(true);
    setError(null);
    try {
      const room = await rooms.create(roomName.trim(), player?.name || player?.email?.split('@')[0] || 'Storyteller');
      go(`#/room/${room.roomId}`);
    } catch (err) {
      setError(describeError(err));
    } finally {
      setBusy(false);
    }
  };

  const hosting = useMemo(() => games?.filter((g) => g.role === 'host') ?? [], [games]);
  const playing = useMemo(() => games?.filter((g) => g.role === 'player') ?? [], [games]);

  return (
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
          <span className="muted small">Local mode: everything stays in this browser (no server configured).</span>
        )}
      </div>
      <Brand />
      {error && <p className="banner error">{error}</p>}
      {notice && <p className="banner">{notice}</p>}

      <section className="panel">
        <h2>Your characters</h2>
        <div className="new-row">
          <label className="field grow">
            <span>New character</span>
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
          <button type="button" className="btn" onClick={() => fileInput.current?.click()} disabled={busy} title="Import a .txt save file from the old Unity app">
            Import a Unity save…
          </button>
          <input ref={fileInput} type="file" accept=".txt,.json,text/plain,application/json" hidden onChange={(e) => importFile(e.target.files?.[0])} />
        </div>
        {list === null && !error && <p className="muted">Loading…</p>}
        {list?.length === 0 && <p className="muted">No characters yet. Create one, or import a save from the Unity app.</p>}
        <ul className="char-list">
          {list?.map((s) => (
            <li key={s.characterId}>
              <button type="button" className="char-open" onClick={() => go(`#/character/${s.characterId}`)}>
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

      <section className="panel">
        <h2>Games</h2>
        <form className="new-row" onSubmit={createRoom}>
          <label className="field grow">
            <span>Host a new game</span>
            <input value={roomName} maxLength={80} placeholder="Room name, e.g. Chicago by Night" onChange={(e) => setRoomName(e.target.value)} />
          </label>
          <button type="submit" className="btn primary" disabled={busy || !roomName.trim()}>
            Create room
          </button>
        </form>
        <p className="muted small">Players join with the room's invite link.</p>
        {games?.length === 0 && <p className="muted">You are not in any games yet.</p>}
        {[
          ['Hosting', hosting],
          ['Playing in', playing],
        ].map(([title, items]) =>
          (items as MyRoom[]).length ? (
            <div key={title as string}>
              <h3 className="list-title">{title as string}</h3>
              <ul className="char-list">
                {(items as MyRoom[]).map((g) => (
                  <li key={g.roomId}>
                    <button type="button" className="char-open" onClick={() => go(`#/room/${g.roomId}`)}>
                      <span className="char-name">{g.name}</span>
                      <span className="muted small">
                        {g.role === 'host' ? 'You host' : `Host: ${g.hostName}`} · joined {ago(g.joinedAt)}
                      </span>
                    </button>
                  </li>
                ))}
              </ul>
            </div>
          ) : null,
        )}
      </section>
    </div>
  );
}
