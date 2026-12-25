package com.ediary.mafla_17;

import android.content.BroadcastReceiver;
import android.content.Context;
import android.content.Intent;

public class LessonStatusReceiver extends BroadcastReceiver {
    @Override
    public void onReceive(Context context, Intent intent) {
        try {
            LessonStatus.refresh(context);
        } catch (Exception ignored) {
        }
    }
}
