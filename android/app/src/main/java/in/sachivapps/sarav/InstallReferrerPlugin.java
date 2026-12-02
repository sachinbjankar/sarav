package in.sachivapps.sarav;

import com.android.installreferrer.api.InstallReferrerClient;
import com.android.installreferrer.api.InstallReferrerStateListener;
import com.android.installreferrer.api.ReferrerDetails;
import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;

// मित्र आमंत्रण: Play Store ने इन्स्टॉलच्या वेळी दिलेली referrer माहिती (उदा. utm_content=<कोड>) वाचते.
@CapacitorPlugin(name = "InstallReferrer")
public class InstallReferrerPlugin extends Plugin {

    @PluginMethod
    public void get(final PluginCall call) {
        final InstallReferrerClient client = InstallReferrerClient.newBuilder(getContext()).build();
        try {
            client.startConnection(new InstallReferrerStateListener() {
                @Override
                public void onInstallReferrerSetupFinished(int code) {
                    try {
                        if (code == InstallReferrerClient.InstallReferrerResponse.OK) {
                            ReferrerDetails d = client.getInstallReferrer();
                            JSObject ret = new JSObject();
                            ret.put("referrer", d.getInstallReferrer());
                            ret.put("installTime", d.getInstallBeginTimestampSeconds());
                            call.resolve(ret);
                        } else {
                            call.reject("unavailable:" + code);
                        }
                    } catch (Exception e) {
                        call.reject(e.getMessage());
                    } finally {
                        try { client.endConnection(); } catch (Exception ignored) { }
                    }
                }

                @Override
                public void onInstallReferrerServiceDisconnected() { }
            });
        } catch (Exception e) {
            call.reject(e.getMessage());
        }
    }
}
