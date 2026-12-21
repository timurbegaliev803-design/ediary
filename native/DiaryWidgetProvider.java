package com.ediary.app;

import android.app.PendingIntent;
import android.appwidget.AppWidgetManager;
import android.appwidget.AppWidgetProvider;
import android.content.ComponentName;
import android.content.Context;
import android.content.Intent;
import android.content.SharedPreferences;
import android.content.res.Configuration;
import android.view.View;
import android.widget.RemoteViews;

import org.json.JSONArray;
import org.json.JSONObject;

import java.text.SimpleDateFormat;
import java.util.ArrayList;
import java.util.Calendar;
import java.util.List;
import java.util.Locale;

public class DiaryWidgetProvider extends AppWidgetProvider {

    static final SimpleDateFormat DAY_FMT = new SimpleDateFormat("yyyy-MM-dd", Locale.ROOT);

    static class Slot {
        int num;
        String subject;
        String room;
        String start;
        String end;
    }

    static class DayPick {
        boolean hasData = false;
        String clsName = "";
        String dateLabel = "";
        String tag = "";
        String label = "СЛЕДУЮЩИЙ УРОК";
        List<Slot> all = new ArrayList<Slot>();
        Slot focus = null;
        Slot after = null;
    }

    static class Palette {
        int bg;
        int slot;
        int text;
        int muted;
        int accent;

        Palette(int bg, int slot, int text, int muted, int accent) {
            this.bg = bg;
            this.slot = slot;
            this.text = text;
            this.muted = muted;
            this.accent = accent;
        }
    }

    static final Palette LIGHT = new Palette(
            R.drawable.widget_bg_light, R.drawable.widget_slot_light,
            0xFF0F1729, 0xFF64708A, 0xFF2B59D9);
    static final Palette DARK = new Palette(
            R.drawable.widget_bg_dark, R.drawable.widget_slot_dark,
            0xFFE8EEF8, 0xFF8B99B0, 0xFF6F96FF);

    @Override
    public void onUpdate(Context context, AppWidgetManager manager, int[] ids) {
        for (int id : ids) {
            try {
                updateWidget(context, manager, id, false);
            } catch (Exception ignored) {
            }
        }
    }

    static void refreshAll(Context context) {
        AppWidgetManager manager = AppWidgetManager.getInstance(context);
        int[] shortIds = manager.getAppWidgetIds(new ComponentName(context, DiaryWidgetProvider.class));
        for (int id : shortIds) {
            try {
                updateWidget(context, manager, id, false);
            } catch (Exception ignored) {
            }
        }
        int[] tallIds = manager.getAppWidgetIds(new ComponentName(context, DiaryWidgetTallProvider.class));
        for (int id : tallIds) {
            try {
                updateWidget(context, manager, id, true);
            } catch (Exception ignored) {
            }
        }
        int[] focusIds = manager.getAppWidgetIds(new ComponentName(context, DiaryWidgetFocusProvider.class));
        for (int id : focusIds) {
            try {
                updateFocus(context, manager, id);
            } catch (Exception ignored) {
            }
        }
        int[] stripIds = manager.getAppWidgetIds(new ComponentName(context, DiaryWidgetStripProvider.class));
        for (int id : stripIds) {
            try {
                updateStrip(context, manager, id);
            } catch (Exception ignored) {
            }
        }
    }

    static void updateWidget(Context context, AppWidgetManager manager, int widgetId, boolean tall) {
        RemoteViews rv = new RemoteViews(context.getPackageName(), tall ? R.layout.widget_tall : R.layout.widget_short);
        rv.setOnClickPendingIntent(R.id.widget_root, launchIntent(context));

        SharedPreferences sp = context.getSharedPreferences(DiaryWidgetPlugin.PREFS, Context.MODE_PRIVATE);
        String payload = sp.getString(DiaryWidgetPlugin.KEY_PAYLOAD, "");
        boolean dark = false;
        DayPick pick = new DayPick();

        if (payload != null && !payload.isEmpty()) {
            try {
                JSONObject root = new JSONObject(payload);
                String theme = root.optString("theme", "light");
                if ("system".equals(theme)) {
                    theme = isSystemDark(context) ? "dark" : "light";
                }
                dark = "dark".equals(theme);
                pick = pickDay(root.optJSONObject("days"), root.optString("cls", ""));
            } catch (Exception ignored) {
            }
        }

        Palette p = dark ? DARK : LIGHT;
        rv.setInt(R.id.widget_root, "setBackgroundResource", p.bg);
        if (tall) {
            renderTall(rv, pick, p);
        } else {
            renderShort(rv, pick, p);
        }
        manager.updateAppWidget(widgetId, rv);
    }

