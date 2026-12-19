import { type FormEvent, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import type { RollRequest } from '../../shared/dice';
import { CHARACTER_TYPE_LABELS, characterTypeKey } from '../data/rules';
import { hungerOf } from '../data/roll';
import type { CharacterData, CharacterTypeId } from '../data/types';
import { type Member, type Message, type PostBody, type RoomEvent, type RoomLookup, type RoomService, type RoomState, isGuest } from '../rooms';
import type { CharacterStore, CharacterSummary } from '../store';
import { useSheetEditor } from '../useSheetEditor';
import { ChatLog } from './ChatLog';
import { Dialog } from './Dialog';
import { Sheet } from './Sheet';

interface Props {
  roomId: string;
  rooms: RoomService;
  store: CharacterStore;
  playerName: string;
  describeError: (e: unknown) => string;
  onExit: () => void;
}

type Pane = 'chat' | 'sheet' | 'players' | { viewing: string };

function mergeMessages(list: Message[], incoming: Message[]): Message[] {
  const byId = new Map(list.map((m) => [m.messageId, m]));
  for (const m of incoming) byId.set(m.messageId, { ...byId.get(m.messageId), ...m });
  return [...byId.values()].sort((a, b) => (a.messageId < b.messageId ? -1 : 1));
}

export function RoomView({ roomId, rooms, store, playerName, describeError, onExit }: Props) {
  const [lookup, setLookup] = useState<RoomLookup | null>(null);
  const [state, setState] = useState<RoomState | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [live, setLive] = useState(false);
  const [pane, setPane] = useState<Pane>('chat');
  const [viewed, setViewed] = useState<{ userId: string; data: CharacterData } | null>(null);
  /** Goes up when the sheet being viewed may have changed: per player as they save, and on every refresh. */
  const [sheetSaves, setSheetSaves] = useState<Record<string, number>>({});
  const [refreshes, setRefreshes] = useState(0);
  const [text, setText] = useState('');
  const [sending, setSending] = useState(false);
  const [quickRoll, setQuickRoll] = useState(false);
  const [moreOlder, setMoreOlder] = useState(true);
  const [loadingOlder, setLoadingOlder] = useState(false);
  const [copied, setCopied] = useState(false);
  const editor = useSheetEditor(store, describeError);
  const loadedCharacter = useRef<string | null>(null);
  const guest = isGuest(rooms.userId);

  const refresh = useCallback(async () => {
    try {
      const r = await rooms.get(roomId);
      setLookup(r);
      if (r.member) {
        setState((s) => (s ? { ...r, messages: mergeMessages(s.messages, r.messages) } : r));
        setMoreOlder(r.messages.length >= 100);
        setRefreshes((n) => n + 1);
      }
    } catch (e) {
      setError(describeError(e));
    }
  }, [rooms, roomId, describeError]);

  useEffect(() => {
    refresh();
  }, [refresh]);

  const isMember = lookup?.member === true;

  // Live events, plus a slow refresh when the live connection is down.
  useEffect(() => {
    if (!isMember) return;
    const onEvent = (e: RoomEvent) => {
      if (e.type === 'closed') {
        window.alert('The host closed this room.');
        onExit();
        return;
      }
      if (e.type === 'sheet') {
        setSheetSaves((s) => ({ ...s, [e.userId]: (s[e.userId] ?? 0) + 1 }));
        return;
      }
      setState((s) => {
        if (!s) return s;
        if (e.type === 'message' || e.type === 'message-updated') return { ...s, messages: mergeMessages(s.messages, [e.message]) };
        if (e.type === 'members') {
          const me = e.members.find((m) => m.userId === rooms.userId);
          if (!me) {
            window.setTimeout(() => {
              window.alert('You are no longer in this room.');
              onExit();
            }, 0);
            return s;
          }
          return { ...s, members: e.members, me };
        }
        if (e.type === 'experience') return { ...s, room: { ...s.room, experience: e.experience } };
        return s;
      });
    };
    const stop = rooms.subscribe(roomId, onEvent, (up) => {
      setLive(up);
      if (up) refresh(); // catch up on anything missed while disconnected
    });
    return stop;
  }, [isMember, rooms, roomId, refresh, onExit]);

  useEffect(() => {
    if (!isMember || live) return;
    const t = window.setInterval(refresh, 8000);
    return () => window.clearInterval(t);
  }, [isMember, live, refresh]);

  // My character, opened for editing (autosaved like on its own page).
  const myCharacterId = state?.me.characterId ?? null;
  useEffect(() => {
    if (myCharacterId === loadedCharacter.current) return;
    loadedCharacter.current = myCharacterId;
    if (!myCharacterId) {
      editor.discard();
      return;
    }
    editor.load(myCharacterId).catch((e) => setError(describeError(e)));
  }, [myCharacterId, editor, describeError]);

  // Guests' sheets live on their device: keep the room's copy (what the host sees) current.
  const guestSheet = guest && myCharacterId && editor.open?.id === myCharacterId ? editor.open.data : null;
  const firstCopy = useRef(true);
  useEffect(() => {
    if (!guestSheet) return;
    if (firstCopy.current) {
      firstCopy.current = false; // the copy was sent when joining
      return;
    }
    const t = window.setTimeout(() => {
      rooms.updateSheet(roomId, guestSheet).catch((e) => setError(describeError(e)));
    }, 1500);
    return () => window.clearTimeout(t);
  }, [guestSheet, rooms, roomId, describeError]);

  const post = async (body: PostBody) => {
    setSending(true);
    setError(null);
    try {
      const m = await rooms.post(roomId, body);
      setState((s) => (s ? { ...s, messages: mergeMessages(s.messages, [m]) } : s));
      return true;
    } catch (e) {
      setError(describeError(e));
      return false;
    } finally {
      setSending(false);
    }
  };

  const send = async (e?: FormEvent) => {
    e?.preventDefault();
    const t = text.trim();
    if (!t || sending) return;
    if (await post({ text: t })) setText('');
  };

  const rollToChat = (request: RollRequest) => {
    post({ roll: request });
    setPane('chat');
  };

  const loadOlder = async () => {
    if (!state?.messages.length) return;
    setLoadingOlder(true);
    try {
      const older = await rooms.older(roomId, state.messages[0].messageId);
      setMoreOlder(older.length >= 100);
      setState((s) => (s ? { ...s, messages: mergeMessages(s.messages, older) } : s));
    } catch (e) {
      setError(describeError(e));
    } finally {
      setLoadingOlder(false);
    }
  };

  const viewSheet = (m: Member) => {
    setError(null);
    setPane({ viewing: m.userId });
  };

  // The player's sheet the host has open: fetched when opened, and again whenever it may have changed.
  const viewing = typeof pane === 'object' ? state?.members.find((m) => m.userId === pane.viewing) : undefined;
  const viewingId = viewing?.userId;
  const viewingCharacterId = viewing?.characterId;
  const viewingSaves = viewingId ? (sheetSaves[viewingId] ?? 0) : 0;
  useEffect(() => {
    if (!viewingId || !viewingCharacterId) return;
    let current = true;
    rooms.sheet(roomId, viewingId).then(
      (data) => current && setViewed({ userId: viewingId, data }),
      (e) => current && setError(describeError(e)),
    );
    return () => {
      current = false;
    };
  }, [viewingId, viewingCharacterId, viewingSaves, refreshes, rooms, roomId, describeError]);

  const invite = `${window.location.origin}/#/room/${roomId}`;
  const copyInvite = async () => {
    try {
      await navigator.clipboard.writeText(invite);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1500);
    } catch {
      window.prompt('Copy this invite link:', invite);
    }
  };

  const leaveOrClose = async () => {
    if (!state) return;
    const host = state.me.role === 'host';
    if (!window.confirm(host ? `Close "${state.room.name}" for everyone? The chat log will be deleted.` : `Leave "${state.room.name}"?`)) return;
    try {
      if (!(await editor.close())) return;
      if (host) await rooms.close(roomId);
      else await rooms.leave(roomId);
      onExit();
    } catch (e) {
      setError(describeError(e));
    }
  };

  const back = async () => {
    if (!(await editor.close()) && !window.confirm('Your latest sheet changes have not been saved. Leave anyway?')) return;
    onExit();
  };

  if (!lookup) {
    return (
      <div className="room-page">
        {error ? (
          <div className="panel">
            <p className="error">{error}</p>
            <button type="button" className="btn" onClick={onExit}>
              ← Home
            </button>
          </div>
        ) : (
          <p className="center muted">Opening the room…</p>
        )}
      </div>
    );
  }

  if (!lookup.member) {
    return <JoinRoom lookup={lookup} rooms={rooms} store={store} playerName={playerName} describeError={describeError} onJoined={refresh} onExit={onExit} />;
  }
  if (!state) return null;

  const isHost = state.me.role === 'host';
  const hunger = editor.open ? hungerOf(editor.open.data) : 0;

  const sidePane = pane === 'chat' ? 'sheet' : pane;
  const side = (
    <div className="room-side">
      <div className="tabs" role="tablist">
        {myCharacterId && (
          <button type="button" role="tab" aria-selected={sidePane === 'sheet'} className={sidePane === 'sheet' ? 'on' : ''} onClick={() => setPane('sheet')}>
            My sheet
          </button>
        )}
        <button type="button" role="tab" aria-selected={sidePane === 'players'} className={sidePane === 'players' ? 'on' : ''} onClick={() => setPane('players')}>
          Players ({state.members.length})
        </button>
        {viewing && (
          <button type="button" role="tab" aria-selected className="on">
            {viewing.characterName ?? viewing.displayName}
          </button>
        )}
      </div>
      {sidePane === 'sheet' && myCharacterId && (
        editor.open ? (
          <Sheet
            character={editor.open.data}
            onChange={editor.change}
            onBack={() => setPane('chat')}
            embedded
            roomExperience={state.room.experience}
            onRollToChat={rollToChat}
            status={
              editor.save.kind === 'error' ? (
                <button type="button" className="btn small" onClick={() => (editor.save.kind === 'error' && editor.save.conflict ? editor.reload() : editor.flush())}>
                  {editor.save.kind === 'error' && editor.save.conflict ? 'Changed elsewhere: reload' : 'Not saved: retry'}
                </button>
              ) : (
                <span className="muted small">{editor.save.kind === 'saved' ? 'Saved' : 'Saving…'}</span>
              )
            }
          />
        ) : (
          <p className="muted">Loading your sheet…</p>
        )
      )}
      {(sidePane === 'players' || (sidePane === 'sheet' && !myCharacterId)) && (
        <>
          {isHost && (
            <RoomExperience
              key={state.room.experience ?? 0}
              total={state.room.experience ?? null}
              onSet={async (total) => {
                try {
                  const experience = await rooms.setExperience(roomId, total);
                  setState((s) => (s ? { ...s, room: { ...s.room, experience } } : s));
                } catch (e) {
                  setError(describeError(e));
                }
              }}
            />
          )}
          <Players state={state} isHost={isHost} rooms={rooms} store={store} roomId={roomId} describeError={describeError} onView={viewSheet} setError={setError} />
        </>
      )}
      {typeof pane === 'object' &&
        (!viewingCharacterId ? (
          <p className="muted">This player has no character in the room.</p>
        ) : viewed && viewed.userId === viewingId ? (
          <Sheet character={viewed.data} onChange={() => {}} onBack={() => setPane('players')} roomExperience={state.room.experience} embedded readOnly />
        ) : (
          <p className="muted">Loading the sheet…</p>
        ))}
    </div>
  );

  return (
    <div className="room-page">
      <header className="room-head">
        <button type="button" className="btn ghost" onClick={back}>
          ← Home
        </button>
        <div className="room-title">
          <h1>{state.room.name}</h1>
          <span className="muted small">
            Host: {state.room.hostName} · <span className={live ? 'live on' : 'live'}>{live ? 'live' : 'reconnecting…'}</span>
          </span>
        </div>
        <div className="room-actions">
          {isHost && (
            <button type="button" className="btn small" onClick={copyInvite} title={invite}>
              {copied ? 'Link copied!' : 'Copy invite link'}
            </button>
          )}
          <button type="button" className="btn small ghost" onClick={leaveOrClose}>
            {isHost ? 'Close room' : 'Leave'}
          </button>
        </div>
      </header>
      {error && (
        <p className="banner error" role="alert">
          {error}{' '}
          <button type="button" className="icon-btn" aria-label="Dismiss" onClick={() => setError(null)}>
            ✕
          </button>
        </p>
      )}

      <nav className="room-switch" aria-label="Room sections">
        <button type="button" className={pane === 'chat' ? 'on' : ''} onClick={() => setPane('chat')}>
          Chat
        </button>
        <button type="button" className={pane !== 'chat' ? 'on' : ''} onClick={() => setPane(myCharacterId ? 'sheet' : 'players')}>
          {myCharacterId ? 'Sheet & players' : 'Players'}
        </button>
      </nav>

      <div className={`room-grid show-${pane === 'chat' ? 'chat' : 'side'}`}>
        <section className="room-chat panel">
          <ChatLog
            messages={state.messages}
            myUserId={rooms.userId}
            onWillpower={(id) => post({ willpower: id })}
            onLoadOlder={moreOlder ? loadOlder : undefined}
            loadingOlder={loadingOlder}
          />
          <form className="chat-input" onSubmit={send}>
            <textarea
              value={text}
              rows={1}
              maxLength={2000}
              placeholder="Message, or /r 5dv + 2dg to roll"
              aria-label="Message"
              onChange={(e) => setText(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter' && !e.shiftKey) {
                  e.preventDefault();
                  send();
                }
              }}
            />
            <div className="chat-buttons">
              <button type="button" className="btn small" onClick={() => setQuickRoll(true)} disabled={sending}>
                Dice…
              </button>
              <button type="submit" className="btn small primary" disabled={sending || !text.trim()}>
                Send
              </button>
            </div>
          </form>
        </section>
        {side}
      </div>

      {quickRoll && (
        <QuickRoll
          defaultHunger={hunger}
          onClose={() => setQuickRoll(false)}
          onRoll={(r) => {
            setQuickRoll(false);
            post({ roll: r });
          }}
        />
      )}
    </div>
  );
}

