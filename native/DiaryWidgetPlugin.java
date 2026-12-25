package com.ediary.app;

import android.content.Context;
import android.content.SharedPreferences;

import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;

@CapacitorPlugin(name = "DiaryWidget")
public class DiaryWidgetPlugin extends Plugin {

    public static final String PREFS = "diary_widget";
    public static final String KEY_PAYLOAD = "payload";

    @PluginMethod
    public void update(PluginCall call) {
        String payload = call.getString("payload", "");
        if (payload == null || payload.isEmpty()) {
            call.reject("empty payload");
            return;
        }
        Context ctx = getContext();
        ctx.getSharedPreferences(PREFS, Context.MODE_PRIVATE)
                .edit().putString(KEY_PAYLOAD, payload).apply();
        try {
            DiaryWidgetProvider.refreshAll(ctx);
        } catch (Exception ignored) {
        }
        try {
            LessonStatus.refresh(ctx);
        } catch (Exception ignored) {
        }
        call.resolve();
    }

    @PluginMethod
    public void setLessonStatus(PluginCall call) {
        boolean enabled = Boolean.TRUE.equals(call.getBoolean("enabled", false));
        try {
            LessonStatus.setEnabled(getContext(), enabled);
        } catch (Exception e) {
            call.reject("lesson status error");
            return;
        }
        call.resolve();
    }
}