    static JSONObject loadRoot(Context context) {
        SharedPreferences sp = context.getSharedPreferences(DiaryWidgetPlugin.PREFS, Context.MODE_PRIVATE);
        String payload = sp.getString(DiaryWidgetPlugin.KEY_PAYLOAD, "");
        if (payload != null && !payload.isEmpty()) {
            try {
                return new JSONObject(payload);
            } catch (Exception ignored) {
            }
        }
        return null;
    }

    static Palette paletteFor(Context context, JSONObject root) {
        boolean dark = false;
        if (root != null) {
            String theme = root.optString("theme", "light");
            if ("system".equals(theme)) {
                theme = isSystemDark(context) ? "dark" : "light";
            }
            dark = "dark".equals(theme);
        }
        return dark ? DARK : LIGHT;
    }

    static void updateFocus(Context context, AppWidgetManager manager, int widgetId) {
        RemoteViews rv = new RemoteViews(context.getPackageName(), R.layout.widget_focus);
        rv.setOnClickPendingIntent(R.id.widget_root, launchIntent(context));
        JSONObject root = loadRoot(context);
        Palette p = paletteFor(context, root);
        DayPick pick = new DayPick();
        if (root != null) {
            try {
                pick = pickDay(root.optJSONObject("days"), root.optString("cls", ""));
            } catch (Exception ignored) {
            }
        }
        rv.setInt(R.id.widget_root, "setBackgroundResource", p.bg);
        renderFocus(rv, pick, p);
        manager.updateAppWidget(widgetId, rv);
    }

    static void renderFocus(RemoteViews rv, DayPick pick, Palette p) {
        if (!pick.hasData) {
            setText(rv, R.id.wf_label, "ДНЕВНИК", p.accent, View.VISIBLE);
            setText(rv, R.id.wf_tag, "", p.muted, View.GONE);
            setText(rv, R.id.wf_time, "—", p.accent, View.VISIBLE);
            setText(rv, R.id.wf_title, "Уроков нет", p.text, View.VISIBLE);
            setText(rv, R.id.wf_sub, "Откройте Дневник, чтобы загрузить расписание", p.muted, View.VISIBLE);
            return;
        }
        setText(rv, R.id.wf_label, pick.focus == null ? "ДЕНЬ" : pick.label, p.accent, View.VISIBLE);
        setText(rv, R.id.wf_tag, pick.tag, p.muted, pick.tag.isEmpty() ? View.GONE : View.VISIBLE);
        if (pick.focus == null) {
            setText(rv, R.id.wf_time, "—", p.accent, View.VISIBLE);
            setText(rv, R.id.wf_title, "Уроки закончились", p.text, View.VISIBLE);
            setText(rv, R.id.wf_sub, pick.dateLabel + " · уроков: " + pick.all.size(), p.muted, View.VISIBLE);
            return;
        }
        Slot f = pick.focus;
        String title = f.subject == null || f.subject.isEmpty() ? "Урок" : f.subject;
        String when = f.start == null ? "" : f.start;
        if (f.end != null && !f.end.isEmpty()) {
            when = when + "–" + f.end;
        }
        if (when.isEmpty()) {
            when = "—";
        }
        StringBuilder sub = new StringBuilder();
        if (f.num > 0) {
            sub.append(f.num).append(" урок");
        }
        if (f.room != null && !f.room.isEmpty()) {
            if (sub.length() > 0) sub.append(" · ");
            sub.append("каб. ").append(f.room);
        }
        if (pick.clsName != null && !pick.clsName.isEmpty()) {
            if (sub.length() > 0) sub.append(" · ");
            sub.append(pick.clsName);
        }
        setText(rv, R.id.wf_time, when, p.accent, View.VISIBLE);
        setText(rv, R.id.wf_title, title, p.text, View.VISIBLE);
        setText(rv, R.id.wf_sub, sub.toString(), p.muted, View.VISIBLE);
    }

