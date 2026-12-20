package ca.adamhoward.crosshair;

import android.app.DownloadManager;
import android.content.Context;
import android.database.Cursor;
import android.net.Uri;
import android.util.Base64;
import android.view.WindowManager;

import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;

import java.io.File;
import java.io.IOException;
import java.io.RandomAccessFile;

/**
 * Stores the offline map pack (one PMTiles file) in the app's own storage,
 * downloads it with Android's DownloadManager (survives the screen turning off,
 * shows a notification, resumes after drops), and lets the map read byte ranges
 * from it without any network.
 */
@CapacitorPlugin(name = "MapPack")
public class MapPackPlugin extends Plugin {
    private static final String PREFS = "mappack";
    private RandomAccessFile raf;
    private String rafName;

    private File dir() {
        File d = getContext().getExternalFilesDir("maps");
        if (d == null) d = new File(getContext().getFilesDir(), "maps");
        if (!d.exists()) d.mkdirs();
        return d;
    }

    private File file(PluginCall call) {
        String name = call.getString("name", "bcab.pmtiles");
        return new File(dir(), new File(name).getName());
    }

    private long downloadId() {
        return getContext().getSharedPreferences(PREFS, Context.MODE_PRIVATE).getLong("id", -1);
    }

    @PluginMethod
    public void info(PluginCall call) {
        File f = file(call);
        JSObject r = new JSObject();
        r.put("exists", f.exists() && f.length() > 0);
        r.put("size", f.exists() ? f.length() : 0);
        r.put("path", f.getAbsolutePath());
        r.put("free", dir().getUsableSpace());
        r.put("downloadId", downloadId());
        call.resolve(r);
    }

    @PluginMethod
    public void download(PluginCall call) {
        String url = call.getString("url");
        if (url == null) { call.reject("url required"); return; }
        File f = file(call);
        File tmp = new File(dir(), f.getName() + ".download");
        if (tmp.exists()) tmp.delete();
        DownloadManager dm = (DownloadManager) getContext().getSystemService(Context.DOWNLOAD_SERVICE);
        long old = downloadId();
        if (old >= 0) dm.remove(old);
        DownloadManager.Request req = new DownloadManager.Request(Uri.parse(url))
            .setTitle("CrossHair map pack")
            .setDescription("BC + Alberta offline map")
            .setNotificationVisibility(DownloadManager.Request.VISIBILITY_VISIBLE_NOTIFY_COMPLETED)
            .setDestinationUri(Uri.fromFile(tmp));
        if (Boolean.TRUE.equals(call.getBoolean("wifiOnly", true))) {
            req.setAllowedNetworkTypes(DownloadManager.Request.NETWORK_WIFI);
            req.setAllowedOverMetered(false);
        }
        long id = dm.enqueue(req);
        getContext().getSharedPreferences(PREFS, Context.MODE_PRIVATE).edit().putLong("id", id).apply();
        JSObject r = new JSObject();
        r.put("downloadId", id);
        call.resolve(r);
    }

    /** Poll the running download. When it has finished, the file is moved into place. */
    @PluginMethod
    public void status(PluginCall call) {
        JSObject r = new JSObject();
        long id = downloadId();
        if (id < 0) { r.put("state", "none"); call.resolve(r); return; }
        DownloadManager dm = (DownloadManager) getContext().getSystemService(Context.DOWNLOAD_SERVICE);
        try (Cursor c = dm.query(new DownloadManager.Query().setFilterById(id))) {
            if (c == null || !c.moveToFirst()) { r.put("state", "none"); clearId(); call.resolve(r); return; }
            int st = c.getInt(c.getColumnIndexOrThrow(DownloadManager.COLUMN_STATUS));
            long got = c.getLong(c.getColumnIndexOrThrow(DownloadManager.COLUMN_BYTES_DOWNLOADED_SO_FAR));
            long total = c.getLong(c.getColumnIndexOrThrow(DownloadManager.COLUMN_TOTAL_SIZE_BYTES));
            int reason = c.getInt(c.getColumnIndexOrThrow(DownloadManager.COLUMN_REASON));
            r.put("received", got);
            r.put("total", total);
            r.put("reason", reason);
            switch (st) {
                case DownloadManager.STATUS_SUCCESSFUL: {
                    File f = file(call);
                    File tmp = new File(dir(), f.getName() + ".download");
                    closeRaf();
                    if (tmp.exists()) {
                        if (f.exists()) f.delete();
                        if (!tmp.renameTo(f)) { r.put("state", "failed"); r.put("message", "Could not move the map file into place"); break; }
                    }
                    clearId();
                    r.put("state", "done");
                    break;
                }
                case DownloadManager.STATUS_FAILED:
                    clearId();
                    r.put("state", "failed");
                    break;
                case DownloadManager.STATUS_PAUSED:
                    r.put("state", "paused");
                    break;
                default:
                    r.put("state", "running");
            }
        }
        call.resolve(r);
    }

    @PluginMethod
    public void cancel(PluginCall call) {
        long id = downloadId();
        if (id >= 0) {
            DownloadManager dm = (DownloadManager) getContext().getSystemService(Context.DOWNLOAD_SERVICE);
            dm.remove(id);
        }
        clearId();
        call.resolve();
    }

    @PluginMethod
    public void remove(PluginCall call) {
        closeRaf();
        File f = file(call);
        boolean ok = !f.exists() || f.delete();
        JSObject r = new JSObject();
        r.put("removed", ok);
        call.resolve(r);
    }

    /** Read a byte range of the map file, returned as base64. */
    @PluginMethod
    public void read(PluginCall call) {
        Object o = call.getData().opt("offset"), l = call.getData().opt("length");
        long offset = o instanceof Number ? ((Number) o).longValue() : 0L;
        int length = l instanceof Number ? ((Number) l).intValue() : 0;
        File f = file(call);
        try {
            synchronized (this) {
                if (raf == null || !f.getAbsolutePath().equals(rafName)) {
                    closeRaf();
                    raf = new RandomAccessFile(f, "r");
                    rafName = f.getAbsolutePath();
                }
                long size = raf.length();
                if (offset >= size) length = 0;
                else if (offset + length > size) length = (int) (size - offset);
                byte[] buf = new byte[length];
                raf.seek(offset);
                raf.readFully(buf);
                JSObject r = new JSObject();
                r.put("data", Base64.encodeToString(buf, Base64.NO_WRAP));
                call.resolve(r);
            }
        } catch (IOException e) {
            closeRaf();
            call.reject("Map file read failed: " + e.getMessage());
        }
    }

    /** Keep the screen on while the map is following GPS (optional). */
    @PluginMethod
    public void keepAwake(PluginCall call) {
        boolean on = Boolean.TRUE.equals(call.getBoolean("on", false));
        getActivity().runOnUiThread(() -> {
            if (on) getActivity().getWindow().addFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON);
            else getActivity().getWindow().clearFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON);
        });
        call.resolve();
    }

    private void clearId() {
        getContext().getSharedPreferences(PREFS, Context.MODE_PRIVATE).edit().remove("id").apply();
    }

    private synchronized void closeRaf() {
        if (raf != null) {
            try { raf.close(); } catch (IOException ignored) { }
            raf = null;
            rafName = null;
        }
    }
}
