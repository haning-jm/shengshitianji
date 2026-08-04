import { useNavigate } from 'react-router-dom';
import { ROUTES } from '@/shared/constants/routes';
import { BirthForm } from '@/shared/components/BirthForm';
import { useChartStore } from '@/ziwei/store/chartStore';
import { MingPanPage } from '@/ziwei/pages/MingPanPage';
import { isMobileViewport } from '@/shared/utils/viewport';

export function QiPanPage() {
  const navigate = useNavigate();
  const { generate } = useChartStore();
  const chart = useChartStore((s) => s.chart);

  const handleSubmit = async (birthInfo: Parameters<typeof generate>[0]) => {
    await generate(birthInfo);
    if (!isMobileViewport()) {
      navigate(ROUTES.mingPan);
    }
  };

  return (
    <div className="space-y-6">
      {/* 起盘表单：手机端起盘后隐藏，点重起清除 chart 后恢复 */}
      {(!chart || !isMobileViewport()) && (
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
      )}

      {/* 手机端：起盘后只显示命盘（单页流程） */}
      {chart && isMobileViewport() && (
        <section className="min-h-full space-y-6">
          <MingPanPage />
        </section>
      )}
    </div>
  );
}