    static void updateStrip(Context context, AppWidgetManager manager, int widgetId) {
        RemoteViews rv = new RemoteViews(context.getPackageName(), R.layout.widget_strip);
        rv.setOnClickPendingIntent(R.id.widget_root, launchIntent(context));
        JSONObject root = loadRoot(context);
        Palette p = paletteFor(context, root);
        DayPick pick = new DayPick();
        if (root != null) {
            try {
                pick = pickDay(root.optJSONObject("days"), root.optString("cls", ""));
            } catch (Exception ignored) {
            }
        }
        rv.setInt(R.id.widget_root, "setBackgroundResource", p.bg);
        renderStrip(rv, pick, p);
        manager.updateAppWidget(widgetId, rv);
    }

    static void renderStrip(RemoteViews rv, DayPick pick, Palette p) {
        String head = pick.hasData ? pick.dateLabel : "Расписание не загружено";
        if (pick.hasData && pick.clsName != null && !pick.clsName.isEmpty()) {
            head = head + " · " + pick.clsName;
        }
        setText(rv, R.id.ws_head, head, p.text, View.VISIBLE);
        int[] slots = { R.id.ws_1, R.id.ws_2, R.id.ws_3, R.id.ws_4 };
        int[] subs = { R.id.ws_1_subj, R.id.ws_2_subj, R.id.ws_3_subj, R.id.ws_4_subj };
        int[] times = { R.id.ws_1_time, R.id.ws_2_time, R.id.ws_3_time, R.id.ws_4_time };
        boolean has = pick.hasData && !pick.all.isEmpty();
        rv.setViewVisibility(R.id.ws_empty, has ? View.GONE : View.VISIBLE);
        for (int i = 0; i < slots.length; i++) {
            if (has && i < pick.all.size()) {
                Slot s = pick.all.get(i);
                boolean focus = pick.focus != null && s == pick.focus;
                rv.setViewVisibility(slots[i], View.VISIBLE);
                rv.setInt(slots[i], "setBackgroundResource", p.slot);
                String subj = s.subject == null || s.subject.isEmpty() ? "Урок" : s.subject;
                setText(rv, subs[i], subj, focus ? p.accent : p.text, 0);
                String t = s.start == null ? "" : s.start;
                if (s.num > 0) {
                    t = s.num + (t.isEmpty() ? "" : " · " + t);
                }
                setText(rv, times[i], t, focus ? p.accent : p.muted, 0);
            } else {
                rv.setViewVisibility(slots[i], View.GONE);
            }
        }
    }

    static boolean isSystemDark(Context context) {
        int mode = context.getResources().getConfiguration().uiMode & Configuration.UI_MODE_NIGHT_MASK;
        return mode == Configuration.UI_MODE_NIGHT_YES;
    }

    static PendingIntent launchIntent(Context context) {
        Intent intent = context.getPackageManager().getLaunchIntentForPackage(context.getPackageName());
        if (intent == null) {
            intent = new Intent(context, MainActivity.class);
        }
        intent.setFlags(Intent.FLAG_ACTIVITY_CLEAR_TOP | Intent.FLAG_ACTIVITY_SINGLE_TOP);
        return PendingIntent.getActivity(context, 0, intent,
                PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE);
    }

    static void setText(RemoteViews rv, int id, String value, int color, int vis) {
        rv.setTextViewText(id, value == null ? "" : value);
        if (color != 0) {
            rv.setTextColor(id, color);
        }
        if (vis != 0) {
            rv.setViewVisibility(id, vis);
        }
    }

