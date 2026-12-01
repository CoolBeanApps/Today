package com.beyondkino.today;

import android.annotation.SuppressLint;
import android.app.Activity;
import android.content.Intent;
import android.graphics.Color;
import android.net.Uri;
import android.os.Bundle;
import android.provider.CalendarContract;
import android.webkit.ConsoleMessage;
import android.webkit.JavascriptInterface;
import android.webkit.WebChromeClient;
import android.webkit.WebResourceRequest;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import android.webkit.ValueCallback;
import android.widget.Toast;

import java.io.IOException;
import java.io.OutputStream;
import java.nio.charset.StandardCharsets;
import java.util.Locale;

/**
 * The Android app deliberately uses the same offline-capable client as the web version.
 * It is still a standalone APK: the interface is bundled in assets and only contacts the
 * user's chosen server when it has changes to sync.
 */
public final class MainActivity extends Activity {
    private static final int CATEGORY_ICON_FILE_REQUEST = 711;
    private static final int CSV_EXPORT_REQUEST = 712;
    private static final int CSV_IMPORT_FILE_REQUEST = 713;
    private WebView webView;
    private ValueCallback<Uri[]> filePathCallback;
    private String pendingCsvContent;

    @SuppressLint("SetJavaScriptEnabled")
    @Override
    protected void onCreate(Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);

        getWindow().setStatusBarColor(Color.rgb(16, 17, 26));
        getWindow().setNavigationBarColor(Color.rgb(16, 17, 26));

        webView = new WebView(this);
        webView.setBackgroundColor(Color.rgb(16, 17, 26));

        WebSettings settings = webView.getSettings();
        settings.setJavaScriptEnabled(true);
        settings.setDomStorageEnabled(true);
        settings.setDatabaseEnabled(true);
        settings.setAllowFileAccess(true);
        // The category editor can use a user-selected image as its icon.
        settings.setAllowContentAccess(true);
        settings.setMixedContentMode(WebSettings.MIXED_CONTENT_COMPATIBILITY_MODE);
        settings.setMediaPlaybackRequiresUserGesture(true);
        settings.setSupportZoom(false);
        settings.setBuiltInZoomControls(false);
        settings.setDisplayZoomControls(false);

        webView.setWebViewClient(new WebViewClient() {
            @Override
            public boolean shouldOverrideUrlLoading(WebView view, WebResourceRequest request) {
                Uri uri = request.getUrl();
                // Keep the JavaScript bridge on the bundled interface only. API calls use fetch
                // and do not navigate; an intentional web link is handed to the phone browser.
                if ("file".equals(uri.getScheme())) return false;
                if ("http".equals(uri.getScheme()) || "https".equals(uri.getScheme())) {
                    try {
                        startActivity(new Intent(Intent.ACTION_VIEW, uri));
                    } catch (Exception ignored) {
                        // Leave the bundled screen in place if no browser can handle the link.
                    }
                }
                return true;
            }
        });
        webView.setWebChromeClient(new WebChromeClient() {
            @Override
            public boolean onConsoleMessage(ConsoleMessage message) {
                return super.onConsoleMessage(message);
            }

            @Override
            public boolean onShowFileChooser(WebView view, ValueCallback<Uri[]> callback, FileChooserParams params) {
                if (filePathCallback != null) {
                    filePathCallback.onReceiveValue(null);
                }
                filePathCallback = callback;
                try {
                    final boolean csvImport = wantsCsvImport(params);
                    final Intent chooserIntent = csvImport ? createCsvImportIntent() : params.createIntent();
                    startActivityForResult(chooserIntent, csvImport ? CSV_IMPORT_FILE_REQUEST : CATEGORY_ICON_FILE_REQUEST);
                } catch (Exception error) {
                    filePathCallback = null;
                    callback.onReceiveValue(null);
                }
                return true;
            }
        });
        webView.addJavascriptInterface(new TodayBridge(), "TodayAndroid");

