import { Capacitor } from '@capacitor/core';
import { LocalNotifications } from '@capacitor/local-notifications';
import { Browser } from '@capacitor/browser';
import { App } from '@capacitor/app';

const isNative = Capacitor.isNativePlatform();
const isAndroid = Capacitor.getPlatform() === 'android';
let channelReady = false;

async function ensureMessageChannel() {
  if (!isAndroid || channelReady) return;
  await LocalNotifications.createChannel({
    id: 'pigeon_mail_messages',
    name: 'Сообщения',
    description: 'Новые сообщения Pigeon Mail',
    importance: 5,
    visibility: 1
  });
  channelReady = true;
}

async function requestNotifications() {
  if (!isNative) return false;
  let permission = await LocalNotifications.checkPermissions();
  if (permission.display !== 'granted') {
    permission = await LocalNotifications.requestPermissions();
  }
  const granted = permission.display === 'granted';
  if (granted) await ensureMessageChannel();
  return granted;
}

async function showNotification(title, body) {
  if (!isNative) return false;
  const permission = await LocalNotifications.checkPermissions();
  if (permission.display !== 'granted') return false;
  await ensureMessageChannel();
  await LocalNotifications.schedule({
    notifications: [{
      id: Math.max(1, Date.now() % 2147483647),
      title: String(title || 'CyberForce'),
      body: String(body || 'Новое сообщение'),
      channelId: isAndroid ? 'pigeon_mail_messages' : undefined,
      schedule: { at: new Date(Date.now() + 300) },
      extra: { app: 'CyberForce' }
    }]
  });
  return true;
}

window.CyberForceNative = {
  isNative,
  requestNotifications,
  showNotification,
  async getAppInfo() {
    if (!isNative) return { version: '0.0.0', build: '0' };
    return await App.getInfo();
  },
  async openExternal(url) {
    if (!url || !/^https:\/\//.test(url)) throw new Error('Invalid external URL');
    if (isNative) return Browser.open({ url });
    window.open(url, '_blank', 'noopener');
  }
};