    static void renderShort(RemoteViews rv, DayPick pick, Palette p) {
        if (!pick.hasData) {
            setText(rv, R.id.w_label, "ДНЕВНИК", p.accent, View.VISIBLE);
            setText(rv, R.id.w_title, "Уроков нет", p.text, View.VISIBLE);
            setText(rv, R.id.w_sub, "Откройте Дневник, чтобы загрузить расписание", p.muted, View.VISIBLE);
            setText(rv, R.id.w_when, "", p.accent, View.GONE);
            setText(rv, R.id.w_tag, "", p.muted, View.GONE);
            return;
        }
        setText(rv, R.id.w_label, pick.label, p.accent, View.VISIBLE);
        if (pick.focus == null) {
            setText(rv, R.id.w_title, "Уроки закончились", p.text, View.VISIBLE);
            setText(rv, R.id.w_sub, pick.dateLabel + " · уроков: " + pick.all.size(), p.muted, View.VISIBLE);
            setText(rv, R.id.w_when, "", p.accent, View.GONE);
            setText(rv, R.id.w_tag, "", p.muted, View.GONE);
            return;
        }
        Slot f = pick.focus;
        String title = f.subject == null || f.subject.isEmpty() ? "Урок" : f.subject;
        StringBuilder sub = new StringBuilder();
        if (f.num > 0) {
            sub.append(f.num).append(" урок");
        }
        if (f.room != null && !f.room.isEmpty()) {
            if (sub.length() > 0) sub.append(" · ");
            sub.append("каб. ").append(f.room);
        }
        if (pick.after != null) {
            String as = pick.after.subject == null ? "" : pick.after.subject;
            if (!as.isEmpty()) {
                if (sub.length() > 0) sub.append(" · ");
                sub.append("далее: ").append(as);
                if (pick.after.start != null && !pick.after.start.isEmpty()) {
                    sub.append(" ").append(pick.after.start);
                }
            }
        }
        String when = f.start == null ? "" : f.start;
        if (f.end != null && !f.end.isEmpty()) {
            when = when + "–" + f.end;
        }
        setText(rv, R.id.w_title, title, p.text, View.VISIBLE);
        setText(rv, R.id.w_sub, sub.toString(), p.muted, View.VISIBLE);
        setText(rv, R.id.w_when, when, p.accent, View.VISIBLE);
        setText(rv, R.id.w_tag, pick.tag, p.muted, pick.tag.isEmpty() ? View.GONE : View.VISIBLE);
    }

    static void renderTall(RemoteViews rv, DayPick pick, Palette p) {
        setText(rv, R.id.w_head, pick.hasData ? pick.dateLabel : "Расписание не загружено", p.text, View.VISIBLE);
        setText(rv, R.id.w_cls, pick.clsName, p.muted, pick.clsName.isEmpty() ? View.GONE : View.VISIBLE);

        int[] slots = { R.id.s1, R.id.s2, R.id.s3, R.id.s4, R.id.s5 };
        int[] nums = { R.id.s1_num, R.id.s2_num, R.id.s3_num, R.id.s4_num, R.id.s5_num };
        int[] subs = { R.id.s1_subj, R.id.s2_subj, R.id.s3_subj, R.id.s4_subj, R.id.s5_subj };
        int[] times = { R.id.s1_time, R.id.s2_time, R.id.s3_time, R.id.s4_time, R.id.s5_time };

        if (!pick.hasData || pick.all.isEmpty()) {
            rv.setViewVisibility(R.id.w_slots, View.GONE);
            setText(rv, R.id.w_empty, "Уроков нет — откройте Дневник", p.muted, View.VISIBLE);
            return;
        }
        rv.setViewVisibility(R.id.w_slots, View.VISIBLE);
        rv.setViewVisibility(R.id.w_empty, View.GONE);
        for (int i = 0; i < slots.length; i++) {
            if (i < pick.all.size()) {
                Slot s = pick.all.get(i);
                rv.setViewVisibility(slots[i], View.VISIBLE);
                rv.setInt(slots[i], "setBackgroundResource", p.slot);
                setText(rv, nums[i], s.num > 0 ? String.valueOf(s.num) : "", p.accent, 0);
                setText(rv, subs[i], s.subject, p.text, 0);
                setText(rv, times[i], s.start, p.muted, 0);
            } else {
                rv.setViewVisibility(slots[i], View.GONE);
            }
        }
    }

    static String ymd(Calendar cal) {
        return DAY_FMT.format(cal.getTime());
    }

    static String addDays(String date, int n) {
        try {
            Calendar c = Calendar.getInstance();
            c.setTime(DAY_FMT.parse(date));
            c.add(Calendar.DAY_OF_YEAR, n);
            return ymd(c);
        } catch (Exception e) {
            return date;
        }
    }

    static String shortDate(String date, String special) {
        try {
            Calendar c = Calendar.getInstance();
            c.setTime(DAY_FMT.parse(date));
            String ddMM = new SimpleDateFormat("dd.MM", Locale.ROOT).format(c.getTime());
            if (special != null && !special.isEmpty()) {
                return special + ", " + ddMM;
            }
            String wd = new SimpleDateFormat("EEEE", new Locale("ru")).format(c.getTime());
            return wd + ", " + ddMM;
        } catch (Exception e) {
            return date;
        }
    }

