# 三端构建与部署指南

本仓库包含两个应用：

| 应用 | 目录 | 技术栈 | 产出 |
| --- | --- | --- | --- |
| Web 网页版 + Android | `apps/client` | React + Vite + Capacitor | 网页静态资源 / APK |
| Windows 桌面版 | `apps/pc` | React + Vite + Tauri 2 | 安装包（NSIS/MSI） |

## 环境要求

- Node.js ≥ 20（建议 22+）
- 包管理器：npm
- Android 打包：JDK 17+、Android Studio / Android SDK
- 桌面打包：Rust 工具链（stable）+ WebView2（Windows 自带）

安装全部依赖（仓库根目录）：

```bash
npm install
```

## 一、Web 网页版

### 1.1 开发调试

```bash
npm run dev:client
```

默认 `http://localhost:5173`。开发环境后端代理默认指向 `http://localhost:8000`，可通过环境变量覆盖：

```bash
$env:VITE_DEV_BACKEND = "http://你的后端:端口"
npm run dev:client
```

### 1.2 生产构建

```bash
npm run build:client
```

产物输出到 `apps/client/dist/`。构建时通过 `VITE_API_BASE_URL` 指定生产后端地址（`package.json` 的 `build` 脚本已内置示例地址，自建后端请替换）。

### 1.3 Nginx 部署

参考 [deploy/nginx-ziwei-web.conf](../apps/client/deploy/nginx-ziwei-web.conf)：

- `root` 指向构建产物目录（示例 `/opt/ziwei-web`）
- SPA 路由回退：`try_files $uri $uri/ /index.html;`
- API 反向代理：`/auth`、`/interpret`、`/quota`、`/version` 等前缀代理到后端（示例 `127.0.0.1:8001`）
- `/assets/` 目录开启一年长缓存（产物带内容哈希）

更新版本可参考 [deploy/deploy-web.sh](../apps/client/deploy/deploy-web.sh)。

## 二、Android（Capacitor）

### 2.1 环境准备

- JDK 17+（打包脚本默认 JDK 21）
- Android SDK（设置 `JAVA_HOME`、`ANDROID_HOME` 或 `ANDROID_SDK_ROOT` 环境变量）
- Android Studio（可选，用于签名与调试）

### 2.2 首次同步原生工程

```bash
npm run build:client          # 先构建 Web 资源
npx cap sync android          # 同步到 android/ 原生工程
```

> `apps/client/android/` 为生成的 Android 原生工程，已在仓库中。重新生成可执行 `npx cap add android`（会覆盖现有工程，慎用）。

### 2.3 开发调试

```bash
npm run open:android          # 用 Android Studio 打开原生工程
```

### 2.4 一键打包 APK

```bash
npm run build:android
```

流程：递增版本号（同步 package.json 与 build.gradle）→ 构建前端 → `cap sync` → Gradle `assembleRelease` → 复制 APK 到 `apps/client/apk/` → 清理构建中间产物。

常用参数（直接调用脚本）：

```bash
node scripts/build-apk.cjs --skip-bump    # 跳过版本号递增
node scripts/build-apk.cjs -o D:\release  # 指定输出目录
```

### 2.5 应用签名

开源仓库**不包含签名密钥**。正式发布需自行生成 keystore 并配置签名：

```bash
keytool -genkey -v -keystore release.keystore -alias ziwei -keyalg RSA -keysize 2048 -validity 36500
```

然后在 `android/app/build.gradle` 的 `signingConfigs` 中配置，或使用 Android Studio 的 Build → Generate Signed App Bundle / APK 向导。

> 应用包名 `com.ziwei.app`、应用名「盛世天机」可在 [capacitor.config.ts](../apps/client/capacitor.config.ts) 修改。

### 2.6 自动更新

Android 端集成原生更新插件（AppUpdatePlugin），启动时自动检查更新并弹窗下载安装。`sync:android` 脚本已自动注册插件（[register-app-update-plugin.cjs](../apps/client/scripts/register-app-update-plugin.cjs)）。

## 三、Windows 桌面版（Tauri）

### 3.1 开发调试

```bash
npm run dev:pc                # 等价于 tauri dev（自动启动 Vite + Rust 壳）
```

### 3.2 打包安装包

```bash
npm run build:pc              # 等价于 tauri build
```

产物输出到 `apps/pc/src-tauri/target/release/bundle/`（含 NSIS 安装器与便携版目录）。

打包相关配置在 [apps/pc/src-tauri/tauri.conf.json](../apps/pc/src-tauri/tauri.conf.json)（产品名「盛世天机」、标识 `com.ziwei.desktop` 等）。

### 3.3 常见问题

- 首次 `cargo` 编译较慢（需编译全部 Rust 依赖），属正常现象
- 若系统缺少 WebView2 运行时，安装包会提示，Windows 10/11 通常已内置
- 桌面版 AI 对话走 HTTP 直连后端（与 Web 同协议），无原生代理

## 四、环境变量汇总

| 变量 | 端 | 作用 |
| --- | --- | --- |
| `VITE_DEV_BACKEND` | client 开发 | 开发代理后端地址，默认 `http://localhost:8000` |
| `VITE_API_BASE_URL` | client 构建 | 生产后端 API 地址 |
| `JAVA_HOME` | Android | JDK 路径 |
| `ANDROID_HOME` / `ANDROID_SDK_ROOT` | Android | Android SDK 路径 |

## 五、自建后端提示

前端所有 AI 功能依赖后端 `/interpret` 接口，协议详见 [API 对接文档](./api-integration.md)。开源仓库不包含服务端实现，部署前需自行准备一个实现该协议的后端服务。
