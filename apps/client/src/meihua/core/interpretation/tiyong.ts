// src/core/meihua/interpretation/tiyong.ts
// 体用生克核心吉凶 — 第一优先级断卦
// 严格遵循邵雍《梅花易数》原著

import { isSheng, isKe } from '../foundation/utils';

export interface TiYongResult {
  relation: string;    // "用生体（吉）" / "体克用（中吉）" / "比和（平）" / "体生用（泄气）" / "用克体（凶）"
  judgment: '大吉' | '中吉' | '平顺' | '损耗' | '大凶';
}

/**
 * 体用生克核心吉凶判断
 * 第一优先级断卦，判断体用五行生克关系
 * 
 * 判定逻辑：
 * - 用生体 → 大吉（万事顺遂，有人相助）
 * - 体克用 → 中吉（费力可成，事缓则圆）
 * - 体用比和 → 平顺（无吉无凶，谋事可成）
 * - 体生用 → 损耗（耗泄元气，事倍功半）
 * - 用克体 → 大凶（诸事不顺，宜静不宜动）
 */
export function analyzeTiYong(tiWuxing: string, yongWuxing: string): TiYongResult {
  if (isSheng(yongWuxing, tiWuxing)) {
    return {
      relation: `用生体（${yongWuxing}生${tiWuxing}）`,
      judgment: '大吉',
    };
  }

  if (isKe(tiWuxing, yongWuxing)) {
    return {
      relation: `体克用（${tiWuxing}克${yongWuxing}）`,
      judgment: '中吉',
    };
  }

  if (tiWuxing === yongWuxing) {
    return {
      relation: `比和（${tiWuxing}比和）`,
      judgment: '平顺',
    };
  }

  if (isSheng(tiWuxing, yongWuxing)) {
    return {
      relation: `体生用（${tiWuxing}生${yongWuxing}）`,
      judgment: '损耗',
    };
  }

  if (isKe(yongWuxing, tiWuxing)) {
    return {
      relation: `用克体（${yongWuxing}克${tiWuxing}）`,
      judgment: '大凶',
    };
  }

  return { relation: '未知', judgment: '平顺' };
}