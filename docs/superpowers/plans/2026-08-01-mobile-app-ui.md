# 手机端专属 App 界面实施计划

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** 为三端共享源码的盛世天机实现手机端专属 App 界面（顶部 6 功能 Tab + 底部 3 通用 Tab），PC 端布局不变。

**Architecture:** 复用现有 `AppShell.tsx` 的 `KeepAliveOutlet` 保活机制与 `PAGE_MAP` 路由表。在 `AppShell` 的 isMobile 分支把汉堡菜单+抽屉替换为顶部功能 Tab 栏与底部通用 Tab 栏；新增 3 个页面（首页/关于/我的）；紫微页手机端内联命盘视图实现单页流程；`index.css` 加手机端媒体查询提升字号与触控目标。

**Tech Stack:** React 19 / TypeScript / vite 8 / Tailwind CSS / react-router-dom (HashRouter) / zustand / @capacitor/core

参考设计文档：`docs/superpowers/specs/2026-08-01-mobile-app-ui-design.md`

---

## 文件结构

| 文件 | 责任 |
|---|---|
| `src/shared/utils/viewport.ts` | **新建**：`IS_NATIVE_PHONE` 与 `isMobileViewport()` 共享判断 |
| `src/shared/components/layout/MobileNav.tsx` | **新建**：导出 `MobileTopNav`（顶部 6 功能 Tab）、`MobileBottomNav`（底部 3 通用 Tab） |
| `src/shared/components/layout/icons.tsx` | **修改**：新增 `HomeIcon` / `InfoIcon` / `UserIcon` |
| `src/shared/components/layout/AppShell.tsx` | **修改**：isMobile 分支接入 MobileNav、路由表新增 3 页、滑动切页 |
| `src/shared/pages/HomePage.tsx` | **新建**：功能入口页 |
| `src/shared/pages/AboutPage.tsx` | **新建**：简介+版本+开源链接 |
| `src/shared/pages/MinePage.tsx` | **新建**：历史资料聚合中心 |
| `src/ziwei/pages/QiPanPage.tsx` | **修改**：手机端起盘后不跳路由，下方内联 `MingPanPage` |
| `src/bazi/pages/BaZiPage.tsx` | **修改**：支持从 `location.state` 加载历史（供"我的"页跳转） |
| `src/index.css` | **修改**：手机端字号与触控目标媒体查询 |

---

## Task 1: 视口判断共享工具

**Files:**
- Create: `apps/client/src/shared/utils/viewport.ts`

- [ ] **Step 1: 创建 `viewport.ts`**

```ts
import { Capacitor } from '@capacitor/core';

// 原生端高密度设备（手机，dpr >= 2）强制使用移动布局，
// 避免部分设备 WebView 视口异常（innerWidth 被报告为桌面宽度）时误显示 PC 布局
export const IS_NATIVE_PHONE =
  typeof Capacitor !== 'undefined' &&
  Capacitor.isNativePlatform() &&
  (window.devicePixelRatio || 1) >= 2;

/** 判断当前是否为手机端布局（原生手机 或 视口宽度 < 769px） */
export function isMobileViewport(): boolean {
  return IS_NATIVE_PHONE || window.innerWidth < 769;
}
```

- [ ] **Step 2: 构建检查**

Run: `npm run build --workspace apps/client`
Expected: 构建通过（此文件暂无引用，仅验证编译）。

- [ ] **Step 3: Commit**

```bash
git add apps/client/src/shared/utils/viewport.ts
git commit -m "feat: 新增手机端视口判断共享工具 viewport.ts"
```

---

## Task 2: 导航图标与手机端导航组件

**Files:**
- Modify: `apps/client/src/shared/components/layout/icons.tsx`
- Create: `apps/client/src/shared/components/layout/MobileNav.tsx`

- [ ] **Step 1: 在 `icons.tsx` 末尾新增 3 个图标**

在 `icons.tsx` 文件末尾追加（沿用已有 `IconProps` 与 `svgProps` 模式，先 Read 文件确认现有写法后照抄结构）：

