// Roll buttons for a pool written as text ("Wits + Occult|Wits + Science"): one per pool.
import { parsePools, poolAbility } from '../data/pools';
import type { BaseSpecificAbility, CharacterData } from '../data/types';

interface Props {
  c: CharacterData;
  name: string;
  header: string;
  pool: string;
  onRoll: (ability: BaseSpecificAbility) => void;
}

export function RollButtons({ c, name, header, pool, onRoll }: Props) {
  const pools = parsePools(pool);
  return (
    <>
      {pools.map((p) => (
        <button key={p.text} type="button" className="btn small" title={`Roll ${p.text}`} onClick={() => onRoll(poolAbility(c, name, header, p))}>
          Roll{pools.length > 1 ? `: ${p.text.split(/\s+vs\s+/i)[0]}` : ''}
        </button>
      ))}
    </>
  );
}

export function matches(texts: string[], filter: string): boolean {
  const f = filter.trim().toLowerCase();
  return !f || texts.some((t) => t.toLowerCase().includes(f));
}
