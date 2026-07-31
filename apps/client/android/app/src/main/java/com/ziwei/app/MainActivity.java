package com.ziwei.app;

import android.os.Bundle;
import android.webkit.WebSettings;
import android.webkit.WebView;
import com.getcapacitor.BridgeActivity;

public class MainActivity extends BridgeActivity {
    @Override
    protected void onCreate(Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);
        WebView webView = getBridge().getWebView();
        if (webView != null) {
            WebSettings settings = webView.getSettings();
            // 关闭宽视口/总览模式：确保 CSS 像素宽度 = 设备宽度，
            // 避免部分设备 WebView 以 980px 桌面宽度渲染，导致手机显示 PC 布局
            settings.setUseWideViewPort(false);
            settings.setLoadWithOverviewMode(false);
            settings.setSupportZoom(false);
            settings.setBuiltInZoomControls(false);
        }
        WebView.setWebContentsDebuggingEnabled(true);
    }
}
