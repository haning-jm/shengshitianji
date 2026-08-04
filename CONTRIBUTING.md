# 贡献指南

感谢你愿意为「盛世天机」贡献代码。请先阅读本指南，确保你的改动与项目约定一致，避免来回返工。

## 环境准备

- Node.js ≥ 20（npm 内置）
- 桌面端（apps/pc）开发还需 Rust 工具链 + Tauri CLI
- Android 打包（apps/client）还需 Android Studio + JDK 17

## 本地开发

```bash
# 安装全部 workspace 依赖（根目录）
npm install

# Web 网页版
npm run dev:client

# 桌面版
npm run dev:pc

# 类型检查（提交前必须通过）
npx tsc --noEmit

# Lint（oxlint）
npm run lint --workspace apps/client
```

## 仓库结构

```
ziwei-open/
├── apps/
│   ├── client/   # Web 网页版 + Android 客户端（Capacitor 双端打包，一份代码）
│   └── pc/       # Windows 桌面版（Tauri）
└── package.json  # npm workspaces 根配置
```

## 代码约定

### TypeScript

- 使用严格模式，**禁止使用 `any`**；对不确定的库返回值定义明确的接口/类型
- 业务类型按模块收敛在 `src/<module>/core/types.ts` 或 `src/shared/types/`
- 通用常量集中管理，禁止散落硬编码：
  - 路由字符串 → `src/shared/constants/routes.ts`（ROUTES）
  - API 路径 → `src/shared/api/endpoints.ts`（ENDPOINTS，不含 baseUrl）
  - 图标 → `src/shared/components/icons.tsx`
  - 主题类型/标签 → `src/shared/types/theme.ts`

### React 组件

- 使用函数组件 + Hooks；**页面组件只负责渲染**，表单/计算/存档等业务逻辑提取到 `src/<module>/hooks/use*.ts`
- 派生数据用 `useMemo`，事件回调用 `useCallback`，依赖数组必须完整（引用外部状态即纳入）
- 组件 props 接口定义在组件文件内并补中文 JSDoc
- 类名条件拼接使用 `clsx`（已内置依赖），不手写 `.join(' ')`

### 布局

- **不使用响应式断点**：PC 端（Tauri）与网页端浏览器固定桌面布局，Android 原生端固定移动布局（通过 `IS_NATIVE_PHONE` / `FORCE_MOBILE` 判断）
- 样式使用 Tailwind + `--zw-*` CSS 变量；主题切换通过 `data-theme` 属性实现，颜色必须走 CSS 变量而非硬编码色值
- 排版注意根字号为 22px（`1rem = 22px`），rem 换算按 22 计算

### 渲染数字内容

- 所有命理数据（排盘结果、神煞、四化等）必须由本地确定性算法计算，**禁止 AI 自行推算**；AI 仅负责解读已提交的数据
- 客户端只向 `/interpret` 提交 `feature` + 结构化 `payload` + `question`；提示词构建在服务端私有模块，不属本仓库

## 提交规范

采用 Conventional Commits 中文描述：

```
feat: 新增某某功能
fix: 修复某某问题
refactor: 重构某模块
style: 格式调整（不影响逻辑）
perf: 性能优化
docs: 文档更新
chore: 构建/依赖等杂项
```

## 提交流程

1. 从 `main` 拉出功能分支：`git checkout -b feat/xxx`
2. 完成改动后运行 `npx tsc --noEmit` 与 lint，确保零错误
3. 提交并推送到远端，创建 Pull Request，描述改动目的与验证方式
4. 保持 PR 聚焦单一主题；大改动请先拆分为多个小 PR
