/**
 * 跨平台文件保存：桌面端走 Tauri 原生保存对话框，Web / Android 走浏览器 Blob 下载
 */
import { isTauri } from './platform';

function downloadBlob(blob: Blob, fileName: string): void {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = fileName;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  // 延迟释放，避免部分浏览器在下载未开始时回收对象 URL
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

function base64ToBlob(base64Data: string, mime = 'image/png'): Blob {
  const cleaned = base64Data.replace(/^data:[^;]+;base64,/, '');
  const binary = atob(cleaned);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) {
    bytes[i] = binary.charCodeAt(i);
  }
  return new Blob([bytes], { type: mime });
}

/**
 * 保存文本文件（JSON 导出等）。
 * 桌面端弹出原生保存对话框；返回 false 表示用户取消。
 * Web / Android 直接触发浏览器下载，恒返回 true。
 */
export async function saveTextFile(fileName: string, content: string): Promise<boolean> {
  if (isTauri()) {
    try {
      const { tauriInvoke } = await import('./tauri');
      const saved = await tauriInvoke<string | null>('save_chart_file', {
        content,
        defaultName: fileName,
      });
      return saved != null;
    } catch (error) {
      console.error('原生保存失败，回退浏览器下载:', error);
    }
  }
  downloadBlob(new Blob([content], { type: 'application/json;charset=utf-8' }), fileName);
  return true;
}

/**
 * 保存图片（分享卡片等）。base64Data 不含 data: 前缀。
 */
export async function saveImageFile(fileName: string, base64Data: string): Promise<boolean> {
  if (isTauri()) {
    try {
      const { tauriInvoke } = await import('./tauri');
      const saved = await tauriInvoke<string | null>('save_image_file', {
        base64Data,
        defaultName: fileName,
      });
      return saved != null;
    } catch (error) {
      console.error('原生保存失败，回退浏览器下载:', error);
    }
  }
  downloadBlob(base64ToBlob(base64Data), fileName);
  return true;
}
