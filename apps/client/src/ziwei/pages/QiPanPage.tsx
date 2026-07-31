import { useNavigate } from 'react-router-dom';
import { BirthForm } from '@/shared/components/BirthForm';
import { useChartStore } from '@/ziwei/store/chartStore';
import { ClockIcon, TrashIcon } from '@/ziwei/components/icons';
import { toast } from '@/shared/components/toast';
import { MingPanPage } from '@/ziwei/pages/MingPanPage';
import { isMobileViewport } from '@/shared/utils/viewport';

export function QiPanPage() {
  const navigate = useNavigate();
  const { history, generate, loadChart, removeHistory, clearHistory } = useChartStore();
  const chart = useChartStore((s) => s.chart);

  const handleSubmit = async (birthInfo: Parameters<typeof generate>[0]) => {
    await generate(birthInfo);
    if (!isMobileViewport()) {
      navigate('/ming-pan');
    }
  };

  const handleLoadHistory = (id: string) => {
    const item = history.find((h) => h.id === id);
    if (item) {
      loadChart(item);
      if (!isMobileViewport()) {
        navigate('/ming-pan');
      }
      toast('已加载历史命盘', 'success');
    }
  };

  const formatDate = (ts: number) => {
    const d = new Date(ts);
    return `${d.getFullYear()}/${d.getMonth() + 1}/${d.getDate()} ${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;
  };

  return (
    <div className="space-y-6 pb-12">
      <section className="relative overflow-hidden rounded-2xl border border-zw-border bg-zw-bg-secondary">
        <div className="absolute inset-0 opacity-30 pointer-events-none">
          <div className="absolute top-0 right-0 w-72 h-72 md:w-96 md:h-96 bg-zw-gold/10 rounded-full blur-3xl -translate-y-1/2 translate-x-1/3" />
          <div className="absolute bottom-0 left-0 w-60 h-60 md:w-80 md:h-80 bg-zw-accent/10 rounded-full blur-3xl translate-y-1/3 -translate-x-1/4" />
        </div>
        <div className="relative z-10 px-4 md:px-6 py-8 md:py-10 text-center">
          <div className="max-w-xl mx-auto">
            <h1 className="text-lg font-bold text-zw-gold mb-4">紫微斗数</h1>
            <BirthForm onSubmit={handleSubmit} />
          </div>
        </div>
      </section>

      {/* 手机端：起盘后在同一页内直接显示命盘（单页流程） */}
      {chart && isMobileViewport() && (
        <section className="min-h-full space-y-6">
          <MingPanPage />
        </section>
      )}

      {history.length > 0 && (
        <section className="rounded-xl border border-zw-border bg-zw-bg-secondary p-5">
          <div className="flex items-center justify-between mb-4">
            <div className="flex items-center gap-2">
              <ClockIcon className="w-4 h-4 text-zw-gold" />
              <h2 className="text-sm font-semibold text-zw-text-primary">最近命盘</h2>
            </div>
            <button
              onClick={clearHistory}
              className="text-xs text-zw-text-tertiary hover:text-zw-danger transition-colors"
            >
              清空
            </button>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
            {history.slice(0, 6).map((item) => (
              <div
                key={item.id}
                className="group flex items-center justify-between p-3 rounded-lg border border-zw-border bg-zw-bg-primary hover:border-zw-gold/40 transition-colors"
              >
                <button
                  onClick={() => handleLoadHistory(item.id)}
                  className="flex-1 text-left"
                >
                  <div className="text-sm font-medium text-zw-text-primary truncate">
                    {item.birthInfo.name || '未命名命盘'}
                  </div>
                  <div className="text-[0.625rem] text-zw-text-tertiary mt-0.5">
                    {item.birthInfo.year}年{item.birthInfo.month}月{item.birthInfo.day}日 ·
                    {item.birthInfo.gender === 'male' ? '男' : '女'} · {formatDate(item.createdAt)}
                  </div>
                </button>
                <button
                  onClick={() => removeHistory(item.id)}
                  className="ml-2 p-1.5 rounded-md text-zw-text-tertiary hover:text-zw-danger hover:bg-zw-bg-secondary opacity-0 group-hover:opacity-100 transition-all"
                  title="删除"
                >
                  <TrashIcon className="w-3.5 h-3.5" />
                </button>
              </div>
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
