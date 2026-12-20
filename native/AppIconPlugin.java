package com.ediary.app;

import android.content.ComponentName;
import android.content.pm.PackageManager;

import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;

@CapacitorPlugin(name = "AppIcon")
public class AppIconPlugin extends Plugin {

    private static final String[] ALIASES = {
            "LauncherDefault", "LauncherWarm", "LauncherGlass", "LauncherNight", "LauncherVice"
    };

    private static String aliasFor(String icon) {
        if ("warm".equals(icon)) return "LauncherWarm";
        if ("glass".equals(icon)) return "LauncherGlass";
        if ("night".equals(icon)) return "LauncherNight";
        if ("vice".equals(icon)) return "LauncherVice";
        return "LauncherDefault";
    }

    @PluginMethod
    public void setIcon(PluginCall call) {
        String icon = call.getString("icon", "default");
        String chosen = aliasFor(icon);
        String pkg = getContext().getPackageName();
        PackageManager pm = getContext().getPackageManager();
        try {
            ComponentName target = new ComponentName(pkg, pkg + "." + chosen);
            pm.setComponentEnabledSetting(target, PackageManager.COMPONENT_ENABLED_STATE_ENABLED, PackageManager.DONT_KILL_APP);
            for (String a : ALIASES) {
                if (a.equals(chosen)) continue;
                ComponentName cn = new ComponentName(pkg, pkg + "." + a);
                pm.setComponentEnabledSetting(cn, PackageManager.COMPONENT_ENABLED_STATE_DISABLED, PackageManager.DONT_KILL_APP);
            }
            call.resolve();
        } catch (Exception e) {
            call.reject("icon change failed: " + e.getMessage());
        }
    }

    @PluginMethod
    public void getIcon(PluginCall call) {
        String pkg = getContext().getPackageName();
        PackageManager pm = getContext().getPackageManager();
        String current = "default";
        for (String a : ALIASES) {
            ComponentName cn = new ComponentName(pkg, pkg + "." + a);
            int st = pm.getComponentEnabledSetting(cn);
            boolean on = st == PackageManager.COMPONENT_ENABLED_STATE_ENABLED
                    || (st == PackageManager.COMPONENT_ENABLED_STATE_DEFAULT && "LauncherDefault".equals(a));
            if (on) {
                current = "LauncherDefault".equals(a) ? "default" : a.replace("Launcher", "").toLowerCase();
                break;
            }
        }
        JSObject ret = new JSObject();
        ret.put("icon", current);
        call.resolve(ret);
    }
}
