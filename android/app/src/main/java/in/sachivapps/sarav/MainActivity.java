package in.sachivapps.sarav;

import android.os.Bundle;
import com.getcapacitor.BridgeActivity;

public class MainActivity extends BridgeActivity {
    @Override
    public void onCreate(Bundle savedInstanceState) {
        registerPlugin(InstallReferrerPlugin.class); // मित्र आमंत्रण (Play Install Referrer)
        super.onCreate(savedInstanceState);
    }
}
