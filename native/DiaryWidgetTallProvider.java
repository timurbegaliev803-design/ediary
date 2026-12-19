package com.ediary.app;

import android.appwidget.AppWidgetManager;
import android.appwidget.AppWidgetProvider;
import android.content.Context;

public class DiaryWidgetTallProvider extends AppWidgetProvider {

    @Override
    public void onUpdate(Context context, AppWidgetManager manager, int[] ids) {
        for (int id : ids) {
            try {
                DiaryWidgetProvider.updateWidget(context, manager, id, true);
            } catch (Exception ignored) {
            }
        }
    }
}