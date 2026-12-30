package com.ediary.mafla_17;

import android.app.AlarmManager;
import android.app.Notification;
import android.app.NotificationChannel;
import android.app.NotificationManager;
import android.app.PendingIntent;
import android.content.Context;
import android.content.Intent;
import android.content.SharedPreferences;
import android.os.Build;

import org.json.JSONArray;
import org.json.JSONObject;

import java.text.SimpleDateFormat;
import java.util.Calendar;
import java.util.Date;
import java.util.Locale;

// Постоянное беззвучное уведомление: какой урок идёт и сколько минут осталось.
public final class LessonStatus {
    static final String CHANNEL = "lesson_status";
    static final String ACTION = "com.ediary.mafla_17.LESSON_STATUS_TICK";
    static final int NOTIF_ID = 7399;
    static final int REQ_UPD = 7398;
    static final String KEY_ENABLED = "lesson_status_enabled";

    private LessonStatus() {}

    static boolean isEnabled(Context ctx) {
        SharedPreferences sp = ctx.getSharedPreferences(DiaryWidgetPlugin.PREFS, Context.MODE_PRIVATE);
        return sp.getBoolean(KEY_ENABLED, false);
    }

    static void setEnabled(Context ctx, boolean enabled) {
        ctx.getSharedPreferences(DiaryWidgetPlugin.PREFS, Context.MODE_PRIVATE)
                .edit().putBoolean(KEY_ENABLED, enabled).apply();
        refresh(ctx);
    }

