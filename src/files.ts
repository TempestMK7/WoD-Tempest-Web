// Saving a character to a file and opening one: the same .txt (JSON) format as
// the Unity app, so files move freely between the two.
import { parseCharacter, serializeCharacter } from './data/character';
import type { CharacterData } from './data/types';

export function downloadCharacter(c: CharacterData): void {
  const name = (c.Name || 'WoDCharacter').replace(/[\/:*?"<>|]+/g, '_');
  const blob = new Blob([serializeCharacter(c)], { type: 'text/plain' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `${name}.txt`;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

/** Reads a character file; throws a readable error if it is not one. */
export async function readCharacterFile(file: File): Promise<CharacterData> {
  try {
    return parseCharacter(await file.text());
  } catch {
    throw new Error('That file is not a character sheet saved from this site or the Unity app.');
  }
}