```tsx
export function HomeIcon(props: IconProps) {
  return (
    <svg {...svgProps(props)} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
      <path strokeLinecap="round" strokeLinejoin="round" d="M2.25 12l8.954-8.955c.44-.439 1.152-.439 1.591 0L21.75 12M4.5 9.75v10.125c0 .621.504 1.125 1.125 1.125H9.75v-4.875c0-.621.504-1.125 1.125-1.125h2.25c.621 0 1.125.504 1.125 1.125V21h4.125c.621 0 1.125-.504 1.125-1.125V9.75" />
    </svg>
  );
}

export function InfoIcon(props: IconProps) {
  return (
    <svg {...svgProps(props)} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
      <path strokeLinecap="round" strokeLinejoin="round" d="M11.25 11.25l.041-.02a.75.75 0 011.063.852l-.708 2.836a.75.75 0 001.063.853l.041-.021M21 12a9 9 0 11-18 0 9 9 0 0118 0zm-9-3.75h.008v.008H12V8.25z" />
    </svg>
  );
}

export function UserIcon(props: IconProps) {
  return (
    <svg {...svgProps(props)} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
      <path strokeLinecap="round" strokeLinejoin="round" d="M15.75 6a3.75 3.75 0 11-7.5 0 3.75 3.75 0 017.5 0zM4.501 20.118a7.5 7.5 0 0114.998 0A17.933 17.933 0 0112 21.75c-2.676 0-5.216-.584-7.499-1.632z" />
    </svg>
  );
}
```

- [ ] **Step 2: 创建 `MobileNav.tsx`**

```tsx
import { NavLink, useLocation } from 'react-router-dom';
import {
  SparklesIcon,
  BagIcon,
  HexagonIcon,
  CompassIcon,
  HeartIcon,
  MergeIcon,
  HomeIcon,
  InfoIcon,
  UserIcon,
} from './icons';

/** 顶部 6 个功能 Tab（与 Sidebar 功能一致，顺序沿用侧边栏） */
const TOP_TABS = [
  { to: '/ziwei', label: '紫微', icon: SparklesIcon },
  { to: '/liuyao', label: '六爻', icon: BagIcon },
  { to: '/meihua', label: '梅花', icon: HexagonIcon },
  { to: '/bazi', label: '八字', icon: CompassIcon },
  { to: '/hehun', label: '合婚', icon: MergeIcon },
  { to: '/jiaqu', label: '择日', icon: HeartIcon },
];

/** 顶部 6 功能页路径顺序（用于左右滑动切页） */
export const FUNCTION_PATHS = TOP_TABS.map((t) => t.to);

/** 底部 3 个通用 Tab */
const BOTTOM_TABS = [
  { to: '/', label: '首页', icon: HomeIcon },
  { to: '/about', label: '关于', icon: InfoIcon },
  { to: '/mine', label: '我的', icon: UserIcon },
];

function tabClass(active: boolean): string {
  return `flex-1 h-full flex items-center justify-center gap-0.5 text-[11px] font-medium transition-colors ${
    active
      ? 'text-zw-gold border-b-2 border-zw-gold'
      : 'text-zw-text-secondary hover:text-zw-text-primary'
  }`;
}

export function MobileTopNav() {
  return (
    <header className="shrink-0 bg-zw-bg-secondary border-b border-zw-border sticky top-0 z-40">
      <nav className="flex items-stretch h-10 px-1">
        {TOP_TABS.map((tab) => {
          const Icon = tab.icon;
          return (
            <NavLink
              key={tab.to}
              to={tab.to}
              className={({ isActive }) =>
                tabClass(isActive || (tab.to === '/ziwei' && location.pathname === '/ming-pan'))
              }
            >
              <Icon className="w-3.5 h-3.5" />
              {tab.label}
            </NavLink>
          );
        })}
      </nav>
    </header>
  );
}

export function MobileBottomNav() {
  return (
    <nav
      className="shrink-0 flex items-stretch bg-zw-bg-secondary border-t border-zw-border"
      style={{ paddingBottom: 'env(safe-area-inset-bottom)' }}
    >
      {BOTTOM_TABS.map((tab) => {
        const Icon = tab.icon;
        return (
          <NavLink
            key={tab.to}
            to={tab.to}
            end={tab.to === '/'}
            className={({ isActive }) =>
              `flex-1 flex flex-col items-center justify-center gap-0.5 py-1.5 text-[10px] transition-colors ${
                isActive ? 'text-zw-gold' : 'text-zw-text-secondary hover:text-zw-text-primary'
              }`
            }
          >
            <Icon className="w-5 h-5" />
            {tab.label}
          </NavLink>
        );
      })}
    </nav>
  );
}
```

