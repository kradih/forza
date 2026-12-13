package app.forza.diario;

import android.app.Activity;
import android.content.ContentResolver;
import android.content.Context;
import android.content.Intent;
import android.content.SharedPreferences;
import android.database.Cursor;
import android.net.Uri;
import android.provider.DocumentsContract;
import android.provider.DocumentsContract.Document;
import androidx.activity.result.ActivityResult;
import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.ActivityCallback;
import com.getcapacitor.annotation.CapacitorPlugin;
import java.io.IOException;
import java.io.InputStream;
import java.io.InputStreamReader;
import java.io.OutputStream;
import java.nio.charset.StandardCharsets;
import java.util.HashMap;
import java.util.Map;
import java.util.regex.Pattern;

@CapacitorPlugin(name = "WorkoutFolder")
public class WorkoutFolder extends Plugin {
    private static final Pattern SNAPSHOT = Pattern.compile(
        "forza-[a-f0-9]{8}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{12}\\.json"
    );
    private static final int ACCESS = Intent.FLAG_GRANT_READ_URI_PERMISSION | Intent.FLAG_GRANT_WRITE_URI_PERMISSION;
    private static final String JSON = "application/json";
    private SharedPreferences settings;
    private ContentResolver resolver;
    private boolean picking;

    @Override
    public void load() {
        settings = getContext().getSharedPreferences("workout-folder", Context.MODE_PRIVATE);
        resolver = getContext().getContentResolver();
    }

    @PluginMethod
    public void status(PluginCall call) {
        call.resolve(new JSObject().put("name", settings.getString("name", "")));
    }

    @PluginMethod
    public void choose(PluginCall call) {
        Intent picker = new Intent(Intent.ACTION_OPEN_DOCUMENT_TREE)
            .addFlags(ACCESS | Intent.FLAG_GRANT_PERSISTABLE_URI_PERMISSION | Intent.FLAG_GRANT_PREFIX_URI_PERMISSION);
        pick(call, picker);
    }

    @PluginMethod
    public void exportBackup(PluginCall call) {
        String name = "es".equals(call.getString("language")) ? "forza-copia.json" : "forza-backup.json";
        Intent picker = new Intent(Intent.ACTION_CREATE_DOCUMENT)
            .addCategory(Intent.CATEGORY_OPENABLE)
            .setType(JSON)
            .putExtra(Intent.EXTRA_TITLE, name);
        pick(call, picker);
    }

    private void pick(PluginCall call, Intent intent) {
        if (picking) {
            call.reject("Picker already open");
            return;
        }
        picking = true;
        try {
            startActivityForResult(call, intent, "picked");
        } catch (RuntimeException error) {
            picking = false;
            call.reject("Picker unavailable", error);
        }
    }

    @ActivityCallback
    private void picked(PluginCall call, ActivityResult result) {
        // Activity callbacks run on the UI thread. Serialize provider I/O with the other plugin calls.
        execute(() -> {
            picking = false;
            if (call == null) return;
            Intent data = result.getData();
            if (result.getResultCode() != Activity.RESULT_OK || data == null || data.getData() == null) {
                call.reject("Picker cancelled", "CANCELLED");
                return;
            }
            Uri uri = data.getData();
            try {
                if ("exportBackup".equals(call.getMethodName())) {
                    save(uri, call.getString("data"));
                    call.resolve();
                    return;
                }
                Uri folder = DocumentsContract.buildDocumentUriUsingTree(uri, DocumentsContract.getTreeDocumentId(uri));
                String name = displayName(folder);
                String old = settings.getString("tree", null);
                resolver.takePersistableUriPermission(uri, ACCESS);
                settings.edit().putString("tree", uri.toString()).putString("name", name).apply();
                if (old != null && !old.equals(uri.toString())) release(old);
                call.resolve(new JSObject().put("name", name));
            } catch (Exception error) {
                call.reject("Cannot access selection", error);
            }
        });
    }

