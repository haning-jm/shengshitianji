/**
 * 六爻解读摘要生成器 - 将 hexagramStore 状态格式化解卦文本
 */
import type { HexagramState, SixMemberInfo } from '@/store/hexagramStore';
import type { GodEvilResult, ChangeMeanResult } from '@/core/hexagram/types';

const YAO_LABEL = ['初', '二', '三', '四', '五', '上'];

export function generateLiuyaoSummary(state: HexagramState, aiQuestion?: string): string {
  const lines: string[] = [];
  const { mainDiagram, changedDiagram, eachOther, sixMembers, sixGods, godEvils, changeMeans, yongShen, question } = state;

  if (!mainDiagram) return '';

  if (aiQuestion?.trim()) {
    lines.push('## 所问之事');
    lines.push(aiQuestion.trim());
    lines.push('');
  }

  lines.push('## 卦象概要');
  if (question) lines.push(`**问事** ${question}`);
  lines.push(`**主卦** ${mainDiagram.name}`);
  if (mainDiagram.tip) lines.push(`**卦义** ${mainDiagram.tip}`);
  if (changedDiagram) lines.push(`**变卦** ${changedDiagram.name}`);
  if (eachOther) {
    const w = YAO_LABEL[eachOther.world] ?? String(eachOther.world + 1);
    const r = YAO_LABEL[eachOther.response] ?? String(eachOther.response + 1);
    lines.push(`**世爻** ${w}爻 · **应爻** ${r}爻`);
  }
  if (yongShen) lines.push(`**用神** ${yongShen}`);
  lines.push('');

  lines.push('## 六亲纳甲');
  sixMembers.forEach((m: SixMemberInfo, i: number) => {
    const label = YAO_LABEL[i] ?? String(i + 1);
    const god = sixGods[i] ?? '';
    const member = m?.sixMember?.name ?? '';
    const gan = m?.heavenStem?.name ?? '';
    const zhi = m?.earthBranch?.name ?? '';
    const ganZhi = gan && zhi ? `${gan}${zhi}` : '';
    const detail = [ganZhi, member, god].filter(Boolean).join(' · ');
    const isWorld = eachOther && eachOther.world === i;
    const isResponse = eachOther && eachOther.response === i;
    const tag = isWorld ? '（世）' : isResponse ? '（应）' : '';
    lines.push(`- ${label}爻 ${detail}${tag}`);
  });
  lines.push('');

  if (godEvils && godEvils.some((row) => row && row.length > 0)) {
    lines.push('## 神煞');
    godEvils.forEach((row: GodEvilResult[], i: number) => {
      if (row && row.length > 0) {
        const label = YAO_LABEL[i] ?? String(i + 1);
        const evils = row.map((e: GodEvilResult) => e?.name).filter(Boolean).join('、');
        if (evils) lines.push(`- ${label}爻：${evils}`);
      }
    });
    lines.push('');
  }

  if (changeMeans && changeMeans.length > 0) {
    lines.push('## 变爻断义');
    changeMeans.forEach((cm: ChangeMeanResult) => {
      if (cm?.meaning) lines.push(`- ${cm.meaning}${cm.detail ? '：' + cm.detail : ''}`);
    });
    lines.push('');
  }

  lines.push('## 断卦总纲');
  lines.push('以上为卦象结构化数据。解卦须以用神为核心，看其旺衰、动静、生扶拱合与刑冲克害，结合世应、变爻与日辰综合研判。');

  return lines.join('\n');
}
