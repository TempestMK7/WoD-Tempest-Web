import { useEffect, useLayoutEffect, useRef } from 'react';
import { OUTCOME_LABELS, type RollResult, type RouseResult, willpowerTargets } from '../../shared/dice';
import type { Message } from '../rooms';

interface Props {
  messages: Message[];
  myUserId: string;
  onWillpower: (messageId: string) => void;
  onLoadOlder?: () => void;
  loadingOlder?: boolean;
}

function time(ms: number): string {
  return new Date(ms).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
}

function Die({ value, hunger }: { value: number; hunger?: boolean }) {
  const cls = ['die', hunger ? 'hunger' : 'regular', value >= 6 ? 'hit' : 'miss', value === 10 ? 'ten' : '', value === 1 && hunger ? 'skull' : '']
    .filter(Boolean)
    .join(' ');
  return (
    <span className={cls} title={`${hunger ? 'Hunger die' : 'Die'}: ${value}`}>
      {value === 10 ? '☥' : value === 1 && hunger ? '☠' : value}
    </span>
  );
}

function RollView({ r }: { r: RollResult }) {
  return (
    <div className={`roll-card outcome-${r.outcome}`}>
      <div className="dice-row" aria-label={`Dice: ${r.regular.join(', ')}${r.hunger.length ? `; hunger: ${r.hunger.join(', ')}` : ''}`}>
        {r.regular.map((d, i) => (
          <Die key={`r${i}`} value={d} />
        ))}
        {r.hunger.map((d, i) => (
          <Die key={`h${i}`} value={d} hunger />
        ))}
      </div>
      <div className="roll-summary">
        <span className="outcome">{OUTCOME_LABELS[r.outcome]}</span>
        <span>
          {r.successes} success{r.successes === 1 ? '' : 'es'}
          {r.difficulty > 0 && ` vs ${r.difficulty} (margin ${r.margin! >= 0 ? '+' : ''}${r.margin})`}
        </span>
      </div>
      {r.difficulty === 0 && r.hungerOnes && r.outcome !== 'bestial-failure' && (
        <div className="roll-note">A Hunger die shows 1: a bestial failure if this roll fails.</div>
      )}
    </div>
  );
}

function RouseView({ r }: { r: RouseResult }) {
  return (
    <div className={`roll-card ${r.passed ? 'outcome-success' : 'outcome-failure'}`}>
      <div className="dice-row">
        <Die value={r.die} hunger={!r.passed} />
      </div>
      <div className="roll-summary">
        <span className="outcome">{r.passed ? 'Rouse check passed' : 'Rouse check failed: Hunger +1'}</span>
      </div>
    </div>
  );
}

export function ChatLog({ messages, myUserId, onWillpower, onLoadOlder, loadingOlder }: Props) {
  const box = useRef<HTMLDivElement>(null);
  const stick = useRef(true);
  const prevFirst = useRef<string | undefined>(undefined);
  const prevHeight = useRef(0);

  // Keep the view at the bottom when new messages arrive (unless the reader scrolled up),
  // and keep the reader's place when older messages are added above.
  useLayoutEffect(() => {
    const el = box.current;
    if (!el) return;
    const first = messages[0]?.messageId;
    if (prevFirst.current && first !== prevFirst.current && prevHeight.current) {
      el.scrollTop += el.scrollHeight - prevHeight.current;
    } else if (stick.current) {
      el.scrollTop = el.scrollHeight;
    }
    prevFirst.current = first;
    prevHeight.current = el.scrollHeight;
  }, [messages]);

  useEffect(() => {
    const el = box.current;
    if (!el) return;
    const onScroll = () => {
      stick.current = el.scrollHeight - el.scrollTop - el.clientHeight < 60;
      prevHeight.current = el.scrollHeight;
    };
    el.addEventListener('scroll', onScroll);
    return () => el.removeEventListener('scroll', onScroll);
  }, []);

  const rerolledIds = new Set(messages.filter((m) => m.rerollOf).map((m) => m.rerollOf));

  return (
    <div className="chat-log" ref={box} role="log" aria-live="polite">
      {onLoadOlder && (
        <button type="button" className="btn small ghost older" onClick={onLoadOlder} disabled={loadingOlder}>
          {loadingOlder ? 'Loading…' : 'Load older messages'}
        </button>
      )}
      {messages.length === 0 && <p className="muted center-small">No messages yet. Say hello, or roll some dice.</p>}
      {messages.map((m) => {
        if (m.kind === 'system') {
          return (
            <div key={m.messageId} className="msg system">
              {m.text} <span className="msg-time">{time(m.createdAt)}</span>
            </div>
          );
        }
        const who = m.characterName ? (
          <>
            <strong>{m.characterName}</strong> <span className="muted small">({m.displayName})</span>
          </>
        ) : (
          <strong>{m.displayName}</strong>
        );
        const mine = m.userId === myUserId;
        const canWillpower =
          mine &&
          m.dice?.kind === 'roll' &&
          !m.rerollOf &&
          !m.willpowerUsed &&
          !rerolledIds.has(m.messageId) &&
          willpowerTargets(m.dice.regular).length > 0;
        return (
          <div key={m.messageId} className={`msg ${m.kind}${mine ? ' mine' : ''}`}>
            <div className="msg-head">
              {who}
              {m.kind === 'roll' && m.text && <span className="roll-label">{m.text}</span>}
              <span className="msg-time">{time(m.createdAt)}</span>
            </div>
            {m.kind === 'chat' && <div className="msg-text">{m.text}</div>}
            {m.dice?.kind === 'roll' && <RollView r={m.dice} />}
            {m.dice?.kind === 'rouse' && <RouseView r={m.dice} />}
            {canWillpower && (
              <button type="button" className="btn small" onClick={() => onWillpower(m.messageId)} title="Reroll up to three failed regular dice (costs 1 Superficial Willpower damage)">
                Willpower reroll
              </button>
            )}
          </div>
        );
      })}
    </div>
  );
}
