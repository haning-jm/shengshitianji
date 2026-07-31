import { clsx } from 'clsx';
import { useHexagramStore } from '@/shared/store/hexagramStore';

// 统一的面板块组件
function Panel({ title, children, highlight = false }: { title: string; children: React.ReactNode; highlight?: boolean }) {
  return (
    <div>
      <div className="flex items-center gap-1.5 mb-1.5">
        <div className="w-1 h-3 bg-zw-gold/60 rounded-full" />
        <span className="text-xs font-semibold text-zw-gold">{title}</span>
      </div>
      <div className={clsx(
        'rounded p-2 border',
        highlight ? 'bg-zw-gold/5 border-zw-gold/30' : 'bg-zw-bg-primary border-zw-border'
      )}>
        {children}
      </div>
    </div>
  );
}

// 关系颜色
function getRelationColor(relation: string) {
  if (relation.includes('吉') || relation === '比和（吉）') return 'text-zw-success';
  if (relation.includes('凶')) return 'text-zw-danger';
  return 'text-zw-warning';
}

// ==================== 古法体用派 ====================
function GutiPanel() {
  const { gutiSchoolResult } = useHexagramStore();
  if (!gutiSchoolResult) return null;

  const { tiYong, seasonQi, conclusion } = gutiSchoolResult;

  return (
    <div className="space-y-3 text-xs">
      <Panel title="体用生克">
        <div className="space-y-1">
          <div className="flex justify-between">
            <span className="text-zw-text-tertiary">体卦</span>
            <span className="text-zw-text-primary">{tiYong.tiName}（{tiYong.tiElement}）</span>
          </div>
          <div className="flex justify-between">
            <span className="text-zw-text-tertiary">用卦</span>
            <span className="text-zw-text-primary">{tiYong.yongName}（{tiYong.yongElement}）</span>
          </div>
          <div className="flex justify-between pt-1 border-t border-zw-border">
            <span className="text-zw-text-tertiary">关系</span>
            <span className={clsx('font-semibold', getRelationColor(tiYong.relation))}>
              {tiYong.relation}
            </span>
          </div>
        </div>
      </Panel>

      <Panel title="四季卦气旺衰">
        <table className="w-full text-center">
          <thead>
            <tr className="text-zw-text-tertiary">
              <th className="py-1">季节</th>
              <th className="py-1">体卦</th>
              <th className="py-1">用卦</th>
            </tr>
          </thead>
          <tbody>
            <tr className="text-zw-gold">
              <td className="py-1">{seasonQi.season}</td>
              <td className="py-1">{seasonQi.tiWangShuai}</td>
              <td className="py-1">{seasonQi.yongWangShuai}</td>
            </tr>
          </tbody>
        </table>
      </Panel>

      <Panel title="断语" highlight>
        <div className="text-zw-text-primary leading-relaxed">
          {conclusion}
        </div>
      </Panel>
    </div>
  );
}

// ==================== 主组件 ====================
export function SchoolPanel() {
  const { mainDiagram } = useHexagramStore();

  if (!mainDiagram) {
    return (
      <div className="flex items-center justify-center text-zw-text-tertiary text-sm py-6">
        请先起卦
      </div>
    );
  }

  return (
    <div className="bg-zw-bg-secondary rounded-lg p-3 overflow-y-auto">
      <GutiPanel />
    </div>
  );
}