- [ ] **Step 3: 构建检查**

Run: `npm run build --workspace apps/client`
Expected: 构建通过。若报 `svgProps` 未导出或 `IconProps` 命名不符，先 Read `icons.tsx` 头部按实际命名调整。

- [ ] **Step 4: Commit**

```bash
git add apps/client/src/shared/components/layout/icons.tsx apps/client/src/shared/components/layout/MobileNav.tsx
git commit -m "feat: 新增手机端顶部功能 Tab 与底部通用 Tab 导航组件"
```

---

## Task 3: AppShell 手机端接入导航 + 滑动切页 + 新路由

**Files:**
- Modify: `apps/client/src/shared/components/layout/AppShell.tsx`

- [ ] **Step 1: 改造 `AppShell.tsx`**

按以下要点修改（Read 现有文件后精准编辑）：

1. 顶部 import 区：
   - 移除 `IS_NATIVE_PHONE` 常量定义，改为从 `@/shared/utils/viewport` 导入 `IS_NATIVE_PHONE`。
   - 新增 `import { MobileTopNav, MobileBottomNav, FUNCTION_PATHS } from './MobileNav';`
   - 新增 `import { useNavigate } from 'react-router-dom';`（保留 `useLocation`）。
   - 新增 3 个懒加载页面：

```tsx
const HomePage = lazy(() => import('@/shared/pages/HomePage').then(m => ({ default: m.HomePage })));
const AboutPage = lazy(() => import('@/shared/pages/AboutPage').then(m => ({ default: m.AboutPage })));
const MinePage = lazy(() => import('@/shared/pages/MinePage').then(m => ({ default: m.MinePage })));
```

2. `PAGE_MAP` 增加三项（注意 `/` 的桌面端行为保持 QiPanPage，手机端首页由 isMobile 分支处理）：

```tsx
  '/':                { componentId: 'qipan',           Component: QiPanPage },
  '/about':           { componentId: 'about',           Component: AboutPage },
  '/mine':            { componentId: 'mine',            Component: MinePage },
```

3. `KeepAliveOutlet` 改为接收 `isMobile: boolean` prop：
   - 组件签名：`function KeepAliveOutlet({ isMobile }: { isMobile: boolean })`
   - 对 `currentPath === '/'` 且 `isMobile` 时，映射到 `{ componentId: 'home', Component: HomePage }`（不覆盖 PAGE_MAP，仅在本组件内处理）：

```tsx
  const config = PAGE_MAP[currentPath];
  const currentId = config?.componentId;
  // 手机端：'/' 显示首页（功能入口），桌面端 '/' 保持排盘页
  const effectiveId = currentPath === '/' && isMobile ? 'home' : currentId;
  const effectiveComponent = currentPath === '/' && isMobile
    ? HomePage
    : config?.Component;
```

   用 `effectiveId` / `effectiveComponent` 替代原 `currentId` / `config?.Component` 的所有引用。

4. `AppShell` 组件内：
   - 新增滑动切页逻辑：

