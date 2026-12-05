package app.justdoit.training;

import android.app.NotificationManager;
import android.app.PendingIntent;
import android.content.Context;
import android.content.Intent;

import androidx.core.app.NotificationCompat;

import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;

/**
 * 立即投递一条倒计时通知。
 *
 * 为什么不直接用 LocalNotifications 排期？
 * 排期走的是 AlarmManager，在部分国产 ROM 上即使「精确闹钟已授权」，
 * 后台闹钟仍会被推迟几十秒（实测 44 秒）。
 * 但到点那一刻 WebView 的 JS 往往还活着 —— 与其等系统闹钟，
 * 不如让 JS 自己把通知发出去，通知管理器是同步调用，立刻可见。
 *
 * 系统闹钟保留作为兜底（JS 真的被冻结时才会用到）。
 */
@CapacitorPlugin(name = "CountdownNotify")
public class CountdownNotifyPlugin extends Plugin {

    /** 和 MainActivity / notify.ts 里的渠道保持一致 */
    private static final String CHANNEL_ID = "countdown_v2";
    /** 和 LocalNotifications 用的 id 一致，便于统一取消 */
    private static final int NOTIFICATION_ID = 1001;

    @PluginMethod
    public void post(PluginCall call) {
        String title = call.getString("title", "训练提醒");
        String body = call.getString("body", "");
        boolean silent = Boolean.TRUE.equals(call.getBoolean("silent", false));

        Context ctx = getContext();
        NotificationManager nm = (NotificationManager) ctx.getSystemService(Context.NOTIFICATION_SERVICE);
        if (nm == null) {
            call.reject("拿不到 NotificationManager");
            return;
        }

        Intent open = new Intent(ctx, MainActivity.class);
        open.setFlags(Intent.FLAG_ACTIVITY_NEW_TASK | Intent.FLAG_ACTIVITY_CLEAR_TOP);
        PendingIntent contentIntent = PendingIntent.getActivity(
                ctx,
                0,
                open,
                PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE
        );

        NotificationCompat.Builder builder = new NotificationCompat.Builder(ctx, CHANNEL_ID)
                .setContentTitle(title)
                .setContentText(body)
                .setStyle(new NotificationCompat.BigTextStyle().bigText(body))
                .setSmallIcon(R.mipmap.ic_launcher)
                .setContentIntent(contentIntent)
                .setAutoCancel(true)
                // 每次都要响，不要因为同 id 已存在就被静默更新
                .setOnlyAlertOnce(false)
                .setPriority(NotificationCompat.PRIORITY_HIGH)
                .setWhen(System.currentTimeMillis())
                .setShowWhen(true);

        // App 内已经用 WebAudio 播过铃声时，这里就静音，避免两个声音叠在一起
        if (silent) builder.setSilent(true);

        nm.notify(NOTIFICATION_ID, builder.build());
        call.resolve();
    }
}
