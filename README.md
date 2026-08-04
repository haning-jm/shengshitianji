<div align="center">

# 盛世天机 · Shengshi Tianji

**Chinese Metaphysics Toolkit — 传统命理，一器贯通**

集紫微斗数、八字命理、六爻占卜、梅花易数、八字合婚、嫁娶择日于一体的传统文化命理工具。排盘全部本地计算，AI 智能解读。

[![License](https://img.shields.io/github/license/haning-jm/shengshitianji)](LICENSE)
[![Stars](https://img.shields.io/github/stars/haning-jm/shengshitianji)](https://github.com/haning-jm/shengshitianji/stargazers)
[![Forks](https://img.shields.io/github/forks/haning-jm/shengshitianji)](https://github.com/haning-jm/shengshitianji/forks)
[![Issues](https://img.shields.io/github/issues/haning-jm/shengshitianji)](https://github.com/haning-jm/shengshitianji/issues)
[![Last Commit](https://img.shields.io/github/last-commit/haning-jm/shengshitianji)](https://github.com/haning-jm/shengshitianji/commits/master)

[![TypeScript](https://img.shields.io/badge/TypeScript-6.0-3178C6?logo=typescript&logoColor=white)]()
[![React](https://img.shields.io/badge/React-19-61DAFB?logo=react&logoColor=white)]()
[![Vite](https://img.shields.io/badge/Vite-8-646CFF?logo=vite&logoColor=white)]()
[![Tauri](https://img.shields.io/badge/Tauri-2-24C8DB?logo=tauri&logoColor=white)]()
[![Capacitor](https://img.shields.io/badge/Capacitor-8-119EFF?logo=capacitor&logoColor=white)]()

**在线体验**：[shengshitianji.top](https://shengshitianji.top/) ｜ **PC / Android 下载**：[shengshitianji.top/#/download](https://shengshitianji.top/#/download)

</div>

## 功能一览

| 功能 | 说明 |
| --- | --- |
| 紫微斗数 | 十二宫排盘、飞星四化、格局识别、大限/流年多层运限、AI 解读 |
| 八字命理 | 四柱排盘、格局用神、神煞、大运流年、AI 解读 |
| 梅花易数 | 时间/数字/文字/物象起卦、体用生克、变卦互卦 |
| 六爻占卜 | 纳甲装卦、用神世应、六亲六兽、AI 解读 |
| 八字合婚 | 传统合婚三关判级（年命/夫妻宫/配偶星）、AI 润色解读 |
| 嫁娶择日 | 传统嫁娶择日规则、行嫁月份速查 |

## 界面预览

| 紫微斗数 | 子平八字 |
| --- | --- |
| <img src="docs/screenshots/ziwei.png" alt="紫微斗数" width="100%"/> | <img src="docs/screenshots/bazi.png" alt="子平八字" width="100%"/> |

| 梅花易数 | 六爻纳甲 |
| --- | --- |
| <img src="docs/screenshots/meihua.png" alt="梅花易数" width="100%"/> | <img src="docs/screenshots/liuyao.png" alt="六爻纳甲" width="100%"/> |

| 八字合婚 | 嫁娶择日 |
| --- | --- |
| <img src="docs/screenshots/hehun.png" alt="八字合婚" width="100%"/> | <img src="docs/screenshots/zeri.png" alt="嫁娶择日" width="100%"/> |

## 仓库结构

```
shengshitianji/
├── apps/
│   ├── client/   # Web 网页版 + Android 客户端（Capacitor 双端打包，一份代码）
│   └── pc/       # Windows 桌面版（Tauri）
└── package.json  # npm workspaces 根配置
```

## 技术栈

- 语言：TypeScript
- 前端：React 19 + Vite 8
- 排盘引擎：iztro（紫微斗数）、lunar-javascript（八字/农历）
- 桌面端：Tauri 2（Windows）
- 移动端：Capacitor 8（Android）
- 后端：私有服务（含 AI 提示词构建模块，不随本仓库开源）

## 环境要求

- Node.js ≥ 20
- Android 打包：Android Studio + JDK 17（仅 apps/client）
- 桌面打包：Rust 工具链 + Tauri CLI（仅 apps/pc）

## 快速开始

```bash
# 安装全部 workspace 依赖
npm install

# Web 网页版（开发）
npm run dev:client

# Android（需先构建 Web 产物再同步到原生工程）
npm run build:client
npm run build:android

# 桌面版（开发）
npm run dev:pc
```

## 文档

- [API 对接文档](docs/api-integration.md) - `/interpret` 协议、各功能 payload 结构、自建后端指南
- [构建与部署指南](docs/build-deploy.md) - Web / Android / Windows 桌面版三端打包与部署
- [用户使用说明](docs/user-guide.md) - 六大功能操作指南

## 架构说明

AI 解读统一走 `/interpret` 流式接口：

1. 客户端只发送 `feature`（hehun / bazi / ziwei / meihua / liuyao）+ 结构化 `payload`（排盘数据）+ `question`（用户问题）
2. 服务端私有模块根据 feature 构建完整提示词（人设、铁律、输出规范），再透传大模型
3. 流式结果返回客户端渲染

**AI 提示词为核心私有资产，不包含在本开源仓库中。** 服务端（含提示词构建模块）为独立私有仓库。

## 第三方开源声明

本项目使用的主要开源库及其许可证见 [THIRD_PARTY_NOTICES.md](THIRD_PARTY_NOTICES.md)。

## 如何贡献

欢迎提交 Issue 与 Pull Request。参与前请阅读 [CONTRIBUTING.md](CONTRIBUTING.md)（代码规范与提交流程）和 [CODE_OF_CONDUCT.md](CODE_OF_CONDUCT.md)（社区行为准则）。

## 赞助支持

如果这个项目对你有帮助，欢迎扫码赞助支持，感谢每一位支持者！ 如果这个项目对你有帮助，欢迎点一个 ⭐ Star 支持。

<img src="docs/qrcode.png" alt="赞助二维码" width="200" />

## 许可

详见 LICENSE 文件。