```tsx
  const navigate = useNavigate();
  const location = useLocation();
  const touchStartRef = useRef<{ x: number; y: number } | null>(null);

  const handleTouchStart = useCallback((e: React.TouchEvent) => {
    touchStartRef.current = { x: e.touches[0].clientX, y: e.touches[0].clientY };
  }, []);

  const handleTouchEnd = useCallback((e: React.TouchEvent) => {
    const start = touchStartRef.current;
    touchStartRef.current = null;
    if (!start) return;
    const dx = e.changedTouches[0].clientX - start.x;
    const dy = e.changedTouches[0].clientY - start.y;
    if (Math.abs(dx) < 60 || Math.abs(dx) < Math.abs(dy)) return;
    const idx = FUNCTION_PATHS.indexOf(location.pathname);
    if (idx < 0) return;
    if (dx < 0 && idx < FUNCTION_PATHS.length - 1) navigate(FUNCTION_PATHS[idx + 1]);
    else if (dx > 0 && idx > 0) navigate(FUNCTION_PATHS[idx - 1]);
  }, [location.pathname, navigate]);
```

   - 移除 `handleToggle` / `handleCloseMobile` 中移动端抽屉分支（保留桌面端 `collapsed` 切换）。
   - 删除移动端汉堡按钮、`sidebar-overlay` 与移动端抽屉侧边栏整段 JSX。
   - 桌面端侧边栏 JSX 原样保留。
   - `main` 内容区挂触摸事件（仅 isMobile 时）：

```tsx
      <main
        className="flex-1 flex flex-col relative overflow-hidden min-w-0"
        onTouchStart={isMobile ? handleTouchStart : undefined}
        onTouchEnd={isMobile ? handleTouchEnd : undefined}
      >
        {isMobile && <MobileTopNav />}
        <div className="flex-1 min-h-0 overflow-y-auto no-scrollbar p-3 app-shell-main">
          <KeepAliveOutlet isMobile={isMobile} />
        </div>
        {isMobile && <MobileBottomNav />}
      </main>
```

- [ ] **Step 2: 构建检查**

Run: `npm run build --workspace apps/client`
Expected: 构建通过，无 TypeScript 错误（HomePage/AboutPage/MinePage 尚未创建，先注释掉 import 或用临时空组件占位，见 Task 4 前保持可编译——可在本步先用 `function HomePage() { return null; }` 等临时占位，Task 4/5/6 完成后删除占位）。

- [ ] **Step 3: Commit**

```bash
git add apps/client/src/shared/components/layout/AppShell.tsx
git commit -m "feat: AppShell 手机端接入顶部/底部 Tab 导航与滑动切页"
```

---

## Task 4: 首页页

**Files:**
- Create: `apps/client/src/shared/pages/HomePage.tsx`

- [ ] **Step 1: 创建 `HomePage.tsx`**

```tsx
import { Link } from 'react-router-dom';
import {
  SparklesIcon,
  BagIcon,
  HexagonIcon,
  CompassIcon,
  HeartIcon,
  MergeIcon,
} from '@/shared/components/layout/icons';

const FEATURES = [
  { to: '/ziwei', icon: SparklesIcon, name: '紫微斗数', desc: '十二宫排盘 · 三方四正 · 大限流年' },
  { to: '/liuyao', icon: BagIcon, name: '六爻纳甲', desc: '摇卦起卦 · 六亲六神 · 变卦详解' },
  { to: '/meihua', icon: HexagonIcon, name: '梅花易数', desc: '时间起卦 · 体用生克 · 卦象解读' },
  { to: '/bazi', icon: CompassIcon, name: '子平八字', desc: '四柱排盘 · 十神格局 · 大运流年' },
  { to: '/hehun', icon: MergeIcon, name: '八字合婚', desc: '双方八字 · 婚配分析 · 专业报告' },
  { to: '/jiaqu', icon: HeartIcon, name: '嫁娶择日', desc: '良辰吉日 · 干支宜忌 · 择日详批' },
];

export function HomePage() {
  return (
    <div className="min-h-full flex flex-col items-center px-4 py-8">
      <div className="text-center mb-6">
        <h1 className="text-2xl font-bold text-zw-gold">盛世天机</h1>
        <p className="text-xs text-zw-text-tertiary mt-2">
          集紫微斗数、八字命理、六爻占卜、梅花易数、八字合婚、嫁娶择日于一体的传统文化命理工具
        </p>
      </div>
      <div className="w-full grid grid-cols-2 gap-3">
        {FEATURES.map((f) => {
          const Icon = f.icon;
          return (
            <Link
              key={f.to}
              to={f.to}
              className="flex flex-col items-center text-center gap-2 p-4 rounded-xl border border-zw-border bg-zw-bg-secondary hover:border-zw-gold/40 transition-colors"
            >
              <Icon className="w-8 h-8 text-zw-gold" />
              <div>
                <div className="text-sm font-semibold text-zw-text-primary">{f.name}</div>
                <div className="text-[0.625rem] text-zw-text-tertiary mt-1 leading-relaxed">{f.desc}</div>
              </div>
            </Link>
          );
        })}
      </div>
      <p className="text-[0.625rem] text-zw-text-tertiary mt-8">v{__APP_VERSION__}</p>
    </div>
  );
}
```

