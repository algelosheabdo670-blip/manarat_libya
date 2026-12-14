import { AlertSettings } from '../types';

export const ADHAN_AUDIO_URL = 'https://cdn.aladhan.com/audio/adhans/a1.mp3';

const ALERT_SETTINGS_KEY = 'manarat_alert_settings_v1';
const FIRED_LOG_KEY = 'manarat_alerts_fired_v1';

export const DEFAULT_ALERT_SETTINGS: AlertSettings = {
  prayerAlertsEnabled: true,
  adhanSoundEnabled: true,
  morningAdhkarEnabled: true,
  morningAdhkarTime: '06:30',
  eveningAdhkarEnabled: true,
  eveningAdhkarTime: '17:00',
};

export function loadAlertSettings(): AlertSettings {
  try {
    const raw = localStorage.getItem(ALERT_SETTINGS_KEY);
    if (!raw) return { ...DEFAULT_ALERT_SETTINGS };
    const parsed = JSON.parse(raw) as Partial<AlertSettings>;
    return { ...DEFAULT_ALERT_SETTINGS, ...parsed };
  } catch {
    return { ...DEFAULT_ALERT_SETTINGS };
  }
}

export function saveAlertSettings(settings: AlertSettings): void {
  try {
    localStorage.setItem(ALERT_SETTINGS_KEY, JSON.stringify(settings));
  } catch {
    // Ignore storage errors
  }
}

export function hasFiredAlertToday(alertKey: string, dateKey: string): boolean {
  try {
    const raw = localStorage.getItem(FIRED_LOG_KEY);
    if (!raw) return false;
    const map = JSON.parse(raw) as Record<string, string>;
    return map[alertKey] === dateKey;
  } catch {
    return false;
  }
}

export function markAlertFiredToday(alertKey: string, dateKey: string): void {
  try {
    const raw = localStorage.getItem(FIRED_LOG_KEY);
    const map = raw ? (JSON.parse(raw) as Record<string, string>) : {};
    map[alertKey] = dateKey;
    localStorage.setItem(FIRED_LOG_KEY, JSON.stringify(map));
  } catch {
    // Ignore
  }
}

export async function requestSystemNotificationPermission(): Promise<NotificationPermission | 'unsupported'> {
  if (typeof window === 'undefined' || !('Notification' in window)) {
    return 'unsupported';
  }
  if (Notification.permission === 'granted' || Notification.permission === 'denied') {
    return Notification.permission;
  }
  try {
    return await Notification.requestPermission();
  } catch {
    return Notification.permission;
  }
}

export async function dispatchSystemNotification(title: string, body: string, tag: string): Promise<boolean> {
  if (typeof window === 'undefined' || !('Notification' in window)) {
    return false;
  }
  if (Notification.permission !== 'granted') {
    const perm = await requestSystemNotificationPermission();
    if (perm !== 'granted') return false;
  }

  const options: NotificationOptions = {
    body,
    icon: '/icon-192.png',
    badge: '/icon-192.png',
    tag,
    dir: 'rtl',
    lang: 'ar',
  };

  try {
    if ('serviceWorker' in navigator) {
      const reg = await navigator.serviceWorker.ready;
      if (reg && typeof reg.showNotification === 'function') {
        await reg.showNotification(title, options);
        return true;
      }
    }
  } catch {
    // Fallback to Notification constructor below
  }

  try {
    new Notification(title, options);
    return true;
  } catch {
    return false;
  }
}