/** Host: the experience total every player's sheet shows while they are in the room. */
function RoomExperience({ total, onSet }: { total: number | null; onSet: (total: number | null) => Promise<void> }) {
  const [value, setValue] = useState(total ? String(total) : '');
  const [saving, setSaving] = useState(false);
  const next = Math.max(0, Number.parseInt(value, 10) || 0) || null;

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    setSaving(true);
    await onSet(next);
    setSaving(false);
  };

  return (
    <form className="room-xp" onSubmit={submit}>
      <label>
        <span>Experience total</span>
        <input type="number" inputMode="numeric" min={0} max={99999} placeholder="not set" value={value} onChange={(e) => setValue(e.target.value)} />
      </label>
      <button type="submit" className="btn small" disabled={saving || next === total}>
        Set
      </button>
      <span className="muted small">
        {total ? 'Shown on every player’s sheet in this room. Clear it to go back to their own totals.' : 'Shows on every player’s sheet while they are in this room.'}
      </span>
    </form>
  );
}

function Players({
  state,
  isHost,
  rooms,
  store,
  roomId,
  describeError,
  onView,
  setError,
}: {
  state: RoomState;
  isHost: boolean;
  rooms: RoomService;
  store: CharacterStore;
  roomId: string;
  describeError: (e: unknown) => string;
  onView: (m: Member) => void;
  setError: (s: string | null) => void;
}) {
  const [mine, setMine] = useState<CharacterSummary[] | null>(null);
  const [changing, setChanging] = useState(false);

  useEffect(() => {
    if (changing && !mine) store.list().then(setMine, (e) => setError(describeError(e)));
  }, [changing, mine, store, setError, describeError]);

  const pick = async (characterId: string) => {
    try {
      const sheet = characterId && isGuest(rooms.userId) ? (await store.get(characterId)).data : undefined;
      await rooms.join(roomId, state.me.displayName, characterId || null, sheet);
      setChanging(false);
    } catch (e) {
      setError(describeError(e));
    }
  };

  return (
    <ul className="player-list">
      {state.members.map((m) => {
        const me = m.userId === state.me.userId;
        return (
          <li key={m.userId}>
            <div className="player-info">
              <span className="char-name">{m.characterName ?? (m.role === 'host' ? 'Storyteller' : 'No character')}</span>
              <span className="muted small">
                {m.displayName}
                {m.role === 'host' ? ' · host' : ''}
                {me ? ' · you' : ''}
              </span>
            </div>
            <div className="player-actions">
              {isHost && !me && m.characterId && (
                <button type="button" className="btn small" onClick={() => onView(m)}>
                  View sheet
                </button>
              )}
              {me && (
                <button type="button" className="btn small ghost" onClick={() => setChanging((v) => !v)}>
                  {m.characterId ? 'Change character' : 'Pick a character'}
                </button>
              )}
              {isHost && !me && (
                <button
                  type="button"
                  className="icon-btn danger"
                  aria-label={`Remove ${m.displayName}`}
                  onClick={async () => {
                    if (!window.confirm(`Remove ${m.displayName} from the room?`)) return;
                    try {
                      await rooms.remove(roomId, m.userId);
                    } catch (e) {
                      setError(describeError(e));
                    }
                  }}
                >
                  ✕
                </button>
              )}
            </div>
            {me && changing && (
              <select className="char-pick" aria-label="Character" defaultValue={m.characterId ?? ''} onChange={(e) => pick(e.target.value)}>
                <option value="">No character</option>
                {(mine ?? []).map((c) => (
                  <option key={c.characterId} value={c.characterId}>
                    {c.name || 'Unnamed'} ({CHARACTER_TYPE_LABELS[characterTypeKey(c.characterType as CharacterTypeId)]})
                  </option>
                ))}
              </select>
            )}
          </li>
        );
      })}
    </ul>
  );
}