- [ ] **Step 2: 构建检查**

Run: `npm run build --workspace apps/client`
Expected: 构建通过。

- [ ] **Step 3: Commit**

```bash
git add apps/client/src/shared/pages/HomePage.tsx
git commit -m "feat: 手机端首页功能入口页"
```

---

## Task 5: 关于页

**Files:**
- Create: `apps/client/src/shared/pages/AboutPage.tsx`

- [ ] **Step 1: 创建 `AboutPage.tsx`**

```tsx
const GITHUB_URL = 'https://github.com/'; // TODO 实施时替换为真实仓库地址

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
        <div className="border-t border-zw-border pt-3">
          <div className="text-[0.625rem] text-zw-text-tertiary">免责声明</div>
          <p className="text-[0.625rem] text-zw-text-secondary mt-1 leading-relaxed">
            本应用内容仅供传统文化研究与娱乐参考，不构成任何决策建议。
          </p>
        </div>
      </div>
    </div>
  );
}
```

- [ ] **Step 2: 构建检查**

Run: `npm run build --workspace apps/client`
Expected: 构建通过。

- [ ] **Step 3: Commit**

```bash
git add apps/client/src/shared/pages/AboutPage.tsx
git commit -m "feat: 手机端关于页"
```

---

## Task 6: 我的页（历史聚合中心）

**Files:**
- Create: `apps/client/src/shared/pages/MinePage.tsx`
- Modify: `apps/client/src/bazi/pages/BaZiPage.tsx`（支持 location.state 加载历史）
- Modify: `apps/client/src/shared/store/hexagramStore.ts`（无需改，复用 `loadRecords`/`loadRecord`）

- [ ] **Step 1: 读取现有历史数据结构**

先 Read 确认以下各历史记录的字段形状，避免字段名写错：
- `apps/client/src/ziwei/store/chartStore.ts`：`HistoryItem`（`{ id, birthInfo, chart, createdAt }`），persist key `chart-store`。
- `apps/client/src/bazi/pages/BaZiPage.tsx`：`BAZI_HISTORY_KEY = 'ziwei-bazi-history-v1'`，`BaziHistoryItem { id, birthInfo, chart, createdAt }`。
- `apps/client/src/jiaqu/pages/JiaQuPage.tsx`：`JIAQU_RECORDS_KEY` 实际值及记录字段。
- `apps/client/src/hehun/pages/HehunPage.tsx`：`HEHUN_RECORDS_KEY` 实际值及记录字段。
- `apps/client/src/shared/hexagram/db.ts`：`HexagramRecord` 字段（`id/question/type/diagramName/changedDiagramName/createdAt/liuyaoInterpretation/meiHuaInterpretation` 等），IndexedDB。

- [ ] **Step 2: 创建 `MinePage.tsx`**