    private void release(String uri) {
        try {
            resolver.releasePersistableUriPermission(Uri.parse(uri), ACCESS);
        } catch (SecurityException ignored) {
            // The provider may already have revoked its grant.
        }
    }

    @PluginMethod
    public void forget(PluginCall call) {
        String old = settings.getString("tree", null);
        if (old != null) release(old);
        settings.edit().clear().apply();
        call.resolve();
    }

    private Uri folder() throws IOException {
        String saved = settings.getString("tree", null);
        if (saved == null) throw new IOException("No linked folder");
        Uri tree = Uri.parse(saved);
        return DocumentsContract.buildDocumentUriUsingTree(tree, DocumentsContract.getTreeDocumentId(tree));
    }

    private String displayName(Uri uri) throws IOException {
        try (Cursor cursor = resolver.query(uri, new String[]{Document.COLUMN_DISPLAY_NAME}, null, null, null)) {
            if (cursor == null || !cursor.moveToFirst() || cursor.isNull(0)) throw new IOException("Missing name");
            return cursor.getString(0);
        }
    }

    private Map<String, Uri> snapshots(Uri folder) throws IOException {
        Uri children = DocumentsContract.buildChildDocumentsUriUsingTree(folder, DocumentsContract.getDocumentId(folder));
        String[] columns = {Document.COLUMN_DISPLAY_NAME, Document.COLUMN_DOCUMENT_ID, Document.COLUMN_MIME_TYPE};
        Map<String, Uri> files = new HashMap<>();
        try (Cursor cursor = resolver.query(children, columns, null, null, null)) {
            if (cursor == null || cursor.getExtras().getBoolean(DocumentsContract.EXTRA_LOADING)) {
                throw new IOException("Folder not ready");
            }
            while (cursor.moveToNext()) {
                String name = cursor.getString(0);
                if (name == null || !SNAPSHOT.matcher(name).matches() || Document.MIME_TYPE_DIR.equals(cursor.getString(2))) continue;
                Uri file = DocumentsContract.buildDocumentUriUsingTree(folder, cursor.getString(1));
                if (files.put(name, file) != null) throw new IOException("Duplicate snapshot");
            }
        }
        return files;
    }

    @PluginMethod
    public void read(PluginCall call) {
        JSObject files = new JSObject();
        try {
            char[] buffer = new char[8192];
            for (Map.Entry<String, Uri> entry : snapshots(folder()).entrySet()) {
                InputStream stream = resolver.openInputStream(entry.getValue());
                if (stream == null) throw new IOException("File unavailable");
                try (InputStreamReader reader = new InputStreamReader(stream, StandardCharsets.UTF_8)) {
                    StringBuilder data = new StringBuilder();
                    int count;
                    while ((count = reader.read(buffer)) != -1) data.append(buffer, 0, count);
                    files.put(entry.getKey(), data.toString());
                }
            }
            call.resolve(new JSObject().put("files", files));
        } catch (Exception error) {
            call.reject("Cannot read snapshots", error);
        }
    }

    @PluginMethod
    public void write(PluginCall call) {
        String name = call.getString("name");
        String data = call.getString("data");
        if (name == null || !SNAPSHOT.matcher(name).matches() || data == null) {
            call.reject("Invalid snapshot");
            return;
        }
        try {
            Uri root = folder();
            Uri target = snapshots(root).get(name);
            if (target == null) {
                target = DocumentsContract.createDocument(resolver, root, JSON, name);
                if (target == null || !name.equals(displayName(target))) throw new IOException("File name unavailable");
            }
            save(target, data);
            call.resolve();
        } catch (Exception error) {
            call.reject("Cannot save snapshot", error);
        }
    }

    private void save(Uri uri, String data) throws IOException {
        if (data == null) throw new IOException("Missing data");
        try (OutputStream stream = resolver.openOutputStream(uri, "wt")) {
            if (stream == null) throw new IOException("File unavailable");
            stream.write(data.getBytes(StandardCharsets.UTF_8));
        }
    }
}
