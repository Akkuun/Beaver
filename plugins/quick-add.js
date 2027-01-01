// Ajout express sur Android : le widget, et un raccourci « Dépense » par appui long sur l'icône. Les deux ouvrent beaver://add.
// Le widget reprend l'écran du mois : le ciel, le lieu du mois, le castor et l'eau. Il n'a pas accès au compte : il dessine widget.json, que l'app écrit quand elle est ouverte (`widgetData`).
const { AndroidConfig, withAndroidManifest, withDangerousMod, withMainActivity } = require('expo/config-plugins');
const fs = require('node:fs'), path = require('node:path');

const NS = 'xmlns:android="http://schemas.android.com/apk/res/android"';
/** Écrit une balise : les attributs sans préfixe reçoivent `android:`, et `w` et `h` donnent la taille. */
const tag = (name, { w, h, ...attrs }, ...inside) => {
  const all = { ...(w !== undefined && { layout_width: w }), ...(h !== undefined && { layout_height: h }), ...attrs };
  const text = Object.entries(all).filter(([, v]) => v !== undefined).map(([k, v]) => ` android:${k}="${v}"`).join('');
  return `<${name}${text}${inside.length ? `>${inside.flat().filter(Boolean).join('')}</${name}>` : ' />'}`;
};
const root = xml => xml.replace(/^<[\w-]+/, m => `${m} ${NS}`) + '\n';
const vector = (w, h, vw, vh, ...inside) => root(tag('vector', { width: `${w}dp`, height: `${h}dp`, viewportWidth: vw, viewportHeight: vh }, ...inside));
const fill = (color, d) => tag('path', { fillColor: color, pathData: d });
const oval = (color, x, y, rx, ry = rx) => fill(color, `M${x - rx},${y}a${rx},${ry} 0,1 0,${2 * rx} 0a${rx},${ry} 0,1 0,${-2 * rx} 0z`);
const shape = (color, corners, kind = 'rectangle') => tag('shape', { shape: kind }, tag('solid', { color }), corners && tag('corners', corners));

const FULL = 'match_parent', FIT = 'wrap_content', DEEP = '#1d4a2c', WATER = '#17606a', LINE = '#4b98a0', SKY = '#d1e5e7';
const PLUS = 'M10.6,4h2.8v6.6h6.6v2.8h-6.6v6.6h-2.8v-6.6h-6.6v-2.8h6.6z';
const image = (id, src, w, h, more = {}) => tag('ImageView', { id: id ? `@+id/${id}` : undefined, w, h, src: src ? `@drawable/${src}` : undefined, importantForAccessibility: id && !src ? undefined : 'no', ...more });
const stretch = (id, src, tint, more = {}) => image(id, src, FULL, FULL, { scaleType: 'fitXY', tint, ...more });
/** Un texte. Les widgets refusent les polices de l'app : AddWidget.kt le dessine donc en Onest, dans une image. `sample` : l'aperçu du choix de widget, en police du téléphone. */
const words = (id, size, color, sample, more = {}) => (sample
  ? tag('TextView', { w: FIT, h: FIT, text: sample, textSize: `${size}sp`, textColor: color, textStyle: 'bold', maxLines: 1, includeFontPadding: 'false', ...more })
  : image(id, '', FIT, FIT, { adjustViewBounds: 'true', scaleType: 'fitStart', ...more }));

