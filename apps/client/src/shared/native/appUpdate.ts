import { registerPlugin, type PluginListenerHandle } from '@capacitor/core';

export interface DownloadProgress {
  bytesDownloaded: number;
  totalBytes: number;
  percent: number;
}

export interface AppUpdatePlugin {
  installUpdate(options: { url: string }): Promise<{ success: boolean; message?: string }>;
  addListener(
    eventName: 'downloadProgress',
    listenerFunc: (progress: DownloadProgress) => void
  ): Promise<PluginListenerHandle>;
  removeAllListeners(): Promise<void>;
}

export const AppUpdate = registerPlugin<AppUpdatePlugin>('AppUpdate');
