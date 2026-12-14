const fs = require('node:fs');
const file = 'android/app/src/main/AndroidManifest.xml';
let xml = fs.readFileSync(file, 'utf8');
const permissions = [
  'android.permission.INTERNET',
  'android.permission.ACCESS_NETWORK_STATE',
  'android.permission.POST_NOTIFICATIONS',
  'android.permission.CAMERA',
  'android.permission.RECORD_AUDIO',
  'android.permission.MODIFY_AUDIO_SETTINGS',
  'android.permission.VIBRATE'
];
for (const permission of permissions) {
  const tag = '<uses-permission android:name="' + permission + '" />';
  if (!xml.includes('android:name="' + permission + '"')) {
    xml = xml.replace('<application', tag + '\\n    <application');
  }
}
fs.writeFileSync(file, xml);
