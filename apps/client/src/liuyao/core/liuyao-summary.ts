/**
 * 六爻解读生成器
 *
 * 将 hexagramStore 状态格式化为 AiContent 兼容的解卦文本。
 * 依据卦象、世应、六亲纳甲、神煞、变爻，铁口直断。
 */
import type { HexagramState } from '@/shared/store/hexagramStore';
import { hexagramCore } from '@/shared/hexagram/core';

const YAO_LABEL = ['初', '二', '三', '四', '五', '上'];

/** 爻旺衰装饰标记 → 中文（getDecoration 返回的 class 片段） */
const DECO_MAP: Record<string, string> = {
  dead: '旬空',
  'month-break': '月破',
  'month-half-break': '月破可解',
  active: '暗动',
  'active-inner': '卦内暗动',
  'day-break': '日破',
  'day-half-break': '假日破',
};

function decoLabel(raw: string): string {
  const tokens = raw.trim().split(/\s+/).filter(Boolean);
  const labels: string[] = [];
  if (tokens.includes('active')) {
    labels.push(tokens.includes('inner') ? '卦内暗动' : '暗动');
  }
  for (const k of ['dead', 'month-break', 'month-half-break', 'day-break', 'day-half-break']) {
    if (tokens.includes(k)) labels.push(DECO_MAP[k]);
  }
  return labels.join('、');
}

/** 爻是否为动爻（6=老阴动，9=老阳动） */
function isMoving(symbols: number[], i: number): boolean {
  return !!symbols && (symbols[i] === 6 || symbols[i] === 9);
}

export function generateLiuyaoSummary(state: HexagramState, aiQuestion?: string): string {
  const lines: string[] = [];
  const { mainDiagram, changedDiagram, eachOther, sixMembers, sixGods, godEvils, changeMeans, yongShen, question, lunarInfo, decorations, symbols } = state;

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
  // 日辰月建：六爻以日辰为断事之主宰，月建定月内旺衰，必须直给
  if (lunarInfo) {
    lines.push(`**日辰** ${lunarInfo.day}（${lunarInfo.dayBranch}日） · **月建** ${lunarInfo.month}（${lunarInfo.monthBranch}月）`);
    if (lunarInfo.deadBranches && lunarInfo.deadBranches.length > 0) {
      lines.push(`**旬空** ${lunarInfo.deadBranches.join('、')}`);
    }
  }
  lines.push('');

  lines.push('## 六亲纳甲');
  sixMembers.forEach((m, i) => {
    const label = YAO_LABEL[i] ?? String(i + 1);
    const god = sixGods[i] ?? '';
    const member = m?.sixMember?.name ?? '';
    const gan = m?.heavenStem?.name ?? '';
    const zhi = m?.earthBranch?.name ?? '';
    const ganZhi = gan && zhi ? `${gan}${zhi}` : '';
    const detail = [ganZhi, member, god].filter(Boolean).join(' · ');
    const tag = [
      isMoving(symbols, i) ? '动' : '',
      eachOther && eachOther.world === i ? '世' : '',
      eachOther && eachOther.response === i ? '应' : '',
    ].filter(Boolean).map((t) => `（${t}）`).join('');
    // 每爻旺衰装饰：旬空/月破/日破/暗动（决定用神旺衰与应期）
    const deco = decorations && decorations[i] ? decoLabel(decorations[i]) : '';
    lines.push(`- ${label}爻 ${detail}${tag}${deco ? ` · ${deco}` : ''}`);
  });
  lines.push('');

  if (godEvils && godEvils.some((row) => row && row.length > 0)) {
    lines.push('## 神煞');
    godEvils.forEach((row, i) => {
      if (row && row.length > 0) {
        const label = YAO_LABEL[i] ?? String(i + 1);
        // 神煞完整提交：名称（落支·来源·吉凶），供 AI 断吉凶时参考
        const evils = row
          .map((e) => {
            if (!e?.name) return '';
            const catLabel = e.category === 'month' ? '月' : e.category === 'year' ? '年' : '日';
            const natureLabel = e.nature === 'good' ? '吉' : e.nature === 'bad' ? '凶' : '';
            return `${e.name}（${e.branch || '—'}·${catLabel}${natureLabel ? `·${natureLabel}` : ''}）`;
          })
          .filter(Boolean)
          .join('、');
        if (evils) lines.push(`- ${label}爻：${evils}`);
      }
    });
    lines.push('');
  }

  if (changeMeans && changeMeans.length > 0) {
    lines.push('## 动爻变爻关系');
    changeMeans.forEach((cm) => {
      if (cm?.meaning) lines.push(`- ${cm.meaning}${cm.detail ? '：' + cm.detail : ''}`);
    });
    lines.push('');
  }

  // 变卦纳甲：变卦六亲随本宫五行（火珠林法），供 AI 断变爻所临六亲
  if (changedDiagram && mainDiagram.host) {
    const changedMembers = hexagramCore.getSixMembers(changedDiagram, mainDiagram.host.element);
    lines.push('## 变卦纳甲');
    changedMembers.forEach((cm, i) => {
      const label = YAO_LABEL[i] ?? String(i + 1);
      const gan = cm?.heavenStem?.name ?? '';
      const zhi = cm?.earthBranch?.name ?? '';
      const ganZhi = gan && zhi ? `${gan}${zhi}` : '';
      const member = cm?.sixMember?.name ?? '';
      lines.push(`- ${label}爻 ${[ganZhi, member].filter(Boolean).join(' · ')}${isMoving(symbols, i) ? '（动）' : ''}`);
    });
    lines.push('');
  }

  lines.push('## 断卦总纲');
  lines.push('以上为卦象结构化数据。解卦须以用神为核心，看其旺衰、动静、生扶拱合与刑冲克害，结合世应、动爻与日辰月建综合研判。');

  return lines.join('\n');
}
