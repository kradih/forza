package app.forza.diario;

import android.os.Bundle;
import android.webkit.WebView;
import androidx.activity.EdgeToEdge;
import androidx.activity.OnBackPressedCallback;
import com.getcapacitor.BridgeActivity;

public class MainActivity extends BridgeActivity {

    @Override
    protected void onCreate(Bundle savedInstanceState) {
        registerPlugin(WorkoutFolder.class);
        super.onCreate(savedInstanceState);
        EdgeToEdge.enable(this);
        if (bridge == null) return;

        WebView webView = bridge.getWebView();
        getOnBackPressedDispatcher().addCallback(this, new OnBackPressedCallback(true) {
            @Override
            public void handleOnBackPressed() {
                // Use the same cancel handler as Escape, including nested confirmation dialogs.
                webView.evaluateJavascript("""
                    (() => {
                      const dialog = document.querySelector('dialog[open]');
                      if (!dialog) return false;
                      dialog.dispatchEvent(new Event('cancel', { cancelable: true }));
                      return true;
                    })()
                    """, handled -> {
                    if ("true".equals(handled)) return;
                    if (webView.canGoBack()) webView.goBack();
                    else moveTaskToBack(true);
                });
            }
        });
    }
}
