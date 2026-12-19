package w;
import android.app.PendingIntent;
import android.appwidget.AppWidgetManager;
import android.appwidget.AppWidgetProvider;
import android.content.*;
import android.content.pm.*;
import android.graphics.*;
import android.net.Uri;
import android.os.Bundle;
import android.text.SpannableString;
import android.text.style.*;
import android.util.TypedValue;
import android.view.View;
import android.widget.RemoteViews;
import io.github.shenmui825.treadmill.widget.R;
import java.util.Calendar;
import java.util.Locale;

public class Widget extends AppWidgetProvider {
  static final String APP = "https://shenmui825.github.io/treadmill/";
  static SharedPreferences prefs(Context c) { return c.getSharedPreferences("data", Context.MODE_PRIVATE); }

  @Override public void onUpdate(Context c, AppWidgetManager m, int[] ids) { for (int id : ids) m.updateAppWidget(id, views(c, saiz(m, id, AppWidgetManager.OPTION_APPWIDGET_MIN_WIDTH), saiz(m, id, AppWidgetManager.OPTION_APPWIDGET_MAX_HEIGHT))); }
  @Override public void onAppWidgetOptionsChanged(Context c, AppWidgetManager m, int id, Bundle o) { m.updateAppWidget(id, views(c, saiz(m, id, AppWidgetManager.OPTION_APPWIDGET_MIN_WIDTH), saiz(m, id, AppWidgetManager.OPTION_APPWIDGET_MAX_HEIGHT))); }
  static void refresh(Context c) {
    AppWidgetManager m = AppWidgetManager.getInstance(c);
    for (int id : m.getAppWidgetIds(new ComponentName(c, Widget.class))) m.updateAppWidget(id, views(c, saiz(m, id, AppWidgetManager.OPTION_APPWIDGET_MIN_WIDTH), saiz(m, id, AppWidgetManager.OPTION_APPWIDGET_MAX_HEIGHT)));
  }
  /** Saiz widget dalam dp (potret: lebar minimum, tinggi maksimum); 0 = tidak diketahui. */
  static int saiz(AppWidgetManager m, int id, String k) { return m.getAppWidgetOptions(id).getInt(k, 0); }

  static final int[] HARI = {R.id.h0, R.id.h1, R.id.h2, R.id.h3, R.id.h4, R.id.h5, R.id.h6};

  static RemoteViews views(Context c, int w, int h) {
    if (w <= 0) w = 340; if (h <= 0) h = 236;
    boolean hari = h >= 200, tajuk = h >= 160, kemas = h < 150;
    SharedPreferences d = prefs(c);
    boolean ada = d.contains("w"), ini = d.getLong("w", 0) >= weekStart(); // minggu baru: kiraan bermula semula dari 0
    int m = ini ? d.getInt("m", 0) : 0, n = ini ? d.getInt("n", 0) : 0, gm = d.getInt("gm", 150), gs = d.getInt("gs", 3);
    RemoteViews v = new RemoteViews(c.getPackageName(), R.layout.widget);
    // latar: 0 pekat, 1 separa lutsinar, 2 lutsinar
    int t = Math.max(0, Math.min(2, d.getInt("t", 1))), kelabu = t == 0 ? 0xFFB9A698 : 0xFFE3D8CF;
    latar(v, R.id.root, t, R.drawable.bg, R.drawable.bg_s, R.drawable.bg_t);
    latar(v, R.id.kad1, t, R.drawable.card, R.drawable.card_s, R.drawable.card_t);
    latar(v, R.id.kad2, t, R.drawable.card, R.drawable.card_s, R.drawable.card_t);
    latar(v, R.id.timbang, t, R.drawable.btn2, R.drawable.btn2_s, R.drawable.btn2_t);
    v.setTextColor(R.id.last, kelabu);
    // widget pendek: sembunyikan titik hari dahulu, kemudian tajuk
    v.setViewVisibility(R.id.hari, hari ? View.VISIBLE : View.GONE);
    v.setViewVisibility(R.id.tajuk, tajuk ? View.VISIBLE : View.GONE);
    int hariIni = (Calendar.getInstance().get(Calendar.DAY_OF_WEEK) + 5) % 7, lagi = 7 - hariIni;
    String baki = m < gm ? "Lagi " + (gm - m) + " min" : n < gs ? "Lagi " + (gs - n) + " sesi" : null;
    v.setTextViewText(R.id.baki, !ada ? "Belum ada data" : baki == null ? "Matlamat tercapai ✓" : baki + " · " + (lagi == 1 ? "hari akhir" : lagi + " hari"));
    v.setTextColor(R.id.baki, ada && baki == null ? 0xFF58C98A : kelabu);

    v.setImageViewBitmap(R.id.rings, rings((float) m / gm, (float) n / gs));
    v.setContentDescription(R.id.rings, m + " daripada " + gm + " minit, " + n + " daripada " + gs + " sesi minggu ini");
    v.setTextViewText(R.id.min, kecil("" + m, " min", kelabu));
    v.setViewVisibility(R.id.sesi, kemas ? View.GONE : View.VISIBLE); // gelang hijau masih menunjukkan sesi
    v.setTextViewText(R.id.sesi, kecil("" + n, "/" + gs + " sesi", kelabu));

    float[] b = berat(d.getString("b", ""));
    String l = !ada ? "Belum ada data" : last(d.getLong("l", 0)), p = d.getString("p", "");
    if (b.length > 0) {
      float k = b[b.length - 1]; int z = b.length > 1 ? Math.round((k - b[b.length - 2]) * 10) : 0;
      v.setTextViewText(R.id.berat, kecil(String.format(Locale.US, "%.1f", k), " kg" + (z == 0 ? "" : String.format(Locale.US, " %s%.1f", z > 0 ? "▲" : "▼", Math.abs(z) / 10f)), kelabu));
      v.setViewVisibility(R.id.last, kemas || b.length > 1 ? View.GONE : View.VISIBLE);
      v.setViewVisibility(R.id.graf, !kemas && b.length > 1 ? View.VISIBLE : View.GONE);
      if (!kemas && b.length > 1) v.setImageViewBitmap(R.id.graf, graf(b, (w - 38) / 2 - 16, h - 24 - 54 - 16 - 27 - (tajuk ? 28 : 0) - (hari ? 32 : 0)));
    } else { v.setTextViewText(R.id.berat, p.isEmpty() ? "Treadmill" : p); v.setViewVisibility(R.id.graf, View.GONE); v.setViewVisibility(R.id.last, kemas ? View.GONE : View.VISIBLE); }
    v.setTextViewTextSize(R.id.berat, TypedValue.COMPLEX_UNIT_DIP, b.length > 0 ? 19 : 15);
    v.setTextViewText(R.id.last, l);

    int bit = ini ? d.getInt("d", 0) : 0;
    for (int i = 0; i < 7; i++) {
      boolean siap = (bit >> i & 1) == 1, kini = i == hariIni;
      if (siap) latar(v, HARI[i], 0, R.drawable.d1, 0, 0);
      else if (kini) latar(v, HARI[i], t, R.drawable.d2, R.drawable.d2_s, R.drawable.d2_t);
      else latar(v, HARI[i], t, R.drawable.d0, R.drawable.d0_s, R.drawable.d0_t);
      v.setTextColor(HARI[i], siap ? 0xFF1C1411 : kini ? 0xFFF4EBE3 : kelabu);
      v.setContentDescription(HARI[i], NAMA[i] + (siap ? ", sudah bersenam" : ", tiada aktiviti"));
    }
    v.setOnClickPendingIntent(R.id.mula, open(c, 1, "#aktiviti"));
    v.setOnClickPendingIntent(R.id.root, open(c, 2, "#app"));
    v.setOnClickPendingIntent(R.id.timbang, open(c, 3, "#timbang"));
    return v;
  }
  static void latar(RemoteViews v, int id, int t, int... r) { v.setInt(id, "setBackgroundResource", r[t]); }
  static final String[] NAMA = {"Isnin", "Selasa", "Rabu", "Khamis", "Jumaat", "Sabtu", "Ahad"};