/** Le ciel, les collines, le lieu du mois et le castor. `water` : la hauteur d'eau, en bas. */
const scene = (water, art, castor, sun, ...text) => [
  stretch('widget_sky', 'widget_round', SKY),
  tag('LinearLayout', { w: FULL, h: FULL, orientation: 'vertical' },
    tag('FrameLayout', { w: FULL, h: '0dp', layout_weight: 1 },
      image('widget_sun', 'widget_sun', '26dp', '26dp', { layout_gravity: 'top|end', layout_marginTop: '14dp', layout_marginRight: sun }),
      image('widget_far', 'widget_hills', FULL, '42dp', { layout_gravity: 'bottom', scaleType: 'fitXY', tint: '#d4e6e0' }),
      art && image('widget_art', 'widget_m12_day', '348dp', '108dp', { layout_gravity: 'bottom|end', layout_marginRight: '-62dp' }),
      art && image('widget_haze', 'widget_haze', '240dp', FULL, { scaleType: 'fitXY', tint: SKY }),
      image('', 'widget_castor', '74dp', '40dp', { layout_gravity: 'bottom|end', layout_marginRight: castor, layout_marginBottom: '-9dp' })),
    tag('FrameLayout', { w: FULL, h: water },
      stretch('widget_water', 'widget_water', WATER),
      image('widget_line', 'widget_square', FULL, '3dp', { scaleType: 'fitXY', tint: LINE }))),
  ...text,
];
const shell = (id, ...inside) => root(tag('FrameLayout', { id: `@+id/${id}`, w: FULL, h: FULL }, ...inside));
const button = (id, more, ...inside) => tag('FrameLayout', { id: `@+id/${id}`, h: '46dp', ...more }, ...inside);
const full = sample => shell('widget_root', ...scene('66dp', true, '104dp', '26dp',
  tag('LinearLayout', { w: FULL, h: FULL, orientation: 'vertical', paddingLeft: '16dp', paddingRight: '16dp', paddingTop: '9dp', layout_marginBottom: '66dp' },
    words('widget_month', 13, DEEP, sample && '@string/widget_month'),
    words('widget_who', 14, DEEP, sample && '@string/widget_who', { layout_marginTop: '1dp' }),
    words('widget_title', 29, DEEP, sample && '@string/widget_title'),
    !sample && words('widget_note', 12, DEEP)),
  tag('LinearLayout', { w: FULL, h: '46dp', layout_gravity: 'bottom', layout_marginBottom: '9dp', paddingLeft: '12dp', paddingRight: '12dp', orientation: 'horizontal' },
    [1, 2, 3].map(n => button(`widget_log${n}`, { w: '0dp', layout_weight: 1, layout_marginRight: '8dp', background: '@drawable/widget_log', paddingLeft: '10dp', paddingRight: '22dp', visibility: sample && n === 3 ? 'gone' : undefined },
      words(`widget_log${n}_text`, 13, '#ffffff', sample && `@string/widget_usual${n}`, { layout_gravity: 'center' }))),
    button('widget_add', { w: '0dp', layout_weight: 1.35, background: '@drawable/widget_button', contentDescription: '@string/shortcut_add_long' },
      tag('LinearLayout', { w: FULL, h: FULL, orientation: 'horizontal', gravity: 'center', paddingLeft: '6dp', paddingRight: '8dp' },
        image('widget_plus', 'widget_plus', '18dp', '18dp', { tint: DEEP }), words('widget_label', 14, DEEP, sample && '@string/shortcut_add', { layout_marginLeft: '5dp' }))))));
const DISC = size => [stretch('widget_disc', 'widget_button', DEEP), image('widget_plus', 'widget_plus', size, size, { layout_gravity: 'center', tint: '#ffffff' })];

const LAYOUTS = {
  // Le mois et les dépenses habituelles : grand widget, puis son aperçu.
  widget_full: full(false), widget_preview: full(true),
  // Une ligne de haut : qui doit combien.
  widget_line: shell('widget_root', ...scene('13dp', false, '70dp', '78dp',
    tag('LinearLayout', { w: FULL, h: FULL, orientation: 'horizontal', gravity: 'center_vertical', paddingLeft: '16dp', paddingRight: '10dp', paddingBottom: '8dp' },
      tag('LinearLayout', { w: '0dp', h: FIT, layout_weight: 1, orientation: 'vertical' }, words('widget_who', 13, DEEP), words('widget_title', 23, DEEP)),
      button('widget_add', { w: '48dp', h: '48dp', layout_marginLeft: '8dp', contentDescription: '@string/shortcut_add_long' }, ...DISC('24dp'))))),
  // Trop petit, ou personne de connecté : le bouton seul.
  widget_add: shell('widget_add', ...scene('13dp', false, '14dp', '18dp',
    tag('LinearLayout', { w: FULL, h: FULL, orientation: 'horizontal', gravity: 'center_vertical', paddingLeft: '12dp', paddingRight: '12dp', paddingBottom: '8dp' },
      tag('FrameLayout', { w: '34dp', h: '34dp' }, ...DISC('20dp')), words('widget_label', 16, DEEP, '', { layout_marginLeft: '9dp' })))),
};

