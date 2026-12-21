package com.ediary.app;

import android.appwidget.AppWidgetManager;
import android.appwidget.AppWidgetProvider;
import android.content.Context;

public class DiaryWidgetFocusProvider extends AppWidgetProvider {

    @Override
    public void onUpdate(Context context, AppWidgetManager manager, int[] ids) {
        for (int id : ids) {
            try {
                DiaryWidgetProvider.updateFocus(context, manager, id);
            } catch (Exception ignored) {
            }
        }
    }
}