    static void refresh(Context ctx) {
        if (!isEnabled(ctx)) {
            cancelAlarm(ctx);
            cancelNotification(ctx);
            return;
        }
        ensureChannel(ctx);
        long now = System.currentTimeMillis();
        Calendar cal = Calendar.getInstance();
        Date nowDate = cal.getTime();
        String today = new SimpleDateFormat("yyyy-MM-dd", Locale.ROOT).format(nowDate);
        int nowMin = cal.get(Calendar.HOUR_OF_DAY) * 60 + cal.get(Calendar.MINUTE);

        JSONObject root = DiaryWidgetProvider.loadRoot(ctx);
        JSONObject days = root != null ? root.optJSONObject("days") : null;
        long dayFirstStart = Long.MAX_VALUE;
        long dayLastEnd = 0;
        long activeEnd = 0;
        long nextLessonStart = Long.MAX_VALUE;
        long nextWindowStart = Long.MAX_VALUE;
        JSONObject active = null;
        JSONObject firstLesson = null;
        JSONObject nextLesson = null;
        if (days != null) {
            SimpleDateFormat fmt = new SimpleDateFormat("yyyy-MM-dd", Locale.ROOT);
            for (int d = 0; d < 8; d++) {
                Calendar dayCal = (Calendar) cal.clone();
                dayCal.add(Calendar.DAY_OF_YEAR, d);
                String iso = fmt.format(dayCal.getTime());
                JSONArray arr = days.optJSONArray(iso);
                if (arr == null) continue;
                for (int i = 0; i < arr.length(); i++) {
                    JSONObject s = arr.optJSONObject(i);
                    if (s == null) continue;
                    int sm = parseMin(s.optString("start", ""));
                    int em = parseMin(s.optString("end", ""));
                    if (sm < 0 || em <= sm) continue;
                    Calendar startCal = (Calendar) dayCal.clone();
                    startCal.set(Calendar.HOUR_OF_DAY, sm / 60);
                    startCal.set(Calendar.MINUTE, sm % 60);
                    startCal.set(Calendar.SECOND, 0);
                    startCal.set(Calendar.MILLISECOND, 0);
                    Calendar endCal = (Calendar) dayCal.clone();
                    endCal.set(Calendar.HOUR_OF_DAY, em / 60);
                    endCal.set(Calendar.MINUTE, em % 60);
                    endCal.set(Calendar.SECOND, 0);
                    endCal.set(Calendar.MILLISECOND, 0);
                    long st = startCal.getTimeInMillis();
                    long en = endCal.getTimeInMillis();
                    if (d == 0) {
                        if (st < dayFirstStart) {
                            dayFirstStart = st;
                            firstLesson = s;
                        }
                        if (en > dayLastEnd) dayLastEnd = en;
                        if (nowMin >= sm && nowMin < em) {
                            active = s;
                            if (en > activeEnd) activeEnd = en;
                        } else if (st > now) {
                            if (st < nextLessonStart) {
                                nextLessonStart = st;
                                nextLesson = s;
                            }
                        }
                    } else {
                        long win = st - 15 * 60000L;
                        if (win < nextWindowStart) nextWindowStart = win;
                    }
                }
            }
        }

        NotificationManager nm = (NotificationManager) ctx.getSystemService(Context.NOTIFICATION_SERVICE);
        if (nm == null) return;

        long windowStart = dayFirstStart == Long.MAX_VALUE ? Long.MAX_VALUE : dayFirstStart - 15 * 60000L;
        boolean inWindow = dayFirstStart < Long.MAX_VALUE && now >= windowStart && now < dayLastEnd;
        if (!inWindow) {
            cancelNotification(ctx);
            long when = Long.MAX_VALUE;
            if (dayFirstStart < Long.MAX_VALUE && now < windowStart) {
                when = windowStart;
            } else if (nextWindowStart < Long.MAX_VALUE) {
                when = nextWindowStart;
            }
            if (when > now) scheduleAlarm(ctx, when); else cancelAlarm(ctx);
            return;
        }

        String title, text;
        if (active != null) {
            int left = (int) Math.ceil((activeEnd - now) / 60000.0);
            if (left < 0) left = 0;
            String subj = active.optString("subject", "");
            if (subj.isEmpty()) subj = "Урок";
            int num = active.optInt("num", 0);
            String room = active.optString("room", "");
            title = subj + (num > 0 ? " · " + num + " урок" : "");
            StringBuilder sb = new StringBuilder();
            sb.append("Осталось ").append(left).append(" ").append(minWord(left));
            String end = active.optString("end", "");
            if (!end.isEmpty()) sb.append(" · до ").append(end);
            if (!room.isEmpty()) sb.append(" · каб. ").append(room);
            text = sb.toString();
        } else if (now < dayFirstStart && firstLesson != null) {
            int left = (int) Math.ceil((dayFirstStart - now) / 60000.0);
            if (left < 0) left = 0;
            title = "Скоро первый урок";
            StringBuilder sb = new StringBuilder();
            int fnum = firstLesson.optInt("num", 0);
            sb.append(fnum > 0 ? fnum + " урок" : "Первый урок");
            String fsubj = firstLesson.optString("subject", "");
            if (!fsubj.isEmpty()) sb.append(" · ").append(fsubj);
            String fstart = firstLesson.optString("start", "");
            if (!fstart.isEmpty()) sb.append(" · в ").append(fstart);
            String froom = firstLesson.optString("room", "");
            if (!froom.isEmpty()) sb.append(" · каб. ").append(froom);
            sb.append(" · через ").append(left).append(" ").append(minWord(left));
            text = sb.toString();
        } else {
            title = "Перемена";
            if (nextLesson != null && nextLessonStart < Long.MAX_VALUE) {
                int left = (int) Math.ceil((nextLessonStart - now) / 60000.0);
                if (left < 0) left = 0;
                StringBuilder sb = new StringBuilder();
                String nsubj = nextLesson.optString("subject", "");
                sb.append(nsubj.isEmpty() ? "Следующий урок" : "Следующий: " + nsubj);
                String ntime = new SimpleDateFormat("HH:mm", Locale.ROOT).format(new Date(nextLessonStart));
                sb.append(" · в ").append(ntime);
                String nroom = nextLesson.optString("room", "");
                if (!nroom.isEmpty()) sb.append(" · каб. ").append(nroom);
                sb.append(" · через ").append(left).append(" ").append(minWord(left));
                text = sb.toString();
            } else {
                text = "Следующий урок скоро";
            }
        }

        Intent open = new Intent(ctx, MainActivity.class);
        open.setFlags(Intent.FLAG_ACTIVITY_SINGLE_TOP | Intent.FLAG_ACTIVITY_CLEAR_TOP);
        int piFlags = PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE;
        PendingIntent pi = PendingIntent.getActivity(ctx, NOTIF_ID, open, piFlags);

        Notification.Builder b = Build.VERSION.SDK_INT >= Build.VERSION_CODES.O
                ? new Notification.Builder(ctx, CHANNEL)
                : new Notification.Builder(ctx);
        b.setSmallIcon(R.mipmap.ic_launcher)
                .setContentTitle(title)
                .setContentText(text)
                .setContentIntent(pi)
                .setOngoing(true)
                .setOnlyAlertOnce(true)
                .setCategory(Notification.CATEGORY_STATUS)
                .setPriority(Notification.PRIORITY_LOW);
        nm.notify(NOTIF_ID, b.build());

        // обновляем на границе минуты, начале следующего урока и после последнего урока
        long nextTick = (now / 60000 + 1) * 60000;
        if (now < dayFirstStart) nextTick = Math.min(nextTick, dayFirstStart);
        if (active == null && nextLessonStart < Long.MAX_VALUE) nextTick = Math.min(nextTick, nextLessonStart);
        if (activeEnd > 0) nextTick = Math.min(nextTick, activeEnd + 1000);
        nextTick = Math.min(nextTick, dayLastEnd + 1000);
        if (nextTick <= now) nextTick = now + 60000;
        scheduleAlarm(ctx, nextTick);
    }

