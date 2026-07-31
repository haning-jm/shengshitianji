/**
 * 嫁娶择日 - 通用小组件与共享常量
 */
import type { ReactNode } from 'react';
import type { XingJiaMonthType } from '@/jiaqu/core';

/** 星期中文映射 */
export const WEEKDAY_CN = ['日', '一', '二', '三', '四', '五', '六'];

/** 行嫁月份类型颜色 */
export const XINGJIA_COLOR: Record<XingJiaMonthType, string> = {
  '大利': 'var(--zw-green-trad)',
  '小利': 'var(--zw-green-trad)',
  '妨翁姑': 'var(--zw-orange-trad)',
  '妨父母': 'var(--zw-orange-trad)',
  '妨夫主': 'var(--zw-red-trad)',
  '妨女身': 'var(--zw-red-trad)',
};

export function SectionTitle({ children }: { children: ReactNode }) {
  return <div className=" text-[0.6875rem] font-medium text-zw-text-primary">{children}</div>;
}

export function Field({ label, required, children }: { label: string; required?: boolean; children: ReactNode }) {
  return (
    <div>
      <label className="block text-[0.6875rem] text-zw-text-secondary mb-0.5">
        {label}
        {required && <span className="text-[var(--zw-red-trad)] ml-0.5">*</span>}
      </label>
      {children}
    </div>
  );
}

export function InfoRow({ label, value, valueColor, tooltip }: { label: string; value: string; valueColor?: string; tooltip?: string }) {
  return (
    <div className="flex items-center justify-between text-[0.6875rem] ">
      <span className="text-zw-text-secondary" title={tooltip}>{label}</span>
      <span className="text-zw-text-primary" style={valueColor ? { color: valueColor } : undefined}>
        {value}
      </span>
    </div>
  );
}