const TEXTS = {
  values: { shortcut_add: 'Expense', shortcut_add_long: 'Add an expense', widget_name: 'The month and expenses', widget_about: 'Who owes what this month, and your usual expenses in one tap', widget_month: 'December', widget_who: 'Alex owes Camille', widget_title: '€541.65', widget_usual1: 'Groceries', widget_usual2: 'Cinema', widget_usual3: 'Train' },
  'values-fr': { shortcut_add: 'Dépense', shortcut_add_long: 'Ajouter une dépense', widget_name: 'Le mois et les dépenses', widget_about: 'Qui doit quoi ce mois-ci, et tes dépenses habituelles en un geste', widget_month: 'Décembre', widget_who: 'Alex doit à Camille', widget_title: '541,65 €', widget_usual1: 'Courses', widget_usual2: 'Ciné', widget_usual3: 'Train' },
};

const FILES = pkg => ({
  'xml/shortcuts.xml': `<shortcuts ${NS}>
  <shortcut android:shortcutId="add_expense" android:enabled="true" android:icon="@drawable/shortcut_add" android:shortcutShortLabel="@string/shortcut_add" android:shortcutLongLabel="@string/shortcut_add_long">
    <intent android:action="android.intent.action.VIEW" android:targetPackage="${pkg}" android:targetClass="${pkg}.MainActivity" android:data="beaver://add" />
  </shortcut>
</shortcuts>
`,
  'drawable/shortcut_add.xml': vector(48, 48, 48, 48, fill(DEEP, 'M24,2a22,22 0,1 0,0.01 0z'), fill('#ffffff', 'M22,13h4v9h9v4h-9v9h-4v-9h-9v-4h9z')),
  'xml/widget_add.xml': root(tag('appwidget-provider', { minWidth: '250dp', minHeight: '110dp', minResizeWidth: '110dp', minResizeHeight: '40dp', targetCellWidth: 4, targetCellHeight: 2, resizeMode: 'horizontal|vertical', updatePeriodMillis: 0, initialLayout: '@layout/widget_add', previewLayout: '@layout/widget_preview', previewImage: '@drawable/shortcut_add', description: '@string/widget_about', widgetCategory: 'home_screen' })),
  'drawable/widget_round.xml': root(shape('#ffffff', { radius: '24dp' })),
  'drawable/widget_square.xml': root(shape('#ffffff')),
  'drawable/widget_water.xml': root(shape('#ffffff', { bottomLeftRadius: '24dp', bottomRightRadius: '24dp' })),
  'drawable/widget_button.xml': root(shape('#ffffff', { radius: '14dp' })),
  'drawable/widget_plus.xml': vector(24, 24, 24, 24, fill('#ffffff', PLUS)),
  // Un voile de ciel derrière le montant, comme dans l'app.
  'drawable/widget_haze.xml': root(tag('shape', { shape: 'rectangle' }, tag('gradient', { startColor: '#f0ffffff', centerColor: '#d9ffffff', endColor: '#00ffffff', centerX: 0.7 }), tag('corners', { topLeftRadius: '24dp' }))),
  // Un rondin : l'écorce, son ombre, puis la coupe à droite.
  'drawable/widget_log.xml': root(tag('layer-list', {},
    tag('item', {}, shape('#6d3d19', { radius: '23dp' })), tag('item', { bottom: '13dp' }, shape('#8a4f22', { topLeftRadius: '23dp', topRightRadius: '23dp', bottomLeftRadius: '12dp' })),
    tag('item', { width: '20dp', gravity: 'end|fill_vertical' }, shape('#f0c890', undefined, 'oval')),
    tag('item', { width: '10dp', gravity: 'end|fill_vertical', right: '5dp', top: '12dp', bottom: '12dp' }, tag('shape', { shape: 'oval' }, tag('stroke', { width: '1.6dp', color: '#9a5b2a' }))))),
  'drawable/widget_hills.xml': vector(510, 100, 510, 100, fill('#ffffff', 'M0 100V60C40 40 90 24 150 30S250 66 320 60S400 34 440 48S482 74 510 60V100z')),
  'drawable/widget_sun.xml': vector(26, 26, 26, 26, oval('#fff6da', 13, 13, 13)),
  'drawable/widget_moon.xml': vector(26, 26, 44, 44, tag('group', { translateX: -232, translateY: -144 }, fill('#f6ecd0', 'M254 146a20 20 0 1 0 20 25a17 17 0 0 1-20-25z'))),
  // Le castor de src/hut.tsx.
  'drawable/widget_castor.xml': vector(74, 40, 160, 86, tag('group', { translateY: 22 },
    fill('#3b2418', 'M40 47C28 47 12 42 3 33c12-5 28-2 40 7z'), fill('#5f3b26', 'M30 48C42 24 78 16 100 30c3-15 20-22 32-13 9 3 15 9 13 16-2 6-9 8-17 9l-6 6z'), fill('#8a5a3a', 'M52 48c16-9 44-10 70 0z'),
    oval('#3b2418', 111, 16, 5.5), oval('#ffffff', 129, 24, 2.4), oval('#1b100a', 129.6, 24, 1.7), oval('#1b100a', 144, 28, 3.6, 3), tag('path', { strokeColor: '#c17c40', strokeWidth: 6, strokeLineCap: 'round', pathData: 'M118 43L157 32' }))),
  ...Object.fromEntries(Object.entries(LAYOUTS).map(([k, v]) => [`layout/${k}.xml`, v])),
  ...Object.fromEntries(Object.entries(TEXTS).map(([k, v]) => [`${k}/shortcut.xml`, `<resources>\n${Object.entries(v).map(([n, s]) => `  <string name="${n}">${s}</string>`).join('\n')}\n</resources>\n`])),
});

