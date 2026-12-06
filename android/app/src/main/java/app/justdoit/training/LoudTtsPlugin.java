package app.justdoit.training;

import android.os.Handler;
import android.os.Looper;
import android.speech.tts.TextToSpeech;
import android.speech.tts.UtteranceProgressListener;
import android.util.Base64;

import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;

import java.io.File;
import java.io.FileInputStream;
import java.io.IOException;
import java.util.Locale;

/**
 * 把一段话合成成 WAV 文件，交给 JS 用 WebAudio 播放。
 *
 * 为什么要绕这一圈：
 * 系统 TTS 的播放音量（KEY_PARAM_VOLUME）上限就是 1.0，而 App 的提示音是
 * 数字放大 2 倍再串限幅器出来的，所以语音永远比提示音响度低一截。
 * 合成成文件后用 WebAudio 播，就能走和提示音同一条增益链，响度才真正「看齐」。
 */
@CapacitorPlugin(name = "LoudTts")
public class LoudTtsPlugin extends Plugin {

    private TextToSpeech tts;
    private boolean ready = false;
    private boolean failed = false;
    private PluginCall pendingCall;
    private String pendingFile;

    @Override
    public void load() {
        tts = new TextToSpeech(getContext(), status -> {
            if (status != TextToSpeech.SUCCESS) {
                failed = true;
                return;
            }
            int lang = tts.setLanguage(Locale.SIMPLIFIED_CHINESE);
            if (lang == TextToSpeech.LANG_MISSING_DATA || lang == TextToSpeech.LANG_NOT_SUPPORTED) {
                failed = true;
                return;
            }
            ready = true;
            tts.setOnUtteranceProgressListener(new UtteranceProgressListener() {
                @Override
                public void onStart(String utteranceId) {}

                @Override
                public void onDone(String utteranceId) {
                    finishPending();
                }

                @Override
                public void onError(String utteranceId) {
                    failPending("合成失败");
                }
            });
        });
    }

    @PluginMethod
    public void synthesize(PluginCall call) {
        if (failed) {
            call.reject("语音引擎不可用");
            return;
        }
        if (!ready) {
            call.reject("语音引擎还在初始化");
            return;
        }
        if (pendingCall != null) {
            call.reject("上一次合成还没结束");
            return;
        }

        String text = call.getString("text", "");
        if (text == null || text.trim().isEmpty()) {
            call.reject("文本为空");
            return;
        }
        float rate = call.getFloat("rate", 1.0f);
        String voiceName = call.getString("voice", null);

        // 保留设置里选的音色，否则合成出来会退回引擎默认音色
        if (voiceName != null && !voiceName.isEmpty() && tts.getVoices() != null) {
            for (android.speech.tts.Voice v : tts.getVoices()) {
                if (v.getName().equals(voiceName)) {
                    tts.setVoice(v);
                    break;
                }
            }
        }

        try {
            File out = new File(getContext().getCacheDir(), "tts_" + System.currentTimeMillis() + ".wav");
            pendingFile = out.getAbsolutePath();
            pendingCall = call;

            android.os.Bundle params = new android.os.Bundle();
            params.putFloat(TextToSpeech.Engine.KEY_PARAM_VOLUME, 1.0f);
            // 语速没有 Bundle 参数，得单独设
            tts.setSpeechRate(rate);

            int r = tts.synthesizeToFile(text, params, out, "loudtts");
            if (r != TextToSpeech.SUCCESS) {
                failPending("发起合成失败");
            }
        } catch (Exception e) {
            failPending(e.getMessage() == null ? "异常" : e.getMessage());
        }
    }

    /** 合成完成：读文件转 base64 回给 JS */
    private void finishPending() {
        new Handler(Looper.getMainLooper()).post(() -> {
            PluginCall call = pendingCall;
            String path = pendingFile;
            pendingCall = null;
            pendingFile = null;
            if (call == null || path == null) return;

            File f = new File(path);
            try (FileInputStream in = new FileInputStream(f)) {
                byte[] data = new byte[(int) f.length()];
                int read = 0;
                while (read < data.length) {
                    int n = in.read(data, read, data.length - read);
                    if (n <= 0) break;
                    read += n;
                }
                JSObject ret = new JSObject();
                ret.put("base64", Base64.encodeToString(data, Base64.NO_WRAP));
                call.resolve(ret);
            } catch (IOException e) {
                call.reject("读取合成文件失败");
            } finally {
                // 文件只在这一次用，立刻删掉，别占缓存
                //noinspection ResultOfMethodCallIgnored
                f.delete();
            }
        });
    }

    private void failPending(String reason) {
        new Handler(Looper.getMainLooper()).post(() -> {
            PluginCall call = pendingCall;
            pendingCall = null;
            pendingFile = null;
            if (call != null) call.reject(reason);
        });
    }

    @Override
    protected void handleOnDestroy() {
        if (tts != null) {
            tts.stop();
            tts.shutdown();
            tts = null;
        }
        super.handleOnDestroy();
    }
}
