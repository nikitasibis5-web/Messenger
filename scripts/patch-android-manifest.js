// Pigeon Mail 1.14.0 Android startup configuration
const fs = require('node:fs');
const manifest = 'android/app/src/main/AndroidManifest.xml';
let xml = fs.readFileSync(manifest, 'utf8');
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
  if (!xml.includes('android:name="' + permission + '"')) xml = xml.replace('<application', tag + '\n    <application');
}
fs.writeFileSync(manifest, xml);

// Google Play's 2026 submission requirement: Android 16 / API 36.
const variables = 'android/variables.gradle';
if (fs.existsSync(variables)) {
  let gradle = fs.readFileSync(variables, 'utf8');
  gradle = gradle.replace(/compileSdkVersion\s*=\s*\d+/, 'compileSdkVersion = 36');
  gradle = gradle.replace(/targetSdkVersion\s*=\s*\d+/, 'targetSdkVersion = 36');
  fs.writeFileSync(variables, gradle);
}
const appGradle = 'android/app/build.gradle';
if (fs.existsSync(appGradle)) {
  let gradle = fs.readFileSync(appGradle, 'utf8');
  gradle = gradle.replace(/versionCode\s+\d+/, 'versionCode 14');
  gradle = gradle.replace(/versionName\s+"[^"]+"/, 'versionName "1.14.0"');
  fs.writeFileSync(appGradle, gradle);
}