function JoinRoom({
  lookup,
  rooms,
  store,
  playerName,
  describeError,
  onJoined,
  onExit,
}: {
  lookup: Extract<RoomLookup, { member: false }>;
  rooms: RoomService;
  store: CharacterStore;
  playerName: string;
  describeError: (e: unknown) => string;
  onJoined: () => void;
  onExit: () => void;
}) {
  const [characters, setCharacters] = useState<CharacterSummary[] | null>(null);
  const [characterId, setCharacterId] = useState('');
  const [name, setName] = useState(playerName);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    store.list().then(
      (list) => {
        setCharacters(list);
        if (list[0]) setCharacterId(list[0].characterId);
      },
      (e) => setError(describeError(e)),
    );
  }, [store, describeError]);

  const join = async (e: FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setError(null);
    try {
      // Guests bring a copy of their sheet (it lives in their browser).
      const sheet = characterId && isGuest(rooms.userId) ? (await store.get(characterId)).data : undefined;
      await rooms.join(lookup.room.roomId, name.trim() || 'Player', characterId || null, sheet);
      onJoined();
    } catch (err) {
      setError(describeError(err));
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="home">
      <form className="panel join" onSubmit={join}>
        <h2>Join “{lookup.room.name}”</h2>
        <p className="muted">Hosted by {lookup.room.hostName}</p>
        <label className="field">
          <span>Your name</span>
          <input value={name} maxLength={60} onChange={(e) => setName(e.target.value)} />
        </label>
        <label className="field">
          <span>Play as</span>
          <select value={characterId} onChange={(e) => setCharacterId(e.target.value)}>
            {characters?.map((c) => (
              <option key={c.characterId} value={c.characterId}>
                {c.name || 'Unnamed'} ({CHARACTER_TYPE_LABELS[characterTypeKey(c.characterType as CharacterTypeId)]})
              </option>
            ))}
            <option value="">No character (watch and chat)</option>
          </select>
        </label>
        {characters?.length === 0 && <p className="muted small">You have no characters yet: you can join without one and pick one later.</p>}
        {error && <p className="error">{error}</p>}
        <div className="new-row">
          <button type="submit" className="btn primary" disabled={busy || characters === null}>
            Join
          </button>
          <button type="button" className="btn ghost" onClick={onExit}>
            Cancel
          </button>
        </div>
      </form>
    </div>
  );
}

