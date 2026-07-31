# Third-Party Notices（第三方开源声明）

「盛世天机」基于以下开源库构建。本项目遵循 MIT 协议开源，同时尊重并遵守各依赖库的原始开源许可要求。

## 前端框架与运行时

| 库 | 用途 | 许可证 |
| --- | --- | --- |
| [React](https://react.dev/) | UI 框架 | MIT |
| [React DOM](https://react.dev/) | DOM 渲染 | MIT |
| [react-router-dom](https://reactrouter.com/) | 路由 | MIT |
| [zustand](https://github.com/pmndrs/zustand) | 状态管理 | MIT |
| [framer-motion](https://www.framer.com/motion/) | 动画 | MIT |
| [clsx](https://github.com/lukeed/clsx) | 类名拼接 | MIT |

## 命理排盘引擎

| 库 | 用途 | 许可证 |
| --- | --- | --- |
| [iztro](https://github.com/SoloZhou/iztro) | 紫微斗数排盘 | MIT |
| [lunar-javascript](https://github.com/6tail/lunar-javascript) | 农历 / 八字 / 干支历 | MIT |
| [astronomy-engine](https://github.com/cosinekitty/astronomy) | 天文计算（真太阳时等） | MIT |

## 移动端与桌面端框架

| 库 | 用途 | 许可证 |
| --- | --- | --- |
| [Capacitor](https://capacitorjs.com/)（core / android / app / device / cli） | Android 原生容器 | MIT |
| [Tauri](https://tauri.app/)（api / cli / plugin-shell） | Windows 桌面容器 | Apache-2.0 OR MIT |

## 构建与工程化

| 库 | 用途 | 许可证 |
| --- | --- | --- |
| [Vite](https://vitejs.dev/) | 构建工具 | MIT |
| [TypeScript](https://www.typescriptlang.org/) | 类型系统 | Apache-2.0 |
| [tailwindcss](https://tailwindcss.com/) | 样式 | MIT |
| [postcss](https://postcss.org/) | CSS 处理 | MIT |
| [autoprefixer](https://github.com/postcss/autoprefixer) | 浏览器前缀 | MIT |
| [cross-env](https://github.com/kentcdodds/cross-env) | 跨平台环境变量 | MIT |
| [rimraf](https://github.com/isaacs/rimraf) | 目录清理 | BlueOak-1.0.0 |
| [oxlint](https://oxc.rs/) | 代码检查 | MIT |
| [@vitejs/plugin-react](https://github.com/vitejs/vite-plugin-react) | React 插件 | MIT |
| [rollup-plugin-obfuscator](https://github.com/knokko/rollup-plugin-obfuscator) | 代码混淆（构建期） | MPL-2.0 |

## 工具与其它

| 库 | 用途 | 许可证 |
| --- | --- | --- |
| [cnchar](https://github.com/theajack/cnchar) / cnchar-order | 中文笔画（文字起卦） | MIT |
| [nanoid](https://github.com/ai/nanoid) | 短 ID 生成 | MIT |
| [html2canvas](https://html2canvas.hertzen.com/) | 截图导出 | MIT |
| @types/react / @types/react-dom / @types/node | TypeScript 类型定义 | MIT |

## 许可证全文

- MIT License: <https://opensource.org/licenses/MIT>
- Apache License 2.0: <https://www.apache.org/licenses/LICENSE-2.0>
- Blue Oak Model License 1.0.0: <https://blueoakcouncil.org/license/1.0.0>
- Mozilla Public License 2.0: <https://www.mozilla.org/en-US/MPL/2.0/>

> 说明：各依赖的版权归其各自作者所有。本项目未修改上述依赖的源码；`rollup-plugin-obfuscator` 仅作为构建期工具使用，不随产物分发其源码。