  /** Nombor besar diikuti unit kecil kelabu. */
  static CharSequence kecil(String besar, String unit, int kelabu) {
    SpannableString s = new SpannableString(besar + unit); int i = besar.length(), j = s.length();
    s.setSpan(new RelativeSizeSpan(.63f), i, j, 0); s.setSpan(new ForegroundColorSpan(kelabu), i, j, 0);
    return s;
  }
  static float[] berat(String s) {
    if (s.isEmpty()) return new float[0];
    String[] a = s.split(","); float[] r = new float[a.length];
    for (int i = 0; i < a.length; i++) r[i] = Float.parseFloat(a[i]);
    return r;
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

  static Bitmap rings(float a, float b) {
    Bitmap q = Bitmap.createBitmap(224, 224, Bitmap.Config.ARGB_8888); Canvas g = new Canvas(q);
    ring(g, 98, a, 0xFFFF8A2B, 0xFF3D2818); ring(g, 64, b, 0xFF58C98A, 0xFF1F3A2B);
    return q;
  }
  static void ring(Canvas g, float j, float f, int col, int alas) {
    Paint p = new Paint(Paint.ANTI_ALIAS_FLAG); p.setStyle(Paint.Style.STROKE); p.setStrokeWidth(25); p.setStrokeCap(Paint.Cap.ROUND);
    RectF r = new RectF(112 - j, 112 - j, 112 + j, 112 + j);
    p.setColor(alas); g.drawOval(r, p);
    if (f > 0) { p.setColor(col); g.drawArc(r, -90, Math.min(1, f) * 360, false, p); }
  }
  /** Dilukis pada saiz sebenar (3 px = 1 dp) supaya garisan tidak herot. */
  static Bitmap graf(float[] b, int w, int h) {
    int W = Math.max(40, w) * 3, H = Math.max(20, h) * 3; float lo = b[0], hi = b[0]; for (float x : b) { lo = Math.min(lo, x); hi = Math.max(hi, x); }
    float sp = hi - lo; Bitmap q = Bitmap.createBitmap(W, H, Bitmap.Config.ARGB_8888); Canvas g = new Canvas(q); Path t = new Path(); float px = 0, py = 0;
    for (int i = 0; i < b.length; i++) {
      float x = 15 + (float) i / (b.length - 1) * (W - 30), y = sp < .05f ? H / 2f : H - 18 - (b[i] - lo) / sp * (H - 33), m = (px + x) / 2;
      if (i == 0) t.moveTo(x, y); else t.cubicTo(m, py, m, y, x, y);
      px = x; py = y;
    }
    Paint p = new Paint(Paint.ANTI_ALIAS_FLAG); Path k = new Path(t); k.lineTo(px, H); k.lineTo(15, H); k.close(); p.setColor(0x245CB8FF); g.drawPath(k, p);
    p.setColor(0xFF5CB8FF); p.setStyle(Paint.Style.STROKE); p.setStrokeWidth(7.5f); p.setStrokeCap(Paint.Cap.ROUND); g.drawPath(t, p);
    p.setStyle(Paint.Style.FILL); g.drawCircle(px, py, 12, p);
    return q;
  }
}
