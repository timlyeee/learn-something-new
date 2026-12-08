package com.learnnew.app;

import android.content.Intent;
import androidx.core.content.FileProvider;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;
import java.io.File;
import java.nio.charset.StandardCharsets;
import java.io.FileOutputStream;

@CapacitorPlugin(name = "NativeLearning")
public class NativeLearningPlugin extends Plugin {
    @PluginMethod public void backup(PluginCall call) {
        try {
            File file = new File(getContext().getCacheDir(), "learnnew-progress.json");
            try (FileOutputStream output = new FileOutputStream(file)) {
                output.write(call.getString("content", "{}").getBytes(StandardCharsets.UTF_8));
            }
            Intent intent = new Intent(Intent.ACTION_SEND);
            intent.setType("application/json");
            intent.putExtra(Intent.EXTRA_STREAM, FileProvider.getUriForFile(getContext(), getContext().getPackageName() + ".fileprovider", file));
            intent.addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION);
            getActivity().startActivity(Intent.createChooser(intent, "保存或分享学习进度"));
            call.resolve();
        } catch (Exception error) { call.reject("无法导出备份，请重试。", error); }
    }

}