const MONTHS = Array.from({ length: 12 }, (_, i) => i + 1);
/** Les douze lieux, de jour et de nuit : les images de l'app, posées à la place que donne src/scenery.ts. */
function copyArt(project, res) {
  const places = fs.readFileSync(path.join(project, 'src/scenery.ts'), 'utf8');
  for (const dir of ['drawable', 'drawable-nodpi', 'font']) fs.mkdirSync(path.join(res, dir), { recursive: true });
  for (const m of MONTHS) for (const shade of ['day', 'night']) {
    const layers = ['mid', 'near'].map(layer => {
      const id = `m${m}_${shade}_0_${layer}`, at = places.match(new RegExp(`\\b${id}: \\[require\\([^)]*\\), ([\\d.]+), ([\\d.]+), ([\\d.]+), ([\\d.]+)\\]`));
      if (!at) throw new Error(`quick-add : ${id} est introuvable dans src/scenery.ts`);
      fs.copyFileSync(path.join(project, `assets/scenery/${id}.webp`), path.join(res, `drawable-nodpi/widget_${id}.webp`));
      const [x, y, w, h] = at.slice(1).map(Number);
      // PLACE_BOX fait 580 × 180 ; ici, 60 % de cette taille.
      const dp = n => `${Math.round(n * 60) / 100}dp`;
      return tag('item', { left: dp(x), top: dp(y), width: dp(w), height: dp(h), gravity: 'left|top', drawable: `@drawable/widget_${id}` });
    });
    fs.writeFileSync(path.join(res, `drawable/widget_m${m}_${shade}.xml`), root(tag('layer-list', {}, tag('item', {}, tag('shape', {}, tag('size', { width: '348dp', height: '108dp' }), tag('solid', { color: '#00000000' }))), layers)));
  }
  const onest = path.dirname(require.resolve('@expo-google-fonts/onest/package.json', { paths: [project] }));
  for (const [from, to] of [['600SemiBold/Onest_600SemiBold', 'onest_strong'], ['800ExtraBold/Onest_800ExtraBold', 'onest_title']]) fs.copyFileSync(path.join(onest, `${from}.ttf`), path.join(res, `font/${to}.ttf`));
}

