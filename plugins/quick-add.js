// Ajout express sur Android : un widget « Dépense », et le même raccourci par appui long sur l'icône. Les deux ouvrent beaver://add.
const { AndroidConfig, withAndroidManifest, withDangerousMod } = require('expo/config-plugins');
const fs = require('node:fs'), path = require('node:path');

const FILES = pkg => ({
  'xml/shortcuts.xml': `<shortcuts xmlns:android="http://schemas.android.com/apk/res/android">
  <shortcut android:shortcutId="add_expense" android:enabled="true" android:icon="@drawable/shortcut_add" android:shortcutShortLabel="@string/shortcut_add" android:shortcutLongLabel="@string/shortcut_add_long">
    <intent android:action="android.intent.action.VIEW" android:targetPackage="${pkg}" android:targetClass="${pkg}.MainActivity" android:data="beaver://add" />
  </shortcut>
</shortcuts>
`,
  'drawable/shortcut_add.xml': `<vector xmlns:android="http://schemas.android.com/apk/res/android" android:width="48dp" android:height="48dp" android:viewportWidth="48" android:viewportHeight="48">
  <path android:fillColor="#1d4a2c" android:pathData="M24,2a22,22 0,1 0,0.01 0z" />
  <path android:fillColor="#ffffff" android:pathData="M22,13h4v9h9v4h-9v9h-4v-9h-9v-4h9z" />
</vector>
`,
  'drawable/widget_plus.xml': `<vector xmlns:android="http://schemas.android.com/apk/res/android" android:width="24dp" android:height="24dp" android:viewportWidth="24" android:viewportHeight="24">
  <path android:fillColor="#1d4a2c" android:pathData="M12,0a12,12 0,1 0,0.01 0z" />
  <path android:fillColor="#ffffff" android:pathData="M10.8,6h2.4v4.8h4.8v2.4h-4.8v4.8h-2.4v-4.8h-4.8v-2.4h4.8z" />
</vector>
`,
  'drawable/widget_back.xml': `<shape xmlns:android="http://schemas.android.com/apk/res/android" android:shape="rectangle">
  <solid android:color="#cfe5df" />
  <corners android:radius="22dp" />
</shape>
`,
  'layout/widget_add.xml': `<LinearLayout xmlns:android="http://schemas.android.com/apk/res/android" android:id="@+id/widget_add" android:layout_width="match_parent" android:layout_height="match_parent" android:orientation="horizontal" android:gravity="center" android:paddingLeft="12dp" android:paddingRight="12dp" android:background="@drawable/widget_back" android:contentDescription="@string/shortcut_add_long">
  <ImageView android:layout_width="32dp" android:layout_height="32dp" android:src="@drawable/widget_plus" android:importantForAccessibility="no" />
  <TextView android:layout_width="wrap_content" android:layout_height="wrap_content" android:layout_marginLeft="10dp" android:text="@string/shortcut_add" android:textColor="#1d4a2c" android:textSize="17sp" android:textStyle="bold" android:maxLines="1" android:ellipsize="end" />
</LinearLayout>
`,
  'xml/widget_add.xml': `<appwidget-provider xmlns:android="http://schemas.android.com/apk/res/android" android:minWidth="110dp" android:minHeight="40dp" android:targetCellWidth="2" android:targetCellHeight="1" android:resizeMode="horizontal|vertical" android:updatePeriodMillis="0" android:initialLayout="@layout/widget_add" android:previewLayout="@layout/widget_add" android:previewImage="@drawable/shortcut_add" android:description="@string/shortcut_add_long" android:widgetCategory="home_screen" />
`,
  'values/shortcut.xml': '<resources>\n  <string name="shortcut_add">Expense</string>\n  <string name="shortcut_add_long">Add an expense</string>\n</resources>\n',
  'values-fr/shortcut.xml': '<resources>\n  <string name="shortcut_add">Dépense</string>\n  <string name="shortcut_add_long">Ajouter une dépense</string>\n</resources>\n',
});

const KOTLIN = pkg => `package ${pkg}

import android.app.PendingIntent
import android.appwidget.AppWidgetManager
import android.appwidget.AppWidgetProvider
import android.content.Context
import android.content.Intent
import android.net.Uri
import android.widget.RemoteViews

class AddWidget : AppWidgetProvider() {
  override fun onUpdate(context: Context, manager: AppWidgetManager, ids: IntArray) {
    val open = Intent(Intent.ACTION_VIEW, Uri.parse("beaver://add"), context, MainActivity::class.java)
    val views = RemoteViews(context.packageName, R.layout.widget_add)
    views.setOnClickPendingIntent(R.id.widget_add, PendingIntent.getActivity(context, 0, open, PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE))
    manager.updateAppWidget(ids, views)
  }
}
`;

module.exports = config => withDangerousMod(withAndroidManifest(config, c => {
  const main = AndroidConfig.Manifest.getMainActivityOrThrow(c.modResults), name = 'android.app.shortcuts';
  main['meta-data'] = [...(main['meta-data'] ?? []).filter(m => m.$['android:name'] !== name), { $: { 'android:name': name, 'android:resource': '@xml/shortcuts' } }];
  const app = AndroidConfig.Manifest.getMainApplicationOrThrow(c.modResults);
  app.receiver = [...(app.receiver ?? []).filter(r => r.$['android:name'] !== '.AddWidget'), {
    $: { 'android:name': '.AddWidget', 'android:exported': 'false', 'android:label': '@string/shortcut_add_long' },
    'intent-filter': [{ action: [{ $: { 'android:name': 'android.appwidget.action.APPWIDGET_UPDATE' } }] }],
    'meta-data': [{ $: { 'android:name': 'android.appwidget.provider', 'android:resource': '@xml/widget_add' } }],
  }];
  return c;
}), ['android', c => {
  const main = path.join(c.modRequest.platformProjectRoot, 'app/src/main'), res = path.join(main, 'res'), pkg = c.android.package;
  fs.writeFileSync(path.join(main, 'java', ...pkg.split('.'), 'AddWidget.kt'), KOTLIN(pkg));
  for (const [file, text] of Object.entries(FILES(pkg))) { fs.mkdirSync(path.dirname(path.join(res, file)), { recursive: true }); fs.writeFileSync(path.join(res, file), text); }
  return c;
}]);