        setContentView(webView);
        webView.loadUrl("file:///android_asset/index.html");
    }

    @Override
    public void onBackPressed() {
        webView.evaluateJavascript(
            "(window.TodayApp && window.TodayApp.handleBack && window.TodayApp.handleBack()) ? 'handled' : 'unhandled'",
            value -> {
                if (!"\"handled\"".equals(value)) {
                    MainActivity.super.onBackPressed();
                }
            }
        );
    }

    @Override
    protected void onActivityResult(int requestCode, int resultCode, Intent data) {
        super.onActivityResult(requestCode, resultCode, data);
        if (requestCode == CSV_EXPORT_REQUEST) {
            final String csv = pendingCsvContent;
            pendingCsvContent = null;
            if (resultCode == RESULT_OK && data != null && data.getData() != null && csv != null) {
                try (OutputStream stream = getContentResolver().openOutputStream(data.getData())) {
                    if (stream == null) throw new IOException("Could not open that location.");
                    stream.write(csv.getBytes(StandardCharsets.UTF_8));
                    Toast.makeText(this, "CSV saved.", Toast.LENGTH_SHORT).show();
                } catch (IOException error) {
                    Toast.makeText(this, "Could not save that CSV.", Toast.LENGTH_SHORT).show();
                }
            }
            return;
        }
        if ((requestCode != CATEGORY_ICON_FILE_REQUEST && requestCode != CSV_IMPORT_FILE_REQUEST) || filePathCallback == null) {
            return;
        }
        ValueCallback<Uri[]> callback = filePathCallback;
        filePathCallback = null;
        callback.onReceiveValue(WebChromeClient.FileChooserParams.parseResult(resultCode, data));
    }

    private boolean wantsCsvImport(WebChromeClient.FileChooserParams params) {
        for (String type : params.getAcceptTypes()) {
            if (type != null && type.toLowerCase(Locale.US).contains("csv")) return true;
        }
        return false;
    }

    private Intent createCsvImportIntent() {
        // Some Android file managers report CSVs as generic files instead of text/csv.
        // Open all selectable documents here, then the web app validates that the chosen
        // file is actually a CSV before importing it.
        return new Intent(Intent.ACTION_OPEN_DOCUMENT)
            .addCategory(Intent.CATEGORY_OPENABLE)
            .setType("*/*")
            .addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION | Intent.FLAG_GRANT_PERSISTABLE_URI_PERMISSION);
    }

    @Override
    protected void onDestroy() {
        if (filePathCallback != null) {
            filePathCallback.onReceiveValue(null);
            filePathCallback = null;
        }
        if (webView != null) {
            webView.destroy();
        }
        pendingCsvContent = null;
        super.onDestroy();
    }

    /**
     * Small, explicit handoffs from the bundled app. Calendar inserts always open a new
     * event draft for the owner to approve, and CSV exports use Android's save-location UI.
     */
    private final class TodayBridge {
        @JavascriptInterface
        public void openCalendarEvent(String title, String description, long startMillis, long endMillis) {
            runOnUiThread(() -> {
                Intent calendarIntent = new Intent(Intent.ACTION_INSERT)
                    .setData(CalendarContract.Events.CONTENT_URI)
                    .putExtra(CalendarContract.Events.TITLE, title == null ? "Task" : title)
                    .putExtra(CalendarContract.Events.DESCRIPTION, description == null ? "" : description)
                    .putExtra(CalendarContract.EXTRA_EVENT_BEGIN_TIME, startMillis)
                    .putExtra(CalendarContract.EXTRA_EVENT_END_TIME, endMillis)
                    .putExtra(CalendarContract.EXTRA_EVENT_ALL_DAY, false);
                try {
                    startActivity(Intent.createChooser(calendarIntent, "Add task to calendar"));
                } catch (Exception error) {
                    Toast.makeText(MainActivity.this, "No calendar app is available.", Toast.LENGTH_SHORT).show();
                }
            });
        }

        @JavascriptInterface
        public void saveCsv(String requestedName, String csv) {
            final String fileName = sanitizeFileName(requestedName);
            final String content = csv == null ? "" : csv;
            runOnUiThread(() -> {
                pendingCsvContent = content;
                Intent saveIntent = new Intent(Intent.ACTION_CREATE_DOCUMENT)
                    .addCategory(Intent.CATEGORY_OPENABLE)
                    .setType("text/csv")
                    .putExtra(Intent.EXTRA_TITLE, fileName);
                try {
                    startActivityForResult(saveIntent, CSV_EXPORT_REQUEST);
                } catch (Exception error) {
                    pendingCsvContent = null;
                    Toast.makeText(MainActivity.this, "Could not open a save location.", Toast.LENGTH_SHORT).show();
                }
            });
        }

        @JavascriptInterface
        public void openExternalUrl(String rawUrl) {
            final Uri uri = rawUrl == null ? null : Uri.parse(rawUrl);
            if (uri == null || !"https".equalsIgnoreCase(uri.getScheme())) {
                return;
            }
            runOnUiThread(() -> {
                try {
                    startActivity(new Intent(Intent.ACTION_VIEW, uri));
                } catch (Exception error) {
                    Toast.makeText(MainActivity.this, "Could not open that update link.", Toast.LENGTH_SHORT).show();
                }
            });
        }

        private String sanitizeFileName(String rawName) {
            String name = rawName == null ? "" : rawName.trim();
            if (name.isEmpty()) name = "Today-backup.csv";
            name = name.replaceAll("[\\\\/:*?\"<>|\\r\\n]", "_");
            return name.toLowerCase().endsWith(".csv") ? name : name + ".csv";
        }
    }
}
