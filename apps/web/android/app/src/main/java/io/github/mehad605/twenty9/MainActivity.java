package io.github.mehad605.twenty9;

import android.content.Intent;
import android.content.SharedPreferences;
import android.net.Uri;
import android.os.Bundle;
import androidx.activity.OnBackPressedCallback;
import androidx.core.view.WindowCompat;
import androidx.core.view.WindowInsetsCompat;
import androidx.core.view.WindowInsetsControllerCompat;
import com.getcapacitor.BridgeActivity;
import java.io.File;
import org.json.JSONObject;

public class MainActivity extends BridgeActivity {
    @Override
    public void onCreate(Bundle savedInstanceState) {
        clearStaleWebViewCacheOnUpgrade();
        registerPlugin(LanTablePlugin.class);
        super.onCreate(savedInstanceState);
        enableImmersiveFullscreen();
        handleAuthIntent(getIntent());

        getOnBackPressedDispatcher().addCallback(this, new OnBackPressedCallback(true) {
            @Override
            public void handleOnBackPressed() {
                if (getBridge() != null && getBridge().getWebView() != null) {
                    getBridge().getWebView().evaluateJavascript(
                        "(function(){ return window.__twenty9HandleBack ? window.__twenty9HandleBack() : false; })()",
                        value -> {
                            if (!"true".equals(value)) {
                                finish();
                            }
                        }
                    );
                } else {
                    finish();
                }
            }
        });
    }

    @Override
    protected void onNewIntent(Intent intent) {
        super.onNewIntent(intent);
        setIntent(intent);
        handleAuthIntent(intent);
    }

    private void handleAuthIntent(Intent intent) {
        if (intent == null) return;
        Uri data = intent.getData();
        if (data == null || !"twenty9".equals(data.getScheme())) return;
        final String url = data.toString();
        if (getBridge() != null && getBridge().getWebView() != null) {
            getBridge().getWebView().post(() ->
                getBridge().getWebView().evaluateJavascript(
                    "(function(){ if (window.__twenty9HandleOAuthCallback) { window.__twenty9HandleOAuthCallback(" + JSONObject.quote(url) + "); } })()",
                    null
                )
            );
        }
    }

    @Override
    public void onWindowFocusChanged(boolean hasFocus) {
        super.onWindowFocusChanged(hasFocus);
        if (hasFocus) {
            enableImmersiveFullscreen();
        }
    }

    private void clearStaleWebViewCacheOnUpgrade() {
        try {
            SharedPreferences prefs = getSharedPreferences("twenty9_meta", MODE_PRIVATE);
            long lastVersion = prefs.getLong("last_version_code", -1L);
            long currentVersion = getPackageManager()
                .getPackageInfo(getPackageName(), 0)
                .getLongVersionCode();
            if (lastVersion != currentVersion) {
                File dataDir = getDataDir();
                deleteRecursive(new File(dataDir, "app_webview/Default/Service Worker"));
                deleteRecursive(new File(dataDir, "app_webview/Service Worker"));
                deleteRecursive(new File(dataDir, "app_webview/Default/Cache"));
                deleteRecursive(new File(dataDir, "cache/WebView"));
                prefs.edit().putLong("last_version_code", currentVersion).apply();
            }
        } catch (Exception ignored) {
            // Never block app startup
        }
    }

    private void deleteRecursive(File target) {
        if (target == null || !target.exists()) return;
        File[] children = target.listFiles();
        if (children != null) {
            for (File child : children) {
                deleteRecursive(child);
            }
        }
        target.delete();
    }

    private void enableImmersiveFullscreen() {
        WindowCompat.setDecorFitsSystemWindows(getWindow(), false);
        WindowInsetsControllerCompat controller =
            WindowCompat.getInsetsController(getWindow(), getWindow().getDecorView());
        if (controller != null) {
            controller.setSystemBarsBehavior(
                WindowInsetsControllerCompat.BEHAVIOR_SHOW_TRANSIENT_BARS_BY_SWIPE
            );
            controller.hide(WindowInsetsCompat.Type.systemBars());
        }
    }
}
