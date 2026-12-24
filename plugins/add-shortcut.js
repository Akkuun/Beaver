// Raccourci Android : appui long sur l'icône de Beaver, puis « Dépense ». Il ouvre beaver://add.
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
  'values/shortcut.xml': '<resources>\n  <string name="shortcut_add">Expense</string>\n  <string name="shortcut_add_long">Add an expense</string>\n</resources>\n',
  'values-fr/shortcut.xml': '<resources>\n  <string name="shortcut_add">Dépense</string>\n  <string name="shortcut_add_long">Ajouter une dépense</string>\n</resources>\n',
});

module.exports = config => withDangerousMod(withAndroidManifest(config, c => {
  const main = AndroidConfig.Manifest.getMainActivityOrThrow(c.modResults), name = 'android.app.shortcuts';
  main['meta-data'] = [...(main['meta-data'] ?? []).filter(m => m.$['android:name'] !== name), { $: { 'android:name': name, 'android:resource': '@xml/shortcuts' } }];
  return c;
}), ['android', c => {
  const res = path.join(c.modRequest.platformProjectRoot, 'app/src/main/res');
  for (const [file, text] of Object.entries(FILES(c.android.package))) { fs.mkdirSync(path.dirname(path.join(res, file)), { recursive: true }); fs.writeFileSync(path.join(res, file), text); }
  return c;
}]);
