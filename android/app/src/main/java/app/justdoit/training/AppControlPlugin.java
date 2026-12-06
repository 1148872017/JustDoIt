package app.justdoit.training;

import android.app.Activity;
import android.os.Handler;
import android.os.Looper;
import android.os.Process;

import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;

/**
 * 彻底退出：finish 所有 Activity 后把进程也杀掉。
 *
 * Capacitor 自带的 App.exitApp() 只调 finish()，进程会被系统缓存 ——
 * 而本 App 在电池优化白名单里，缓存进程可能长期不被回收，一直占着内存。
 * 用户明确要求「退出就释放内存」，所以这里补一刀 killProcess。
 */
@CapacitorPlugin(name = "AppControl")
public class AppControlPlugin extends Plugin {

    @PluginMethod
    public void exit(PluginCall call) {
        call.resolve();

        final Activity activity = getActivity();
        if (activity == null) return;

        activity.runOnUiThread(() -> {
            activity.finishAffinity();
            // 给 finish 一点时间走完生命周期，再杀进程
            new Handler(Looper.getMainLooper()).postDelayed(
                    () -> Process.killProcess(Process.myPid()),
                    200
            );
        });
    }
}
