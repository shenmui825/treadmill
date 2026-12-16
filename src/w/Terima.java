package w;
import android.app.Activity;
import android.content.SharedPreferences;
import android.net.Uri;
import android.os.Bundle;
import android.widget.Toast;

/** treadmillwidget://kemas?m=minit&gm=sasaran&n=sesi&gs=sasaran&w=awalMinggu&l=terakhir&p=program */
public class Terima extends Activity {
  @Override protected void onCreate(Bundle b) {
    super.onCreate(b);
    try {
      Uri u = getIntent().getData();
      String p = u.getQueryParameter("p"); if (p == null) p = "";
      if (p.length() > 60) p = p.substring(0, 60);
      SharedPreferences.Editor e = Widget.prefs(this).edit();
      e.putInt("m", num(u, "m", 0, 10080)); e.putInt("gm", num(u, "gm", 1, 10080));
      e.putInt("n", num(u, "n", 0, 999)); e.putInt("gs", num(u, "gs", 1, 999));
      e.putLong("w", Long.parseLong(u.getQueryParameter("w"))); e.putLong("l", Long.parseLong(u.getQueryParameter("l")));
      e.putString("p", p).commit();
      Widget.refresh(this);
      Toast.makeText(this, "Widget dikemas kini", Toast.LENGTH_SHORT).show();
    } catch (RuntimeException x) {
      Toast.makeText(this, "Data widget tidak sah", Toast.LENGTH_SHORT).show();
    }
    finish();
  }
  private static int num(Uri u, String k, int lo, int hi) { return Math.max(lo, Math.min(hi, Integer.parseInt(u.getQueryParameter(k)))); }
}