    static int minOf(String hhmm) {
        if (hhmm == null) {
            return -1;
        }
        String[] p = hhmm.trim().split(":");
        if (p.length < 2) {
            return -1;
        }
        try {
            return parseInt(p[0]) * 60 + parseInt(p[1]);
        } catch (Exception e) {
            return -1;
        }
    }

    static int parseInt(String s) {
        try {
            return Integer.parseInt(s.trim());
        } catch (Exception e) {
            return 0;
        }
    }

    static String hm(int m) {
        if (m < 1) {
            return "";
        }
        if (m < 60) {
            return "через " + m + " мин";
        }
        int h = m / 60;
        int r = m % 60;
        return r == 0 ? "через " + h + " ч" : "через " + h + " ч " + r + " мин";
    }

    static List<Slot> slotsFor(JSONObject days, String date) {
        List<Slot> list = new ArrayList<Slot>();
        if (days == null) {
            return list;
        }
        JSONArray arr = days.optJSONArray(date);
        if (arr == null) {
            return list;
        }
        for (int i = 0; i < arr.length(); i++) {
            JSONObject o = arr.optJSONObject(i);
            if (o == null) {
                continue;
            }
            String subject = o.optString("subject", "");
            if (subject.isEmpty()) {
                continue;
            }
            Slot s = new Slot();
            s.num = o.optInt("num", 0);
            s.subject = subject;
            s.room = o.optString("room", "");
            s.start = o.optString("start", "");
            s.end = o.optString("end", "");
            list.add(s);
        }
        return list;
    }

    static DayPick pickDay(JSONObject days, String cls) {
        DayPick dp = new DayPick();
        dp.clsName = cls == null ? "" : cls;
        if (days == null) {
            return dp;
        }
        Calendar now = Calendar.getInstance();
        int nowMin = now.get(Calendar.HOUR_OF_DAY) * 60 + now.get(Calendar.MINUTE);
        String today = ymd(now);
        List<Slot> tl = slotsFor(days, today);
        if (!tl.isEmpty()) {
            dp.all = tl;
            dp.hasData = true;
            dp.dateLabel = shortDate(today, "Сегодня");
            int runningIdx = -1;
            int nextIdx = -1;
            for (int i = 0; i < tl.size(); i++) {
                Slot s = tl.get(i);
                int sm = minOf(s.start);
                int em = minOf(s.end);
                if (sm >= 0 && sm <= nowMin && (em < 0 || nowMin < em)) {
                    runningIdx = i;
                }
                if (nextIdx < 0 && sm > nowMin) {
                    nextIdx = i;
                }
            }
            if (runningIdx >= 0) {
                dp.focus = tl.get(runningIdx);
                dp.label = "СЕЙЧАС ИДЁТ";
                int em = minOf(dp.focus.end);
                dp.tag = em > nowMin ? "ещё " + (em - nowMin) + " мин" : "идёт";
                if (runningIdx + 1 < tl.size()) {
                    dp.after = tl.get(runningIdx + 1);
                }
                return dp;
            }
            if (nextIdx >= 0) {
                dp.focus = tl.get(nextIdx);
                dp.label = "СЛЕДУЮЩИЙ УРОК";
                int sm = minOf(dp.focus.start);
                dp.tag = sm >= 0 ? hm(sm - nowMin) : "";
                if (nextIdx + 1 < tl.size()) {
                    dp.after = tl.get(nextIdx + 1);
                }
                return dp;
            }
            dp.focus = null;
            dp.tag = "";
            return dp;
        }
        for (int d = 1; d <= 6; d++) {
            String date = addDays(today, d);
            List<Slot> dl = slotsFor(days, date);
            if (dl.isEmpty()) {
                continue;
            }
            dp.all = dl;
            dp.focus = dl.get(0);
            if (dl.size() > 1) {
                dp.after = dl.get(1);
            }
            dp.hasData = true;
            dp.dateLabel = shortDate(date, d == 1 ? "Завтра" : "");
            dp.label = d == 1 ? "ЗАВТРА · ПЕРВЫЙ УРОК" : "СЛЕДУЮЩИЙ УЧЕБНЫЙ ДЕНЬ";
            dp.tag = d == 1 ? "завтра" : date.substring(8, 10) + "." + date.substring(5, 7);
            return dp;
        }
        return dp;
    }
}
