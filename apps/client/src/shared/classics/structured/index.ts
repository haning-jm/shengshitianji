import { LUN_DATA } from './lun-data';
import { JUE_DATA } from './jue-data';
import type { ClassicText, ClassicType, PalaceName } from './types';

export { LUN_DATA, JUE_DATA };
export type { ClassicText, ClassicSentence, TriggerRule, MatchedSentence, PalaceName } from './types';
export { matchSentences, matchLunSentences } from './matcher';

export function getLunByPalace(palace: PalaceName): ClassicText | undefined {
  return LUN_DATA.find((l) => l.palace === palace);
}

export function getJueByPalace(palace: PalaceName): ClassicText | undefined {
  return JUE_DATA.find((j) => j.palace === palace);
}

export function getAllLuns(): ClassicText[] {
  return LUN_DATA;
}

export function getAllJues(): ClassicText[] {
  return JUE_DATA;
}

export function searchStructuredClassics(
  query: string,
  options?: { type?: ClassicType; palace?: PalaceName; tag?: string }
): ClassicText[] {
  const q = query.trim();
  if (!q) {
    const list = options?.type === 'lun'
      ? LUN_DATA
      : options?.type === 'jue'
        ? JUE_DATA
        : [...LUN_DATA, ...JUE_DATA];
    return list.filter((item) => {
      if (options?.palace && item.palace !== options.palace) return false;
      if (options?.tag && !item.tags.includes(options.tag)) return false;
      return true;
    });
  }

  const list = options?.type === 'lun'
    ? LUN_DATA
    : options?.type === 'jue'
      ? JUE_DATA
      : [...LUN_DATA, ...JUE_DATA];

  return list.filter((item) => {
    if (options?.palace && item.palace !== options.palace) return false;
    if (options?.tag && !item.tags.includes(options.tag)) return false;
    return item.title.includes(q) || item.original.includes(q);
  });
}
