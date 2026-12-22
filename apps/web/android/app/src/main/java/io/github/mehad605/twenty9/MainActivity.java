package io.github.mehad605.twenty9;

import android.os.Bundle;
import com.getcapacitor.BridgeActivity;

public class MainActivity extends BridgeActivity {
    @Override
    public void onCreate(Bundle savedInstanceState) {
        registerPlugin(LanTablePlugin.class);
        super.onCreate(savedInstanceState);
    }
}