const KOTLIN = pkg => `package ${pkg}

import android.app.PendingIntent
import android.appwidget.AppWidgetManager
import android.appwidget.AppWidgetProvider
import android.content.ComponentName
import android.content.Context
import android.content.Intent
import android.content.res.Configuration
import android.graphics.Bitmap
import android.graphics.Canvas
import android.graphics.Color
import android.graphics.Paint
import android.graphics.Typeface
import android.graphics.drawable.Icon
import android.net.Uri
import android.os.Build
import android.os.Bundle
import android.os.FileObserver
import android.text.TextPaint
import android.text.TextUtils
import android.util.SizeF
import android.view.View
import android.widget.RemoteViews
import java.io.File
import kotlin.math.ceil
import org.json.JSONObject

// Ce nom ne doit pas changer : les widgets déjà posés sur un écran d'accueil disparaîtraient.
class AddWidget : AppWidgetProvider() {
  override fun onUpdate(context: Context, manager: AppWidgetManager, ids: IntArray) = draw(context, manager, ids)
  override fun onAppWidgetOptionsChanged(context: Context, manager: AppWidgetManager, id: Int, options: Bundle) = draw(context, manager, intArrayOf(id))

  /** Du plus petit au plus grand : taille minimale en dp, mise en page, nombre de rondins, puis lignes de texte en plus (le mois, la note). */
  private class Look(val w: Float, val h: Float, val layout: Int, val logs: Int = 0, val lines: Int = 0)

  companion object {
    private const val FILE = "widget.json"
    private val DAY = intArrayOf(${MONTHS.map(m => `R.drawable.widget_m${m}_day`).join(', ')})
    private val NIGHT = intArrayOf(${MONTHS.map(m => `R.drawable.widget_m${m}_night`).join(', ')})
    private val LOGS = listOf(R.id.widget_log1 to R.id.widget_log1_text, R.id.widget_log2 to R.id.widget_log2_text, R.id.widget_log3 to R.id.widget_log3_text)
    private val LOOKS = listOf(Look(40f, 40f, R.layout.widget_add), Look(180f, 40f, R.layout.widget_line), Look(260f, 40f, R.layout.widget_line)) +
      listOf(130f, 160f, 190f).flatMapIndexed { lines, h -> listOf(180f, 260f, 340f, 420f).mapIndexed { logs, w -> Look(w, h, R.layout.widget_full, logs, lines) } }
    private var watcher: FileObserver? = null

    /** Redessine le widget dès que l'app écrit ou efface son fichier. */
    fun watch(context: Context) {
      if (watcher != null) return
      val app = context.applicationContext
      @Suppress("DEPRECATION") // l'autre constructeur demande Android 10
      watcher = object : FileObserver(app.filesDir.path, CLOSE_WRITE or DELETE) {
        override fun onEvent(event: Int, path: String?) {
          val manager = AppWidgetManager.getInstance(app)
          if (path == FILE && manager != null) draw(app, manager, manager.getAppWidgetIds(ComponentName(app, AddWidget::class.java)))
        }
      }.apply { startWatching() }
    }

    private fun draw(context: Context, manager: AppWidgetManager, ids: IntArray) {
      if (ids.isEmpty()) return
      val data = runCatching { JSONObject(File(context.filesDir, FILE).readText()) }.getOrNull()
      val looks = if (data == null) LOOKS.take(1) else LOOKS // personne de connecté : le bouton seul, à toutes les tailles
      val brush = Brush(context, data)
      if (Build.VERSION.SDK_INT >= 31) return manager.updateAppWidget(ids, RemoteViews(looks.associate { SizeF(it.w, it.h) to brush.build(it) }))
      val portrait = context.resources.configuration.orientation != Configuration.ORIENTATION_LANDSCAPE
      for (id in ids) {
        val o = manager.getAppWidgetOptions(id)
        val w = o.getInt(if (portrait) AppWidgetManager.OPTION_APPWIDGET_MIN_WIDTH else AppWidgetManager.OPTION_APPWIDGET_MAX_WIDTH)
        val h = o.getInt(if (portrait) AppWidgetManager.OPTION_APPWIDGET_MAX_HEIGHT else AppWidgetManager.OPTION_APPWIDGET_MIN_HEIGHT)
        manager.updateAppWidget(id, brush.build(looks.last { it === looks[0] || (it.w <= w && it.h <= h) }))
      }
    }
  }

  private class Brush(val context: Context, val data: JSONObject?) {
    private val metrics = context.resources.displayMetrics
    private val isNight = context.resources.configuration.uiMode and Configuration.UI_MODE_NIGHT_MASK == Configuration.UI_MODE_NIGHT_YES
    private val mode = data?.optString("mode")
    private val day = data?.getJSONObject(if (mode == "dark") "dark" else "light")
    private val night = data?.getJSONObject(if (mode == "light") "light" else "dark")
    private val strong by lazy { font(R.font.onest_strong) }
    private val title by lazy { font(R.font.onest_title) }
    private val drawn = HashMap<String, Bitmap>() // la même image sert à toutes les tailles du widget

    private fun font(id: Int) = if (Build.VERSION.SDK_INT >= 26) context.resources.getFont(id) else Typeface.DEFAULT_BOLD

    fun build(look: Look): RemoteViews {
      val v = RemoteViews(context.packageName, look.layout)
      val big = look.layout == R.layout.widget_full
      paint(v, look, big)
      v.setOnClickPendingIntent(R.id.widget_add, open("beaver://add"))
      if (look.layout != R.layout.widget_line) text(v, R.id.widget_label, data?.optString("add") ?: context.getString(R.string.shortcut_add), if (big) 14f else 16f, if (big) "deep" else "ink")
      if (data == null || look.layout == R.layout.widget_add) return v

      v.setOnClickPendingIntent(R.id.widget_root, open(null))
      text(v, R.id.widget_who, data.optString("who"), if (big) 14f else 13f, "ink")
      text(v, R.id.widget_title, data.optString("title"), if (big) 29f else 23f, "ink", true)
      if (!big) return v
      text(v, R.id.widget_month, if (look.lines > 0) data.optString("month") else "", 13f, "ink", true)
      text(v, R.id.widget_note, if (look.lines > 1) data.optString("note") else "", 12f, "ink")
      val usual = data.optJSONArray("usual")
      val count = minOf(look.logs, usual?.length() ?: 0)
      val room = (look.w - 24 - 8 * count) / (count + 1.35f) - 32 // la place d'un nom sur son rondin, en dp
      LOGS.forEachIndexed { i, (log, label) ->
        val u = if (i < count) usual?.optJSONObject(i) else null
        v.setViewVisibility(log, if (u == null) View.GONE else View.VISIBLE)
        if (u == null) return@forEachIndexed
        text(v, label, u.optString("label"), 13f, null, max = room)
        v.setContentDescription(log, u.optString("hint"))
        v.setOnClickPendingIntent(log, open(u.optString("link")))
      }
      return v
    }

    private fun paint(v: RemoteViews, look: Look, big: Boolean) {
      if (day == null || night == null) return // les couleurs de la mise en page : la forêt, de jour
      tint(v, R.id.widget_sky, "sky"); tint(v, R.id.widget_far, "far"); tint(v, R.id.widget_water, "water"); tint(v, R.id.widget_line, "line")
      picture(v, R.id.widget_sun) { if (it.getBoolean("night")) R.drawable.widget_moon else R.drawable.widget_sun }
      // Trop étroit, le lieu et le soleil passeraient sous le texte.
      val wide = look.w >= 260f || look.layout == R.layout.widget_add
      v.setViewVisibility(R.id.widget_sun, if (wide) View.VISIBLE else View.GONE)
      if (!big) { tint(v, R.id.widget_disc, "ink"); tint(v, R.id.widget_plus, "on"); return }
      tint(v, R.id.widget_plus, "deep"); tint(v, R.id.widget_haze, "sky")
      for (id in intArrayOf(R.id.widget_art, R.id.widget_haze)) v.setViewVisibility(id, if (wide) View.VISIBLE else View.GONE)
      val month = data!!.getInt("place") - 1
      if (wide) picture(v, R.id.widget_art) { if (it.getBoolean("night")) NIGHT[month] else DAY[month] }
    }

    // À partir d'Android 12, le lanceur passe lui-même du jour à la nuit avec le téléphone.
    private fun tint(v: RemoteViews, id: Int, color: String) {
      if (day == null || night == null) return
      val a = Color.parseColor(day.getString(color)); val b = Color.parseColor(night.getString(color))
      if (Build.VERSION.SDK_INT >= 31) v.setColorInt(id, "setColorFilter", a, b) else v.setInt(id, "setColorFilter", if (isNight) b else a)
    }
    private fun picture(v: RemoteViews, id: Int, of: (JSONObject) -> Int) {
      val a = of(day!!); val b = of(night!!)
      if (Build.VERSION.SDK_INT >= 31) v.setIcon(id, "setImageIcon", Icon.createWithResource(context, a), Icon.createWithResource(context, b)) else v.setImageViewResource(id, if (isNight) b else a)
    }

    /** Dessine un texte en Onest, lu par TalkBack comme un texte ordinaire. Un texte vide disparaît. \`color\` : nul pour du blanc. */
    private fun text(v: RemoteViews, id: Int, s: String, size: Float, color: String?, bold: Boolean = false, max: Float = 300f) {
      v.setViewVisibility(id, if (s.isEmpty()) View.GONE else View.VISIBLE)
      if (s.isEmpty()) return
      v.setImageViewBitmap(id, drawn.getOrPut("$size $bold $max $s") {
        val p = TextPaint(Paint.ANTI_ALIAS_FLAG)
        p.typeface = if (bold) title else strong
        p.textSize = size * metrics.density * context.resources.configuration.fontScale.coerceIn(0.85f, 1.3f)
        p.color = if (color == null) Color.WHITE else Color.parseColor("${DEEP}")
        val line = TextUtils.ellipsize(s, p, max * metrics.density, TextUtils.TruncateAt.END).toString()
        val f = p.fontMetrics
        Bitmap.createBitmap(ceil(p.measureText(line)).toInt().coerceAtLeast(1), ceil(f.descent - f.ascent).toInt(), Bitmap.Config.ARGB_8888).also { it.density = metrics.densityDpi; Canvas(it).drawText(line, 0f, -f.ascent, p) }
      })
      v.setContentDescription(id, s)
      if (color != null) tint(v, id, color)
    }

    /** Ouvre l'app, sur le formulaire si \`link\` est donné. */
    private fun open(link: String?): PendingIntent {
      val intent = if (link != null) Intent(Intent.ACTION_VIEW, Uri.parse(link), context, MainActivity::class.java) else context.packageManager.getLaunchIntentForPackage(context.packageName) ?: Intent(context, MainActivity::class.java)
      return PendingIntent.getActivity(context, 0, intent, PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE)
    }
  }
}
`;

