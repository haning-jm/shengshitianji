import { request } from './client';

export interface PlatformInfo {
  version: string;
  downloadUrl: string;
  releaseNotes: string;
}

export interface AppVersionInfo {
  version: string;
  versionCode: number;
  downloadUrl: string;
  forceUpdate: boolean;
  releaseNotes: string;
  windows?: PlatformInfo | null;
  ios?: PlatformInfo | null;
}

export async function getAppVersion(): Promise<AppVersionInfo> {
  return request<AppVersionInfo>('/version');
}
