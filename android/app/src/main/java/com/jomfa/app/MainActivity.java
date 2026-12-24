package com.jomfa.app;

import android.annotation.SuppressLint;
import android.app.Activity;
import android.content.Intent;
import android.content.ActivityNotFoundException;
import android.content.pm.ApplicationInfo;
import android.graphics.Color;
import android.net.Uri;
import android.os.Bundle;
import android.os.Build;
import android.graphics.Insets;
import android.view.WindowInsets;
import android.widget.FrameLayout;
import android.view.View;
import android.view.WindowManager;
import android.webkit.JavascriptInterface;
import android.webkit.WebResourceRequest;
import android.webkit.WebResourceResponse;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebChromeClient;
import android.webkit.ValueCallback;
import android.webkit.WebViewClient;
import java.io.ByteArrayInputStream;
import java.io.IOException;
import org.json.JSONObject;
import java.util.UUID;
import java.util.concurrent.CompletableFuture;
import java.util.concurrent.ConcurrentHashMap;
import java.util.concurrent.TimeUnit;

/** Offline assets served under a secure origin so Web Crypto is available. */
public class MainActivity extends Activity {
    private WebView webView;
    private FrameLayout safeArea;
    private LocalRoomServer lan;
    private ValueCallback<Uri[]> photoCallback;
    private static final int PICK_PROFILE_PHOTO = 41;
    private final ConcurrentHashMap<String, CompletableFuture<String>> requests = new ConcurrentHashMap<>();
    private String dispatchLan(String path, String body) throws Exception {
        String id = UUID.randomUUID().toString();
        CompletableFuture<String> result = new CompletableFuture<>(); requests.put(id,result);
        runOnUiThread(() -> webView.evaluateJavascript("window.onLanRequest && window.onLanRequest(" + JSONObject.quote(id) + "," + JSONObject.quote(path) + "," + JSONObject.quote(body) + ")",null));
        try { return result.get(7,TimeUnit.SECONDS); } finally { requests.remove(id); }
    }
    private static final String HOST = "appassets.androidplatform.net";
    private static final String LIVE = "anwar-mama-tea-stall.vercel.app";

