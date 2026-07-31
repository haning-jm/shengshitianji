// TODO 待补充：开源仓库地址（填入后"开源项目"区域自动显示）
const GITHUB_URL = '';

function copyLink(url: string) {
  try { navigator.clipboard?.writeText(url); } catch { /* ignore */ }
}

export function AboutPage() {
  return (
    <div className="min-h-full flex flex-col items-center px-4 py-8 text-center">
      <h1 className="text-2xl font-bold text-zw-gold">盛世天机</h1>
      <p className="text-[0.625rem] text-zw-text-tertiary mt-1">v{__APP_VERSION__}</p>
      <p className="text-xs text-zw-text-secondary mt-6 leading-relaxed max-w-xs">
        盛世天机是集紫微斗数、八字命理、六爻占卜、梅花易数、八字合婚、嫁娶择日于一体的传统文化命理工具，
        严格遵守古法排盘，Web / Android / PC 三端共用一套源码。
      </p>
      <div className="w-full mt-8 rounded-xl border border-zw-border bg-zw-bg-secondary p-4 text-left space-y-3">
        {GITHUB_URL && (
          <div>
            <div className="text-[0.625rem] text-zw-text-tertiary">开源项目</div>
            <button
              onClick={() => copyLink(GITHUB_URL)}
              className="text-xs text-zw-info break-all mt-0.5 hover:underline"
            >
              {GITHUB_URL}
            </button>
            <p className="text-[0.625rem] text-zw-text-tertiary mt-0.5">点击复制链接</p>
          </div>
        )}
        <div className={GITHUB_URL ? 'border-t border-zw-border pt-3' : ''}>
          <div className="text-[0.625rem] text-zw-text-tertiary">免责声明</div>
          <p className="text-[0.625rem] text-zw-text-secondary mt-1 leading-relaxed">
            本应用内容仅供传统文化研究与娱乐参考，不构成任何决策建议。
          </p>
        </div>
      </div>
    </div>
  );
}
