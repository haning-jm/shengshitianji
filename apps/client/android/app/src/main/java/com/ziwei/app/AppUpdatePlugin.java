package com.ziwei.app;

import android.app.Activity;
import android.app.DownloadManager;
import android.content.BroadcastReceiver;
import android.content.Context;
import android.content.Intent;
import android.content.IntentFilter;
import android.database.Cursor;
import android.net.Uri;
import android.os.Build;
import android.os.Environment;
import android.os.Handler;
import android.os.Looper;
import android.provider.Settings;
import androidx.core.content.FileProvider;
import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;
import java.io.File;

@CapacitorPlugin(name = "AppUpdate")
public class AppUpdatePlugin extends Plugin {

    private long currentDownloadId = -1;
    private BroadcastReceiver downloadReceiver;
    private final Handler progressHandler = new Handler(Looper.getMainLooper());
    private Runnable progressRunnable;
    private static final long PROGRESS_INTERVAL_MS = 500;

    @PluginMethod
    public void installUpdate(PluginCall call) {
        String url = call.getString("url");
        if (url == null || url.isEmpty()) {
            call.reject("下载地址不能为空");
            return;
        }

        Activity activity = getActivity();
        if (activity == null) {
            call.reject("Activity 不可用");
            return;
        }

        // Android 8.0+ 需要“安装未知应用”权限；未开启时跳转到设置
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
            if (!activity.getPackageManager().canRequestPackageInstalls()) {
                Intent intent = new Intent(Settings.ACTION_MANAGE_UNKNOWN_APP_SOURCES)
                        .setData(Uri.parse("package:" + activity.getPackageName()));
                activity.startActivity(intent);
                call.reject("需要允许安装未知应用权限，请在设置中开启后返回重试");
                return;
            }
        }

