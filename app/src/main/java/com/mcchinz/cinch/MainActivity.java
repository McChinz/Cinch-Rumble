package com.mcchinz.cinch;

import android.annotation.SuppressLint;
import android.app.Activity;
import android.content.ActivityNotFoundException;
import android.content.Context;
import android.content.Intent;
import android.net.Uri;
import android.os.Bundle;
import android.os.VibrationEffect;
import android.os.Vibrator;
import android.view.InputDevice;
import android.view.KeyEvent;
import android.view.MotionEvent;
import android.view.View;
import android.view.WindowManager;
import android.webkit.JavascriptInterface;
import android.webkit.WebSettings;
import android.webkit.WebView;
import java.io.ByteArrayOutputStream;
import java.io.InputStream;
import java.io.OutputStream;
import java.nio.charset.StandardCharsets;
import java.util.Locale;
import org.json.JSONObject;

/** Full-screen host for the game in assets/. Forwards controller input to js/input.js. */
public class MainActivity extends Activity {
    private static final int SAVE = 1, OPEN = 2, LIMIT = 24 << 20;
    private WebView web;
    private String pending; // text waiting for the player to pick where it is saved
    private final float[] axes = new float[6];
    private boolean axesQueued, l2, r2;

    @SuppressLint("SetJavaScriptEnabled")
    @Override
    protected void onCreate(Bundle state) {
        super.onCreate(state);
        getWindow().addFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON);
        web = new WebView(this);
        web.setBackgroundColor(0xFF0D0F14);
        web.setFocusable(true);
        web.setFocusableInTouchMode(true);
        web.setVerticalScrollBarEnabled(false);
        web.setHorizontalScrollBarEnabled(false);
        WebSettings s = web.getSettings();
        s.setJavaScriptEnabled(true);
        s.setDomStorageEnabled(true);
        s.setMediaPlaybackRequiresUserGesture(false);
        s.setTextZoom(100);
        web.addJavascriptInterface(new Bridge(), "Native");
        setContentView(web);
        web.loadUrl("file:///android_asset/index.html");
        web.requestFocus();
        hideBars();
    }

    @SuppressWarnings("deprecation")
    private void hideBars() {
        getWindow().getDecorView().setSystemUiVisibility(
                View.SYSTEM_UI_FLAG_IMMERSIVE_STICKY | View.SYSTEM_UI_FLAG_FULLSCREEN
                        | View.SYSTEM_UI_FLAG_HIDE_NAVIGATION | View.SYSTEM_UI_FLAG_LAYOUT_STABLE
                        | View.SYSTEM_UI_FLAG_LAYOUT_FULLSCREEN | View.SYSTEM_UI_FLAG_LAYOUT_HIDE_NAVIGATION);
    }

    @Override
    public void onWindowFocusChanged(boolean focus) {
        super.onWindowFocusChanged(focus);
        if (focus) hideBars();
    }

    private void key(int code, boolean down) {
        web.evaluateJavascript("window.NI&&NI(" + code + "," + (down ? 1 : 0) + ")", null);
    }

    private static boolean gameKey(int c) {
        return KeyEvent.isGamepadButton(c) || c == KeyEvent.KEYCODE_BACK
                || (c >= KeyEvent.KEYCODE_DPAD_UP && c <= KeyEvent.KEYCODE_DPAD_CENTER);
    }

    @Override
    public boolean dispatchKeyEvent(KeyEvent e) {
        if (!gameKey(e.getKeyCode())) return super.dispatchKeyEvent(e);
        if (e.getRepeatCount() == 0 && e.getAction() != KeyEvent.ACTION_MULTIPLE)
            key(e.getKeyCode(), e.getAction() == KeyEvent.ACTION_DOWN);
        return true;
    }

    @Override
    public boolean dispatchGenericMotionEvent(MotionEvent e) {
        if ((e.getSource() & InputDevice.SOURCE_JOYSTICK) != InputDevice.SOURCE_JOYSTICK
                || e.getAction() != MotionEvent.ACTION_MOVE) return super.dispatchGenericMotionEvent(e);
        axes[0] = e.getAxisValue(MotionEvent.AXIS_X);
        axes[1] = e.getAxisValue(MotionEvent.AXIS_Y);
        axes[2] = e.getAxisValue(MotionEvent.AXIS_Z);
        axes[3] = e.getAxisValue(MotionEvent.AXIS_RZ);
        axes[4] = e.getAxisValue(MotionEvent.AXIS_HAT_X);
        axes[5] = e.getAxisValue(MotionEvent.AXIS_HAT_Y);
        boolean l = Math.max(e.getAxisValue(MotionEvent.AXIS_LTRIGGER), e.getAxisValue(MotionEvent.AXIS_BRAKE)) > .5f;
        boolean r = Math.max(e.getAxisValue(MotionEvent.AXIS_RTRIGGER), e.getAxisValue(MotionEvent.AXIS_GAS)) > .5f;
        if (l != l2) key(KeyEvent.KEYCODE_BUTTON_L2, l2 = l);
        if (r != r2) key(KeyEvent.KEYCODE_BUTTON_R2, r2 = r);
        if (!axesQueued) { // at most one script call per frame, always with the newest values
            axesQueued = true;
            web.postOnAnimation(() -> {
                axesQueued = false;
                web.evaluateJavascript(String.format(Locale.US, "window.NA&&NA(%.3f,%.3f,%.3f,%.3f,%.1f,%.1f)",
                        axes[0], axes[1], axes[2], axes[3], axes[4], axes[5]), null);
            });
        }
        return true;
    }

    /** Tells the page how a file request ended: 1 done, 0 cancelled, -1 failed. */
    private void fileDone(int ok, String text) {
        web.evaluateJavascript("window.NF&&NF(" + ok + "," + (text == null ? "null" : JSONObject.quote(text)) + ")", null);
    }

    @SuppressWarnings("deprecation")
    private void pick(Intent i, int code) {
        try {
            startActivityForResult(i, code);
        } catch (ActivityNotFoundException e) {
            pending = null;
            fileDone(-1, null);
        }
    }

    @SuppressWarnings("deprecation")
    @Override
    protected void onActivityResult(int code, int result, Intent data) {
        super.onActivityResult(code, result, data);
        if (code != SAVE && code != OPEN) return;
        final Uri uri = result == RESULT_OK && data != null ? data.getData() : null;
        final String text = pending;
        pending = null;
        if (uri == null) { fileDone(0, null); return; }
        new Thread(() -> { // files can live on a slow or remote drive
            int ok = 1;
            String got = null;
            try {
                if (code == SAVE) {
                    if (text == null) throw new java.io.IOException("nothing to save");
                    try (OutputStream o = getContentResolver().openOutputStream(uri, "wt")) {
                        o.write(text.getBytes(StandardCharsets.UTF_8));
                    }
                } else {
                    try (InputStream in = getContentResolver().openInputStream(uri)) {
                        ByteArrayOutputStream b = new ByteArrayOutputStream();
                        byte[] buf = new byte[16384];
                        for (int n; (n = in.read(buf)) > 0; ) {
                            b.write(buf, 0, n);
                            if (b.size() > LIMIT) throw new java.io.IOException("too large");
                        }
                        got = new String(b.toByteArray(), StandardCharsets.UTF_8);
                    }
                }
            } catch (Exception e) {
                ok = -1;
                got = null;
            }
            final int k = ok;
            final String t = got;
            runOnUiThread(() -> { if (!isDestroyed()) fileDone(k, t); });
        }).start();
    }

    @Override protected void onPause() { super.onPause(); web.onPause(); }
    @Override protected void onResume() { super.onResume(); web.onResume(); hideBars(); }
    @Override protected void onDestroy() { web.destroy(); super.onDestroy(); }

    private class Bridge {
        /** Lets the player choose where a backup file goes. */
        @JavascriptInterface
        public void save(String name, String text) {
            runOnUiThread(() -> {
                pending = text;
                pick(new Intent(Intent.ACTION_CREATE_DOCUMENT).addCategory(Intent.CATEGORY_OPENABLE)
                        .setType("application/json").putExtra(Intent.EXTRA_TITLE, name), SAVE);
            });
        }

        /** Lets the player choose a backup file to read. */
        @JavascriptInterface
        public void open() {
            runOnUiThread(() -> pick(new Intent(Intent.ACTION_OPEN_DOCUMENT)
                    .addCategory(Intent.CATEGORY_OPENABLE).setType("*/*"), OPEN));
        }

        @JavascriptInterface
        public void buzz(int ms) {
            Vibrator v = (Vibrator) getSystemService(Context.VIBRATOR_SERVICE);
            if (v != null && v.hasVibrator())
                v.vibrate(VibrationEffect.createOneShot(Math.max(1, Math.min(ms, 400)), VibrationEffect.DEFAULT_AMPLITUDE));
        }
    }
}