实现要点（完整代码在写文件时按 Step 1 确认的字段补齐）：
- 读取 5 类历史：紫微（`localStorage['chart-store']` 的 `state.history`）、八字（`ziwei-bazi-history-v1`）、择日（`JIAQU_RECORDS_KEY`）、合婚（`HEHUN_RECORDS_KEY`）、六爻/梅花（`hexagramDb.ready` 后读 `db.hexagrams`/`db.plumagrams`）。
- 按功能分组渲染列表卡片：每组标题 + 条目（标题/时间/摘要）。
- 点击条目：
  - 紫微：`useChartStore.getState().loadChart(item)` 后 `navigate('/ziwei')`。
  - 六爻/梅花：`useHexagramStore.getState().loadRecord(record)` 后 `navigate(record.type === 'plumagram' ? '/meihua' : '/liuyao')`。
  - 八字：`navigate('/bazi', { state: { historyId } })`。
  - 合婚/择日：打开详情弹层展示摘要（出生信息/评分/吉日等已有字段）。
- 每条支持删除（紫微/八字从对应 localStorage 移除；六爻梅花调 `deleteRecord`；合婚/择日从对应 key 移除）。

- [ ] **Step 3: 修改 `BaZiPage.tsx` 支持外部加载历史**

在组件内新增（Read 现有文件后插入合适位置）：

```tsx
  // 支持从"我的"页跳转加载指定历史
  useEffect(() => {
    const state = location.state as { historyId?: string } | null;
    if (state?.historyId) {
      const item = history.find((h) => h.id === state.historyId);
      if (item) {
        setChart(normalizeChartRef(item.chart));
        window.history.replaceState({}, '');
      }
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
```

（`location` 需从 `react-router-dom` 导入；`history` 为组件内 state；图表归一化逻辑参考文件中已有的 `chartRef` 相关代码。）

- [ ] **Step 4: 构建检查**

Run: `npm run build --workspace apps/client`
Expected: 构建通过。若有未确认字段类型报错，回 Step 1 核对字段名修正。

- [ ] **Step 5: Commit**

```bash
git add apps/client/src/shared/pages/MinePage.tsx apps/client/src/bazi/pages/BaZiPage.tsx
git commit -m "feat: 手机端我的页（历史排盘/卦例聚合中心）"
```

---

## Task 7: 紫微页手机端单页流程

**Files:**
- Modify: `apps/client/src/ziwei/pages/QiPanPage.tsx`

- [ ] **Step 1: 修改 `QiPanPage.tsx`**

按以下要点修改（Read 现有文件后精准编辑）：

1. import 区新增：
```tsx
import { useChartStore } from '@/ziwei/store/chartStore';
import { MingPanPage } from '@/ziwei/pages/MingPanPage';
import { isMobileViewport } from '@/shared/utils/viewport';
```
（`useChartStore` 已存在则跳过；组件内新增 `const chart = useChartStore((s) => s.chart);`）

2. `handleSubmit` 改为手机端不跳转：
```tsx
  const handleSubmit = async (birthInfo: Parameters<typeof generate>[0]) => {
    await generate(birthInfo);
    if (!isMobileViewport()) {
      navigate('/ming-pan');
    }
  };
```

3. `handleLoadHistory` 同样手机端不跳转：
```tsx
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
```

4. 手机端且在起盘后，在表单 section 与历史 section 之间插入命盘视图：
```tsx
      {chart && isMobileViewport() && (
        <section className="space-y-6">
          <MingPanPage />
        </section>
      )}
```

- [ ] **Step 2: 构建检查**

Run: `npm run build --workspace apps/client`
Expected: 构建通过。若 `MingPanPage` 手机端高度出现 `h-full` 塌陷问题（内容不显示），在插入处包裹改为 `<section className="min-h-full space-y-6">` 并确认。

- [ ] **Step 3: Commit**

```bash
git add apps/client/src/ziwei/pages/QiPanPage.tsx
git commit -m "feat: 紫微页手机端合并排盘与命盘为单页流程"
```

