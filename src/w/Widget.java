package w;
import android.app.PendingIntent;
import android.appwidget.AppWidgetManager;
import android.appwidget.AppWidgetProvider;
import android.content.*;
import android.content.pm.*;
import android.graphics.*;
import android.net.Uri;
import android.widget.RemoteViews;
import io.github.shenmui825.treadmill.widget.R;
import java.util.Calendar;

public class Widget extends AppWidgetProvider {
  static final String APP = "https://shenmui825.github.io/treadmill/";
  static SharedPreferences prefs(Context c) { return c.getSharedPreferences("data", Context.MODE_PRIVATE); }

  @Override public void onUpdate(Context c, AppWidgetManager m, int[] ids) { m.updateAppWidget(ids, views(c)); }
  static void refresh(Context c) { AppWidgetManager.getInstance(c).updateAppWidget(new ComponentName(c, Widget.class), views(c)); }

  static RemoteViews views(Context c) {
    SharedPreferences d = prefs(c);
    boolean ini = d.getLong("w", 0) >= weekStart(); // minggu baru: kiraan bermula semula dari 0
    int m = ini ? d.getInt("m", 0) : 0, n = ini ? d.getInt("n", 0) : 0, gm = d.getInt("gm", 150), gs = d.getInt("gs", 3);
    RemoteViews v = new RemoteViews(c.getPackageName(), R.layout.widget);
    v.setImageViewBitmap(R.id.rings, rings(m, gm, n, gs));
    v.setContentDescription(R.id.rings, m + " daripada " + gm + " minit, " + n + " daripada " + gs + " sesi minggu ini");
    String p = d.getString("p", "");
    v.setTextViewText(R.id.prog, p.isEmpty() ? "Treadmill" : p);
    v.setTextViewText(R.id.last, !d.contains("w") ? "Belum ada data" : last(d.getLong("l", 0)));
    v.setOnClickPendingIntent(R.id.mula, open(c, 1, "#aktiviti"));
    v.setOnClickPendingIntent(R.id.root, open(c, 2, "#app"));
    return v;
  }

  static String last(long t) {
    if (t <= 0) return "Belum ada aktiviti";
    long days = Math.round((midnight(System.currentTimeMillis()) - midnight(t)) / 864e5);
    return days <= 0 ? "Terakhir: hari ini" : days == 1 ? "Terakhir: semalam" : "Terakhir: " + days + " hari lalu";
  }
  static long midnight(long t) {
    Calendar k = Calendar.getInstance(); k.setTimeInMillis(t);
    k.set(Calendar.HOUR_OF_DAY, 0); k.set(Calendar.MINUTE, 0); k.set(Calendar.SECOND, 0); k.set(Calendar.MILLISECOND, 0);
    return k.getTimeInMillis();
  }
  static long weekStart() {
    Calendar k = Calendar.getInstance(); k.setTimeInMillis(midnight(System.currentTimeMillis()));
    k.add(Calendar.DATE, -((k.get(Calendar.DAY_OF_WEEK) + 5) % 7)); return k.getTimeInMillis();
  }

  /** Buka PWA yang dipasang (WebAPK) jika ada; jika tidak, pelayar biasa. */
  static Intent appIntent(Context c, String hash) {
    Intent i = new Intent(Intent.ACTION_VIEW, Uri.parse(APP + hash)).addCategory(Intent.CATEGORY_BROWSABLE).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
    for (ResolveInfo r : c.getPackageManager().queryIntentActivities(i, PackageManager.MATCH_ALL))
      if (r.activityInfo.packageName.startsWith("org.chromium.webapk")) { i.setPackage(r.activityInfo.packageName); break; }
    return i;
  }
  static PendingIntent open(Context c, int code, String hash) {
    return PendingIntent.getActivity(c, code, appIntent(c, hash), PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE);
  }

  static Bitmap rings(int m, int gm, int n, int gs) {
    Bitmap b = Bitmap.createBitmap(560, 280, Bitmap.Config.ARGB_8888); Canvas g = new Canvas(b);
    ring(g, 140, (float) m / gm, 0xFFFF8A2B, "" + m, "/" + gm + " min"); ring(g, 420, (float) n / gs, 0xFF58C98A, "" + n, "/" + gs + " sesi");
    return b;
  }
  static void ring(Canvas g, float x, float f, int col, String big, String small) {
    Paint p = new Paint(Paint.ANTI_ALIAS_FLAG); p.setStyle(Paint.Style.STROKE); p.setStrokeWidth(24); p.setStrokeCap(Paint.Cap.ROUND);
    RectF r = new RectF(x - 116, 24, x + 116, 256);
    p.setColor(0xFF3A2C24); g.drawOval(r, p);
    if (f > 0) { p.setColor(col); g.drawArc(r, -90, Math.min(1, f) * 360, false, p); }
    p.setStyle(Paint.Style.FILL); p.setTextAlign(Paint.Align.CENTER);
    p.setColor(0xFFF4EBE3); p.setTypeface(Typeface.DEFAULT_BOLD); p.setTextSize(big.length() > 3 ? 62 : 80); g.drawText(big, x, 158, p);
    p.setColor(0xFFAD998A); p.setTypeface(Typeface.DEFAULT); p.setTextSize(small.length() > 8 ? 29 : 34); g.drawText(small, x, 200, p);
  }
}
