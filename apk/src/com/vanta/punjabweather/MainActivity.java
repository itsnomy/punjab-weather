package com.vanta.punjabweather;

import android.annotation.SuppressLint;
import android.app.Activity;
import android.graphics.Color;
import android.net.Uri;
import android.os.Bundle;
import android.webkit.WebResourceRequest;
import android.webkit.WebResourceResponse;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;

import java.io.IOException;
import java.io.InputStream;

/**
 * Single-activity WebView shell.
 *
 * The forecast UI lives in assets/index.html and is served over a synthetic
 * https:// origin instead of file:// , so fetch() and localStorage behave
 * exactly as they do in a browser tab (CORS and storage both work).
 */
public class MainActivity extends Activity {

    private static final String HOST = "appassets.androidplatform.net";
    private static final String START = "https://" + HOST + "/index.html";
    private static final int BG = Color.rgb(6, 10, 18);

    private WebView web;

    @SuppressLint("SetJavaScriptEnabled")
    @Override
    protected void onCreate(Bundle saved) {
        super.onCreate(saved);
        getWindow().setStatusBarColor(BG);
        getWindow().setNavigationBarColor(BG);

        web = new WebView(this);
        web.setBackgroundColor(BG);

        WebSettings s = web.getSettings();
        s.setJavaScriptEnabled(true);
        s.setDomStorageEnabled(true);
        s.setDatabaseEnabled(true);
        s.setSupportZoom(false);
        s.setBuiltInZoomControls(false);
        s.setDisplayZoomControls(false);
        s.setAllowFileAccess(false);
        s.setAllowContentAccess(false);
        s.setMediaPlaybackRequiresUserGesture(true);
        s.setCacheMode(WebSettings.LOAD_DEFAULT);

        web.setWebViewClient(new WebViewClient() {
            @Override
            public WebResourceResponse shouldInterceptRequest(WebView view, WebResourceRequest req) {
                Uri u = req.getUrl();
                if (HOST.equals(u.getHost())) return serve(u.getPath());
                return null;
            }
        });

        setContentView(web);
        if (saved != null) {
            web.restoreState(saved);
        } else {
            web.loadUrl(START);
        }
    }

    private WebResourceResponse serve(String path) {
        String rel = (path == null || path.length() == 0 || path.equals("/")) ? "index.html" : path.substring(1);
        try {
            InputStream in = getAssets().open(rel);
            String mime = mimeOf(rel);
            boolean textual = mime.startsWith("text/") || mime.startsWith("application/json")
                    || mime.equals("application/javascript") || mime.equals("image/svg+xml");
            return new WebResourceResponse(mime, textual ? "utf-8" : null, in);
        } catch (IOException e) {
            return null;
        }
    }

    private static String mimeOf(String p) {
        String x = p.toLowerCase();
        if (x.endsWith(".html") || x.endsWith(".htm")) return "text/html";
        if (x.endsWith(".js") || x.endsWith(".mjs")) return "application/javascript";
        if (x.endsWith(".css")) return "text/css";
        if (x.endsWith(".json")) return "application/json";
        if (x.endsWith(".svg")) return "image/svg+xml";
        if (x.endsWith(".png")) return "image/png";
        if (x.endsWith(".webp")) return "image/webp";
        if (x.endsWith(".woff2")) return "font/woff2";
        return "application/octet-stream";
    }

    @Override
    public void onBackPressed() {
        if (web != null && web.canGoBack()) {
            web.goBack();
        } else {
            super.onBackPressed();
        }
    }

    @Override
    protected void onPause() {
        super.onPause();
        if (web != null) web.onPause();
    }

    @Override
    protected void onResume() {
        super.onResume();
        if (web != null) web.onResume();
    }

    @Override
    protected void onSaveInstanceState(Bundle out) {
        super.onSaveInstanceState(out);
        if (web != null) web.saveState(out);
    }
}