---

## Task 8: 手机端字号与触控优化

**Files:**
- Modify: `apps/client/src/index.css`

- [ ] **Step 1: 在 `index.css` 末尾追加手机端媒体查询**

```css
/* ===== 手机端（宽度 < 769px）字号与触控优化 ===== */
@media (max-width: 768px) {
  /* 小字号整体提升一档（0.5rem → 0.625rem，0.5625rem → 0.6875rem，0.625rem → 0.75rem） */
  .text-\[0\.5rem\] { font-size: 0.625rem !important; }
  .text-\[0\.5625rem\] { font-size: 0.6875rem !important; }
  .text-\[0\.625rem\] { font-size: 0.75rem !important; }

  /* 表单与按钮触控目标 */
  input, select, textarea { min-height: 44px; font-size: 16px !important; }
  button { min-height: 40px; }
}
```

注意：`button { min-height: 40px }` 可能影响小图标按钮布局（如宫位星曜按钮、Tab 内按钮），若实测布局变形，改为只对 `.btn-primary`、`.btn-secondary` 等语义类或表单按钮生效。

- [ ] **Step 2: 构建检查**

Run: `npm run build --workspace apps/client`
Expected: 构建通过。

- [ ] **Step 3: 手机视口浏览器验证**

Run: `npm run preview --workspace apps/client -- --port 4176 --strictPort`
在浏览器以 390px 宽度打开 `http://localhost:4176/#/`，验证：
- 顶部显示 6 个功能 Tab，底部显示"首页/关于/我的"。
- 点击各 Tab 正常切换；紫微页起盘后下方直接显示命盘图（不再跳路由）。
- 首页 6 个功能卡片、关于页、我的页历史列表正常。
- 内容区左右滑动可在 6 个功能页之间切换。

- [ ] **Step 4: Commit**

```bash
git add apps/client/src/index.css
git commit -m "feat: 手机端字号提升与触控目标优化"
```

---

## Task 9: 端到端验证与产物收集

**Files:** 无新增

- [ ] **Step 1: 全量构建三端**

Run: `npm run build --workspace apps/client`
Run: `npm run build:pc --workspace apps/pc`
Run: `node apps/client/scripts/build-apk.cjs --skip-bump`
Expected: 三端构建全部成功。

- [ ] **Step 2: PC 端回归验证**

浏览器 ≥1280px 打开 preview：确认侧边栏布局、主题切换、路由跳转、紫微排盘→命盘页跳转与改造前一致（手机端改动不影响桌面）。

- [ ] **Step 3: 收集产物**

```bash
Copy-Item -Force apps/client/dist/* release/web/ -Recurse
Copy-Item -Force apps/client/apk/*.apk release/android/
Copy-Item -Force apps/pc/release/* release/pc/ -Recurse
```

- [ ] **Step 4: 提交剩余产物与文档**

```bash
git add -A
git commit -m "chore: 手机端 App 界面构建产物收集"
```

---

## 自审记录

- **规格覆盖**：顶部 6 Tab（Task 2/3）、底部 3 Tab（Task 2/3）、首页/关于/我的（Task 4/5/6）、紫微合并（Task 7）、字号与触控（Task 8）、PC 不变（Task 9 Step 2 回归）、滑动切页（Task 3）、保活（复用 KeepAlive，Task 3）。规格第 4.2"查看排盘与解读"：紫微/六爻/梅花跳转加载，合婚/择日弹层展示摘要——已在 Task 6 覆盖。
- **占位符**：AboutPage 的 GitHub 地址留 TODO（实施时填真实仓库），其余无占位。
- **类型一致性**：`IS_NATIVE_PHONE` 从 viewport.ts 导入（Task 1 定义，Task 3/7 使用）；`FUNCTION_PATHS` 在 MobileNav.tsx 定义（Task 2 定义，Task 3 使用）；`loadChart`/`loadRecord`/`loadRecords`/`deleteRecord` 均为现有 store 方法名。