        try {
            // 先注册广播，避免下载过快导致收不到完成通知
            registerDownloadReceiver(activity, call);

            File destDir = activity.getExternalFilesDir(Environment.DIRECTORY_DOWNLOADS);
            if (destDir == null) {
                destDir = activity.getCacheDir();
            }
            File destFile = new File(destDir, "ziwei-update.apk");
            if (destFile.exists()) {
                destFile.delete();
            }

            DownloadManager.Request request = new DownloadManager.Request(Uri.parse(url));
            request.setMimeType("application/vnd.android.package-archive");
            request.setTitle("盛世天机更新");
            request.setDescription("正在下载最新版本...");
            request.setNotificationVisibility(DownloadManager.Request.VISIBILITY_VISIBLE_NOTIFY_COMPLETED);
            request.setDestinationUri(Uri.fromFile(destFile));

            DownloadManager dm = (DownloadManager) activity.getSystemService(Context.DOWNLOAD_SERVICE);
            currentDownloadId = dm.enqueue(request);
            startProgressPolling(activity, currentDownloadId);
        } catch (Exception e) {
            safeUnregister(activity);
            stopProgressPolling();
            call.reject("下载失败: " + e.getMessage());
        }
    }

    private void startProgressPolling(Activity activity, long downloadId) {
        stopProgressPolling();
        final DownloadManager dm = (DownloadManager) activity.getSystemService(Context.DOWNLOAD_SERVICE);
        progressRunnable = new Runnable() {
            @Override
            public void run() {
                if (downloadId != currentDownloadId) {
                    return;
                }
                Cursor cursor = null;
                try {
                    cursor = dm.query(new DownloadManager.Query().setFilterById(downloadId));
                    if (cursor != null && cursor.moveToFirst()) {
                        int status = cursor.getInt(cursor.getColumnIndexOrThrow(DownloadManager.COLUMN_STATUS));
                        if (status == DownloadManager.STATUS_RUNNING || status == DownloadManager.STATUS_PENDING) {
                            long bytesDownloaded = cursor.getLong(cursor.getColumnIndexOrThrow(DownloadManager.COLUMN_BYTES_DOWNLOADED_SO_FAR));
                            long totalBytes = cursor.getLong(cursor.getColumnIndexOrThrow(DownloadManager.COLUMN_TOTAL_SIZE_BYTES));
                            int percent = totalBytes > 0 ? (int) (bytesDownloaded * 100 / totalBytes) : 0;
                            JSObject data = new JSObject();
                            data.put("bytesDownloaded", bytesDownloaded);
                            data.put("totalBytes", totalBytes);
                            data.put("percent", percent);
                            notifyListeners("downloadProgress", data);
                        }
                    }
                } catch (Exception ignored) {
                } finally {
                    if (cursor != null) {
                        cursor.close();
                    }
                }
                progressHandler.postDelayed(this, PROGRESS_INTERVAL_MS);
            }
        };
        progressHandler.post(progressRunnable);
    }

    private void stopProgressPolling() {
        if (progressRunnable != null) {
            progressHandler.removeCallbacks(progressRunnable);
            progressRunnable = null;
        }
    }

    private void registerDownloadReceiver(Activity activity, PluginCall call) {
        safeUnregister(activity);

        downloadReceiver = new BroadcastReceiver() {
            @Override
            public void onReceive(Context context, Intent intent) {
                long id = intent.getLongExtra(DownloadManager.EXTRA_DOWNLOAD_ID, -1);
                if (id != currentDownloadId) {
                    return;
                }
                stopProgressPolling();

                DownloadManager dm = (DownloadManager) activity.getSystemService(Context.DOWNLOAD_SERVICE);
                Cursor cursor = null;
                try {
                    cursor = dm.query(new DownloadManager.Query().setFilterById(id));
                    if (cursor == null || !cursor.moveToFirst()) {
                        call.reject("无法获取下载结果");
                        return;
                    }

                    int status = cursor.getInt(cursor.getColumnIndexOrThrow(DownloadManager.COLUMN_STATUS));
                    if (status == DownloadManager.STATUS_SUCCESSFUL) {
                        String localUri = cursor.getString(cursor.getColumnIndexOrThrow(DownloadManager.COLUMN_LOCAL_URI));
                        installApk(activity, localUri);
                        JSObject result = new JSObject();
                        result.put("success", true);
                        call.resolve(result);
                    } else if (status == DownloadManager.STATUS_FAILED) {
                        int reason = cursor.getInt(cursor.getColumnIndexOrThrow(DownloadManager.COLUMN_REASON));
                        call.reject("下载失败，错误码: " + reason);
                    }
                } catch (Exception e) {
                    call.reject("安装失败: " + e.getMessage());
                } finally {
                    if (cursor != null) {
                        cursor.close();
                    }
                    safeUnregister(activity);
                }
            }
        };

        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.TIRAMISU) {
            activity.registerReceiver(downloadReceiver, new IntentFilter(DownloadManager.ACTION_DOWNLOAD_COMPLETE), Context.RECEIVER_EXPORTED);
        } else {
            activity.registerReceiver(downloadReceiver, new IntentFilter(DownloadManager.ACTION_DOWNLOAD_COMPLETE));
        }
    }

    private void installApk(Activity activity, String localUri) throws Exception {
        if (localUri == null || localUri.isEmpty()) {
            throw new IllegalArgumentException("本地文件路径为空");
        }

        Uri apkUri;
        if (localUri.startsWith("file://")) {
            File apkFile = new File(Uri.parse(localUri).getPath());
            apkUri = FileProvider.getUriForFile(activity, activity.getPackageName() + ".fileprovider", apkFile);
        } else {
            apkUri = Uri.parse(localUri);
        }

        Intent installIntent = new Intent(Intent.ACTION_VIEW);
        installIntent.setDataAndType(apkUri, "application/vnd.android.package-archive");
        installIntent.setFlags(Intent.FLAG_ACTIVITY_NEW_TASK | Intent.FLAG_GRANT_READ_URI_PERMISSION);
        activity.startActivity(installIntent);
    }

    private void safeUnregister(Activity activity) {
        if (downloadReceiver != null) {
            try {
                activity.unregisterReceiver(downloadReceiver);
            } catch (Exception ignored) {
            }
            downloadReceiver = null;
        }
    }
}
