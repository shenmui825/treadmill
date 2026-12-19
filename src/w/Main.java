package w;
import android.app.Activity;
import android.appwidget.AppWidgetManager;
import android.content.*;
import android.os.Bundle;
import android.view.*;
import android.widget.*;

/** Skrin kecil: contoh widget, butang pasang dan buka app. */
public class Main extends Activity {
  private FrameLayout box; private int h;
  @Override protected void onCreate(Bundle b) {
    super.onCreate(b);
    int d = Math.round(getResources().getDisplayMetrics().density);
    LinearLayout l = new LinearLayout(this); l.setOrientation(LinearLayout.VERTICAL); l.setGravity(Gravity.CENTER_VERTICAL);
    l.setBackgroundColor(0xFF33261F); l.setPadding(18 * d, 18 * d, 18 * d, 18 * d);
    box = new FrameLayout(this); h = getIntent().getIntExtra("h", 236); l.addView(box, new LinearLayout.LayoutParams(-1, h * d));
    TextView t = new TextView(this); t.setTextColor(0xFFF4EBE3); t.setTextSize(15); t.setPadding(0, 18 * d, 0, 18 * d);
    t.setText("Widget ini menunjukkan matlamat mingguan dan berat dari app Treadmill.\n\n1. Pasang widget di skrin utama.\n2. Buka app Treadmill, Tetapan, kad Widget, kemudian tekan Hantar ke widget.");
    l.addView(t);
    Button p = new Button(this); p.setText("Pasang widget"); l.addView(p);
    Button o = new Button(this); o.setText("Buka app Treadmill"); l.addView(o);
    p.setOnClickListener(v -> {
      AppWidgetManager m = AppWidgetManager.getInstance(this);
      if (!m.isRequestPinAppWidgetSupported() || !m.requestPinAppWidget(new ComponentName(this, Widget.class), null, null))
        Toast.makeText(this, "Tekan lama skrin utama, Widget, Widget Treadmill", Toast.LENGTH_LONG).show();
    });
    o.setOnClickListener(v -> { try { startActivity(Widget.appIntent(this, "#app")); } catch (ActivityNotFoundException e) { Toast.makeText(this, "Tiada pelayar", Toast.LENGTH_LONG).show(); } });
    setContentView(l);
  }
  @Override protected void onResume() { super.onResume(); box.removeAllViews(); box.addView(Widget.views(this, getResources().getConfiguration().screenWidthDp - 36, h).apply(this, box)); Widget.refresh(this); }
}