function QuickRoll({ defaultHunger, onRoll, onClose }: { defaultHunger: number; onRoll: (r: RollRequest) => void; onClose: () => void }) {
  const [pool, setPool] = useState('5');
  const [hunger, setHunger] = useState(String(defaultHunger));
  const [difficulty, setDifficulty] = useState('');
  const [label, setLabel] = useState('');
  const request = useMemo(
    () => ({
      pool: Math.max(1, Number.parseInt(pool, 10) || 1),
      hunger: Math.max(0, Number.parseInt(hunger, 10) || 0),
      difficulty: Math.max(0, Number.parseInt(difficulty, 10) || 0),
      label: label.trim(),
    }),
    [pool, hunger, difficulty, label],
  );
  return (
    <Dialog title="Roll dice" onClose={onClose}>
      <form
        className="quick-roll"
        onSubmit={(e) => {
          e.preventDefault();
          onRoll(request);
        }}
      >
        <label className="field">
          <span>Dice pool</span>
          <input type="number" min={1} max={30} value={pool} onChange={(e) => setPool(e.target.value)} data-autofocus />
        </label>
        <label className="field">
          <span>Hunger dice</span>
          <input type="number" min={0} max={5} value={hunger} onChange={(e) => setHunger(e.target.value)} />
        </label>
        <label className="field">
          <span>Difficulty (optional)</span>
          <input type="number" min={0} max={15} value={difficulty} placeholder="—" onChange={(e) => setDifficulty(e.target.value)} />
        </label>
        <label className="field">
          <span>What for (optional)</span>
          <input value={label} maxLength={120} placeholder="e.g. Wits + Awareness" onChange={(e) => setLabel(e.target.value)} />
        </label>
        <button type="submit" className="btn primary">
          Roll {request.pool} {request.hunger > 0 ? `(${Math.min(request.hunger, 5, request.pool)} Hunger)` : ''}
        </button>
      </form>
    </Dialog>
  );
}
