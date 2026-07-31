// 全局类型声明补丁
// P0-4 / 验证修复：MingPanHeader.tsx 和 ShareModal.tsx 使用 window.__TAURI_INTERNALS__
// 判定运行环境是否为 Tauri，但 Tauri SDK 未在 lib.dom 中声明该字段，导致 tsc 报错。

interface Window {
  /** Tauri 注入的内部运行时标记，用于在浏览器/单元测试中区分 Tauri 环境 */
  readonly __TAURI_INTERNALS__?: unknown;
}
