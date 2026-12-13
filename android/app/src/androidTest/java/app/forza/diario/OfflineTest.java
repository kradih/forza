package app.forza.diario;

import static org.junit.Assert.assertEquals;
import static org.junit.Assert.fail;

import android.Manifest;
import android.content.pm.PackageManager;
import android.os.SystemClock;
import androidx.test.core.app.ActivityScenario;
import androidx.test.ext.junit.runners.AndroidJUnit4;
import java.util.concurrent.CompletableFuture;
import java.util.concurrent.TimeUnit;
import org.junit.Test;
import org.junit.runner.RunWith;

@RunWith(AndroidJUnit4.class)
public class OfflineTest {
    @Test
    public void opensBundledJournalAndUsesAndroidBridge() throws Exception {
        try (ActivityScenario<MainActivity> app = ActivityScenario.launch(MainActivity.class)) {
            app.onActivity(activity -> assertEquals(PackageManager.PERMISSION_DENIED,
                activity.checkSelfPermission(Manifest.permission.INTERNET)));
            await(app, "!!document.querySelector('.pain-shortcut:enabled')");
            await(app, "Capacitor.getPlatform() === 'android' && !navigator.serviceWorker.controller");
            evaluate(app, """
                Promise.all([
                  Capacitor.Plugins.WorkoutFolder.status(),
                  fetch('foods-es.bin').then(response => response.arrayBuffer())
                ]).then(([folder, data]) => {
                  const header = new Uint8Array(data);
                  window.offlineReady = typeof folder.name === 'string' && header[0] === 31 && header[1] === 139;
                });
                document.querySelector('button.cloud').click();
                """);
            await(app, "window.offlineReady && !!document.querySelector('dialog[open]')");
            app.onActivity(activity -> activity.getOnBackPressedDispatcher().onBackPressed());
            await(app, "!document.querySelector('dialog[open]')");
        }
    }

    private static String evaluate(ActivityScenario<MainActivity> app, String script) throws Exception {
        CompletableFuture<String> result = new CompletableFuture<>();
        app.onActivity(activity -> activity.getBridge().getWebView().evaluateJavascript(script, result::complete));
        return result.get(5, TimeUnit.SECONDS);
    }

    private static void await(ActivityScenario<MainActivity> app, String condition) throws Exception {
        long deadline = SystemClock.elapsedRealtime() + 15000;
        do {
            if ("true".equals(evaluate(app, condition))) return;
            SystemClock.sleep(100);
        } while (SystemClock.elapsedRealtime() < deadline);
        fail("WebView did not satisfy " + condition);
    }
}
