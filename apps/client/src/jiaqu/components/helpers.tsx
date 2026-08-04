/**
 * 嫁娶择日 - 通用小组件
 */
import type { ReactNode } from 'react';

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