    @SuppressLint("SetJavaScriptEnabled")
    @Override public void onCreate(Bundle state) {
        super.onCreate(state);
        // Private roles stay out of screenshots and the recent-apps preview; test builds can be captured.
        boolean testBuild = (getApplicationInfo().flags & ApplicationInfo.FLAG_DEBUGGABLE) != 0;
        if (testBuild) WebView.setWebContentsDebuggingEnabled(true);
        else getWindow().addFlags(WindowManager.LayoutParams.FLAG_SECURE);
        webView = new WebView(this);
        webView.setBackgroundColor(getColor(R.color.page));
        webView.setImportantForAutofill(View.IMPORTANT_FOR_AUTOFILL_NO_EXCLUDE_DESCENDANTS);
        WebSettings settings = webView.getSettings();
        settings.setJavaScriptEnabled(true);
        // The pages have their own day and night; never recolor illustrations in system dark mode.
        if (Build.VERSION.SDK_INT >= 33) settings.setAlgorithmicDarkeningAllowed(false);
        else if (Build.VERSION.SDK_INT >= 29) settings.setForceDark(WebSettings.FORCE_DARK_OFF);
        settings.setDomStorageEnabled(true);
        settings.setAllowFileAccess(false);
        settings.setAllowContentAccess(true);
        settings.setMixedContentMode(WebSettings.MIXED_CONTENT_NEVER_ALLOW);
        webView.setWebChromeClient(new WebChromeClient() {
            @Override public boolean onShowFileChooser(WebView view, ValueCallback<Uri[]> callback, FileChooserParams params) {
                if (photoCallback != null) photoCallback.onReceiveValue(null);
                photoCallback = callback;
                Intent intent = new Intent(Intent.ACTION_GET_CONTENT);
                intent.addCategory(Intent.CATEGORY_OPENABLE);
                intent.setType("image/*");
                try { startActivityForResult(intent, PICK_PROFILE_PHOTO); }
                catch (ActivityNotFoundException e) { photoCallback.onReceiveValue(null); photoCallback=null; }
                return true;
            }
        });
        webView.addJavascriptInterface(new PrivacyBridge(), "Android");
        webView.setWebViewClient(new WebViewClient() {
            @Override public boolean shouldOverrideUrlLoading(WebView view, WebResourceRequest request) {
                if (HOST.equals(request.getUrl().getHost())) return false;
                Uri url = request.getUrl();
                if ("http".equals(url.getScheme()) || "https".equals(url.getScheme())) {
                    try { startActivity(new Intent(Intent.ACTION_VIEW, url)); } catch (ActivityNotFoundException ignored) { }
                }
                return true;
            }
            @Override public WebResourceResponse shouldInterceptRequest(WebView view, WebResourceRequest request) {
                Uri uri = request.getUrl();
                String file = uri.getPath();
                // Online rooms talk to the live site; nothing else leaves the phone.
                if (LIVE.equals(uri.getHost()) && file != null && file.startsWith("/api/")) return null;
                if (!HOST.equals(uri.getHost()) || file == null || file.contains("..")) return empty();
                file = file.equals("/") ? "index.html" : file.substring(1);
                String mime = file.endsWith(".html") ? "text/html" : file.endsWith(".css") ? "text/css" :
                        (file.endsWith(".js") || file.endsWith(".mjs")) ? "text/javascript" :
                        file.endsWith(".webp") ? "image/webp" : file.endsWith(".png") ? "image/png" : file.endsWith(".svg") ? "image/svg+xml" : file.endsWith(".woff2") ? "font/woff2" : "application/json";
                try { return new WebResourceResponse(mime, "UTF-8", getAssets().open(file)); }
                catch (IOException e) { return empty(); }
            }
        });
        // Resize the actual WebView viewport, rather than padding WebView content.
        // This also protects fixed HTML headers/dialogs on Android 15 edge-to-edge.
        safeArea = new FrameLayout(this);
        safeArea.setBackgroundColor(getColor(R.color.page));
        safeArea.addView(webView, new FrameLayout.LayoutParams(
                FrameLayout.LayoutParams.MATCH_PARENT, FrameLayout.LayoutParams.MATCH_PARENT));
        if (Build.VERSION.SDK_INT >= 30) getWindow().setDecorFitsSystemWindows(false);
        safeArea.setOnApplyWindowInsetsListener((v, insets) -> {
            int left, top, right, bottom;
            if (Build.VERSION.SDK_INT >= 30) {
                Insets safe = insets.getInsets(WindowInsets.Type.systemBars()
                        | WindowInsets.Type.displayCutout() | WindowInsets.Type.ime());
                left=safe.left; top=safe.top; right=safe.right; bottom=safe.bottom;
            } else {
                left=insets.getSystemWindowInsetLeft(); top=insets.getSystemWindowInsetTop();
                right=insets.getSystemWindowInsetRight(); bottom=insets.getSystemWindowInsetBottom();
            }
            FrameLayout.LayoutParams layout=(FrameLayout.LayoutParams) webView.getLayoutParams();
            if (layout.leftMargin!=left || layout.topMargin!=top
                    || layout.rightMargin!=right || layout.bottomMargin!=bottom) {
                layout.setMargins(left,top,right,bottom);
                webView.setLayoutParams(layout);
            }
            // The native container owns safe areas; don't apply them again in CSS.
            return Build.VERSION.SDK_INT >= 30 ? WindowInsets.CONSUMED : insets.consumeSystemWindowInsets();
        });
        setContentView(safeArea);
        safeArea.requestApplyInsets();
        if (state == null || webView.restoreState(state) == null) webView.loadUrl("https://" + HOST + "/index.html");
    }
    // The phone switching between light and dark restarts the screen: come back to the same page.
    @Override protected void onSaveInstanceState(Bundle state) {
        super.onSaveInstanceState(state);
        webView.saveState(state);
    }
    private WebResourceResponse empty() {
        return new WebResourceResponse("text/plain", "UTF-8", 404, "Not Found", null, new ByteArrayInputStream(new byte[0]));
    }
    public class PrivacyBridge {
        @JavascriptInterface public synchronized String startLan() {
            try { if (lan == null) lan = new LocalRoomServer(getAssets(), MainActivity.this::dispatchLan); return LocalRoomServer.network(); }
            catch (IOException e) { return "{\"addresses\":[],\"error\":\"PORT\"}"; }
        }
        @JavascriptInterface public synchronized void stopLan() {
            if (lan != null) { lan.close(); lan=null; }
        }
        @JavascriptInterface public void lanReply(String id,String json) {
            CompletableFuture<String> result=requests.get(id); if(result!=null) result.complete(json);
        }
        @JavascriptInterface public void setPalette(String hex, boolean light) {
            if (hex == null || !hex.matches("#[0-9a-fA-F]{6}")) return;
            runOnUiThread(() -> {
                int color = Color.parseColor(hex);
                webView.setBackgroundColor(color);
                safeArea.setBackgroundColor(color);
                getWindow().setStatusBarColor(color);
                getWindow().setNavigationBarColor(color);
                int appearance = View.SYSTEM_UI_FLAG_LIGHT_STATUS_BAR;
                if (Build.VERSION.SDK_INT >= 27) appearance |= View.SYSTEM_UI_FLAG_LIGHT_NAVIGATION_BAR;
                View decor = getWindow().getDecorView();
                decor.setSystemUiVisibility((decor.getSystemUiVisibility() & ~appearance) | (light ? appearance : 0));
            });
        }

