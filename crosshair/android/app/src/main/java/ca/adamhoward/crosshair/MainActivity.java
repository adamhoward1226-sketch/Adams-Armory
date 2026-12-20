package ca.adamhoward.crosshair;

import android.os.Bundle;
import com.getcapacitor.BridgeActivity;

public class MainActivity extends BridgeActivity {
    @Override
    public void onCreate(Bundle savedInstanceState) {
        registerPlugin(MapPackPlugin.class);
        super.onCreate(savedInstanceState);
    }
}