// Si Android a fermé l'app en arrière-plan, le lien arrive avant qu'elle soit prête : MainActivity le garde pour Linking.getInitialURL().
const ACTIVITY = `
  override fun onNewIntent(intent: android.content.Intent) {
    setIntent(intent)
    super.onNewIntent(intent)
  }

  override fun onStart() {
    super.onStart()
    AddWidget.watch(this)
  }
`;
const withActivity = config => withMainActivity(config, c => {
  const start = /class MainActivity\s*:\s*ReactActivity\(\)\s*\{\r?\n/;
  if (c.modResults.contents.includes('AddWidget.watch')) return c;
  if (!start.test(c.modResults.contents)) throw new Error('quick-add : MainActivity a changé, le widget n’a pas pu être ajouté');
  c.modResults.contents = c.modResults.contents.replace(start, m => m + ACTIVITY);
  return c;
});

module.exports = config => withDangerousMod(withAndroidManifest(withActivity(config), c => {
  const main = AndroidConfig.Manifest.getMainActivityOrThrow(c.modResults), name = 'android.app.shortcuts';
  main['meta-data'] = [...(main['meta-data'] ?? []).filter(m => m.$['android:name'] !== name), { $: { 'android:name': name, 'android:resource': '@xml/shortcuts' } }];
  const app = AndroidConfig.Manifest.getMainApplicationOrThrow(c.modResults);
  app.receiver = [...(app.receiver ?? []).filter(r => r.$['android:name'] !== '.AddWidget'), {
    $: { 'android:name': '.AddWidget', 'android:exported': 'false', 'android:label': '@string/widget_name' },
    'intent-filter': [{ action: [{ $: { 'android:name': 'android.appwidget.action.APPWIDGET_UPDATE' } }] }],
    'meta-data': [{ $: { 'android:name': 'android.appwidget.provider', 'android:resource': '@xml/widget_add' } }],
  }];
  return c;
}), ['android', c => {
  const main = path.join(c.modRequest.platformProjectRoot, 'app/src/main'), res = path.join(main, 'res'), pkg = c.android.package;
  fs.writeFileSync(path.join(main, 'java', ...pkg.split('.'), 'AddWidget.kt'), KOTLIN(pkg));
  for (const [file, text] of Object.entries(FILES(pkg))) { fs.mkdirSync(path.dirname(path.join(res, file)), { recursive: true }); fs.writeFileSync(path.join(res, file), text); }
  copyArt(c.modRequest.projectRoot, res);
  return c;
}]);