        // Secure is intentionally always on: also protects the recent-app preview.
        @JavascriptInterface public void setSecure(boolean secure) { }
        @JavascriptInterface public void setPlaying(boolean playing) {
            runOnUiThread(() -> {
                if (playing) getWindow().addFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON);
                else getWindow().clearFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON);
            });
        }
    }
    @Override protected void onActivityResult(int requestCode, int resultCode, Intent data) {
        super.onActivityResult(requestCode, resultCode, data);
        if (requestCode == PICK_PROFILE_PHOTO && photoCallback != null) {
            photoCallback.onReceiveValue(WebChromeClient.FileChooserParams.parseResult(resultCode, data));
            photoCallback = null;
        }
    }
    @Override protected void onPause() {
        webView.evaluateJavascript("window.onNativePause && window.onNativePause()", null);
        super.onPause();
    }
    @Override public void onBackPressed() {
        // Pages with their own steps handle Back. Elsewhere: close a dialog, then go to the home page, then leave.
        webView.evaluateJavascript("(()=>{if(window.onNativeBack){window.onNativeBack();return 0}"
                + "const o=document.querySelector('#overlay,#home-overlay,#room-overlay');"
                + "if(o&&o.children.length){const c=o.querySelector('#close-menu,#profile-close,.icon-btn');"
                + "if(c)c.click();else document.dispatchEvent(new KeyboardEvent('keydown',{key:'Escape',bubbles:true}));return 0}"
                + "const m=document.querySelector('#profile-menu:not([hidden])');if(m){document.body.click();return 0}"
                + "if(document.querySelector('#lantern'))return 1;location.href='index.html';return 0})()",
                r -> { if ("1".equals(r)) moveTaskToBack(true); });
    }
    @Override protected void onDestroy() {
        if (photoCallback != null) { photoCallback.onReceiveValue(null); photoCallback=null; }
        if (lan != null) lan.close();
        requests.values().forEach(f -> f.cancel(true));
        webView.removeJavascriptInterface("Android"); webView.destroy(); super.onDestroy();
    }
}
