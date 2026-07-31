import { ziWeiQuanShu } from '../data/quanshu';
import type { ClassicText, ClassicSentence, PalaceName } from './types';

const PALACE_NAMES: PalaceName[] = [
  '命宫', '兄弟宫', '夫妻宫', '子女宫', '财帛宫', '疾厄宫',
  '迁移宫', '交友宫', '官禄宫', '田宅宫', '福德宫', '父母宫',
];

export function detectPalace(title: string): PalaceName | undefined {
  return PALACE_NAMES.find((p) => title.includes(p));
}

function buildSentences(text: string): ClassicSentence[] {
  return text
    .replace(/([。；])/g, '$1\n')
    .split('\n')
    .map((s) => s.trim())
    .filter(Boolean)
    .map((text) => ({ text }));
}

function sanitizeTitle(title: string): string {
  return title
    .replace(/[\s·《》]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

function buildTags(type: ClassicText['type'], title: string, palace?: PalaceName): string[] {
  if (palace) {
    return ['十二宫', palace];
  }
  if (title.includes('安星')) {
    return ['安星'];
  }
  return type === 'lun' ? ['杂论'] : ['杂诀'];
}

export function extractClassics(): { luns: ClassicText[]; jues: ClassicText[] } {
  const luns: ClassicText[] = [];
  const jues: ClassicText[] = [];

  for (const chapter of ziWeiQuanShu.chapters) {
    const title = chapter.title;
    const original = chapter.paragraphs.map((p) => p.text).join('\n');
    const palace = detectPalace(title);

    const base: Omit<ClassicText, 'type' | 'tags'> & { tags: string[] } = {
      id: `qs-${sanitizeTitle(title)}`,
      title,
      palace,
      original,
      sentences: buildSentences(original),
      tags: [],
    };

    if (title.includes('诀')) {
      jues.push({ ...base, type: 'jue', tags: buildTags('jue', title, palace) });
    } else if (title.includes('论')) {
      luns.push({ ...base, type: 'lun', tags: buildTags('lun', title, palace) });
    }
  }

  return { luns, jues };
}

export function validateExtraction(): void {
  const { luns, jues } = extractClassics();
  // eslint-disable-next-line no-console
  console.log(`提取完成：论 ${luns.length} 篇，诀 ${jues.length} 篇`);
}