    private static String minWord(int m) {
        int n = Math.abs(m) % 100, d = m % 10;
        if (n > 10 && n < 20) return "минут";
        if (d == 1) return "минуту";
        if (d >= 2 && d <= 4) return "минуты";
        return "минут";
    }

    private static int parseMin(String hhmm) {
        if (hhmm == null) return -1;
        String[] p = hhmm.trim().split(":");
        if (p.length < 2) return -1;
        try {
            int h = Integer.parseInt(p[0].trim());
            int m = Integer.parseInt(p[1].trim());
            if (h < 0 || h > 23 || m < 0 || m > 59) return -1;
            return h * 60 + m;
        } catch (Exception e) {
            return -1;
        }
    }

    private static void ensureChannel(Context ctx) {
        if (Build.VERSION.SDK_INT < Build.VERSION_CODES.O) return;
        NotificationManager nm = (NotificationManager) ctx.getSystemService(Context.NOTIFICATION_SERVICE);
        if (nm == null) return;
        if (nm.getNotificationChannel(CHANNEL) != null) return;
        NotificationChannel ch = new NotificationChannel(CHANNEL, "Текущий урок", NotificationManager.IMPORTANCE_LOW);
        ch.setDescription("Беззвучно показывает текущий урок и сколько минут осталось");
        ch.setSound(null, null);
        ch.enableVibration(false);
        ch.setShowBadge(false);
        nm.createNotificationChannel(ch);
    }

    private static PendingIntent alarmIntent(Context ctx) {
        Intent i = new Intent(ctx, LessonStatusReceiver.class);
        i.setAction(ACTION);
        return PendingIntent.getBroadcast(ctx, REQ_UPD, i,
                PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE);
    }

    private static void scheduleAlarm(Context ctx, long when) {
        try {
            AlarmManager am = (AlarmManager) ctx.getSystemService(Context.ALARM_SERVICE);
            if (am == null) return;
            PendingIntent pi = alarmIntent(ctx);
            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.S) {
                if (am.canScheduleExactAlarms()) {
                    am.setExactAndAllowWhileIdle(AlarmManager.RTC_WAKEUP, when, pi);
                } else {
                    am.setAndAllowWhileIdle(AlarmManager.RTC_WAKEUP, when, pi);
                }
            } else if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.M) {
                am.setExactAndAllowWhileIdle(AlarmManager.RTC_WAKEUP, when, pi);
            } else {
                am.set(AlarmManager.RTC_WAKEUP, when, pi);
            }
        } catch (Exception ignored) {
        }
    }

    private static void cancelAlarm(Context ctx) {
        try {
            AlarmManager am = (AlarmManager) ctx.getSystemService(Context.ALARM_SERVICE);
            if (am != null) am.cancel(alarmIntent(ctx));
        } catch (Exception ignored) {
        }
    }

    private static void cancelNotification(Context ctx) {
        try {
            NotificationManager nm = (NotificationManager) ctx.getSystemService(Context.NOTIFICATION_SERVICE);
            if (nm != null) nm.cancel(NOTIF_ID);
        } catch (Exception ignored) {
        }
    }
}
