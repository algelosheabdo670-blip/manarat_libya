import { CalculationMethod, Coordinates, Madhab, PrayerTimes } from 'adhan';
import { LibyanCity, PrayerCalcMethodId, PrayerDayData, PrayerKey, PrayerOffsets, PrayerTimings } from '../types';

export const PRAYER_LABELS: Record<PrayerKey, string> = {
  Fajr: 'الفجر',
  Dhuhr: 'الظهر',
  Asr: 'العصر',
  Maghrib: 'المغرب',
  Isha: 'العشاء',
};

export const PRAYER_ORDER: PrayerKey[] = ['Fajr', 'Dhuhr', 'Asr', 'Maghrib', 'Isha'];

export const DEFAULT_OFFSETS: PrayerOffsets = {
  Fajr: 0,
  Dhuhr: 0,
  Asr: 0,
  Maghrib: 0,
  Isha: 0,
};

const OFFSETS_KEY = 'manarat_prayer_offsets_v1';

export function loadPrayerOffsets(): PrayerOffsets {
  try {
    const raw = localStorage.getItem(OFFSETS_KEY);
    if (!raw) return { ...DEFAULT_OFFSETS };
    const parsed = JSON.parse(raw) as Partial<PrayerOffsets>;
    return {
      Fajr: Number(parsed.Fajr) || 0,
      Dhuhr: Number(parsed.Dhuhr) || 0,
      Asr: Number(parsed.Asr) || 0,
      Maghrib: Number(parsed.Maghrib) || 0,
      Isha: Number(parsed.Isha) || 0,
    };
  } catch {
    return { ...DEFAULT_OFFSETS };
  }
}

export function savePrayerOffsets(offsets: PrayerOffsets): void {
  try {
    localStorage.setItem(OFFSETS_KEY, JSON.stringify(offsets));
  } catch {
    // Ignore storage quota errors
  }
}

function sanitizeTimeStr(raw: string): string {
  const match = String(raw || '').match(/(\d{1,2}):(\d{2})/);
  if (!match) return '00:00';
  const hh = String(Number(match[1])).padStart(2, '0');
  const mm = String(Number(match[2])).padStart(2, '0');
  return `${hh}:${mm}`;
}

export function applyOffsetToTime(timeStr: string, offsetMinutes: number): string {
  const [h, m] = sanitizeTimeStr(timeStr).split(':').map(Number);
  const total = ((h * 60 + m + offsetMinutes) % 1440 + 1440) % 1440;
  const hh = String(Math.floor(total / 60)).padStart(2, '0');
  const mm = String(total % 60).padStart(2, '0');
  return `${hh}:${mm}`;
}

export function getAdjustedTimings(timings: PrayerTimings, offsets: PrayerOffsets): PrayerTimings {
  return {
    Fajr: applyOffsetToTime(timings.Fajr, offsets.Fajr),
    Sunrise: sanitizeTimeStr(timings.Sunrise),
    Dhuhr: applyOffsetToTime(timings.Dhuhr, offsets.Dhuhr),
    Asr: applyOffsetToTime(timings.Asr, offsets.Asr),
    Maghrib: applyOffsetToTime(timings.Maghrib, offsets.Maghrib),
    Isha: applyOffsetToTime(timings.Isha, offsets.Isha),
  };
}

export function formatFallbackHijri(date = new Date(), timeZone?: string): string {
  try {
    const formatter = new Intl.DateTimeFormat('ar-SA-u-ca-islamic-umalqura', {
      day: 'numeric',
      month: 'long',
      year: 'numeric',
      ...(timeZone ? { timeZone } : {}),
    });
    return `${formatter.format(date)} هـ`;
  } catch {
    return 'التقويم الهجري';
  }
}

function resolveAdhanParams(methodId: PrayerCalcMethodId | undefined) {
  const params = (() => {
    switch (methodId) {
      case 'umm_al_qura':
        return CalculationMethod.UmmAlQura();
      case 'gulf':
        return CalculationMethod.Qatar();
      case 'mwl':
        return CalculationMethod.MuslimWorldLeague();
      case 'egyptian':
      default:
        return CalculationMethod.Egyptian();
    }
  })();
  params.madhab = Madhab.Shafi;
  return params;
}

function formatDateTimeInZone(date: Date, timeZone: string): string {
  try {
    const parts = new Intl.DateTimeFormat('en-GB', {
      timeZone,
      hour: '2-digit',
      minute: '2-digit',
      hour12: false,
    }).formatToParts(date);
    const hour = parts.find((p) => p.type === 'hour')?.value || '00';
    const minute = parts.find((p) => p.type === 'minute')?.value || '00';
    return `${hour === '24' ? '00' : hour}:${minute}`;
  } catch {
    return `${String(date.getHours()).padStart(2, '0')}:${String(date.getMinutes()).padStart(2, '0')}`;
  }
}

export function calculateOfflinePrayerDay(city: LibyanCity, date = new Date()): PrayerDayData {
  const coordinates = new Coordinates(city.lat, city.lng);
  const params = resolveAdhanParams(city.calcMethod);
  const prayerTimes = new PrayerTimes(coordinates, date, params);
  const tz = city.timeZone || 'Africa/Tripoli';

  const weekdayAr = new Intl.DateTimeFormat('ar-LY', {
    weekday: 'long',
    timeZone: tz,
  }).format(date);

  const gregorianFormatted = new Intl.DateTimeFormat('ar-LY', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
    timeZone: tz,
  }).format(date);

  return {
    timings: {
      Fajr: formatDateTimeInZone(prayerTimes.fajr, tz),
      Sunrise: formatDateTimeInZone(prayerTimes.sunrise, tz),
      Dhuhr: formatDateTimeInZone(prayerTimes.dhuhr, tz),
      Asr: formatDateTimeInZone(prayerTimes.asr, tz),
      Maghrib: formatDateTimeInZone(prayerTimes.maghrib, tz),
      Isha: formatDateTimeInZone(prayerTimes.isha, tz),
    },
    hijriFormatted: formatFallbackHijri(date, tz),
    gregorianFormatted,
    weekdayAr,
    source: 'adhan',
  };
}

export async function fetchPrayerTimesForCity(city: LibyanCity): Promise<PrayerDayData> {
  // 100% deterministic offline astronomical calculation via Adhan library
  return calculateOfflinePrayerDay(city, new Date());
}

export function getCityClockTimeParts(
  now: Date,
  timeZone?: string
): { hour: number; minute: number; second: number; hhmm: string } {
  if (!timeZone) {
    const h = now.getHours();
    const m = now.getMinutes();
    const s = now.getSeconds();
    return {
      hour: h,
      minute: m,
      second: s,
      hhmm: `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`,
    };
  }

  try {
    const parts = new Intl.DateTimeFormat('en-GB', {
      timeZone,
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit',
      hour12: false,
    }).formatToParts(now);
    const rawH = Number(parts.find((p) => p.type === 'hour')?.value || 0);
    const h = rawH === 24 ? 0 : rawH;
    const m = Number(parts.find((p) => p.type === 'minute')?.value || 0);
    const s = Number(parts.find((p) => p.type === 'second')?.value || 0);
    return {
      hour: h,
      minute: m,
      second: s,
      hhmm: `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`,
    };
  } catch {
    const h = now.getHours();
    const m = now.getMinutes();
    const s = now.getSeconds();
    return {
      hour: h,
      minute: m,
      second: s,
      hhmm: `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`,
    };
  }
}

export function getNextPrayerCountdown(
  timings: PrayerTimings,
  now = new Date(),
  timeZone?: string
): {
  nextPrayer: PrayerKey;
  nextLabel: string;
  nextTime: string;
  countdown: string;
  secondsRemaining: number;
} {
  const { hour, minute, second } = getCityClockTimeParts(now, timeZone);
  const currentSec = hour * 3600 + minute * 60 + second;

  for (const key of PRAYER_ORDER) {
    const [h, m] = timings[key].split(':').map(Number);
    const prayerSec = h * 3600 + m * 60;
    if (prayerSec > currentSec) {
      const diff = prayerSec - currentSec;
      const hh = String(Math.floor(diff / 3600)).padStart(2, '0');
      const mm = String(Math.floor((diff % 3600) / 60)).padStart(2, '0');
      const ss = String(diff % 60).padStart(2, '0');
      return {
        nextPrayer: key,
        nextLabel: PRAYER_LABELS[key],
        nextTime: timings[key],
        countdown: `${hh}:${mm}:${ss}`,
        secondsRemaining: diff,
      };
    }
  }

  // Next prayer is tomorrow's Fajr
  const [fh, fm] = timings.Fajr.split(':').map(Number);
  const diff = 86400 - currentSec + fh * 3600 + fm * 60;
  const hh = String(Math.floor(diff / 3600)).padStart(2, '0');
  const mm = String(Math.floor((diff % 3600) / 60)).padStart(2, '0');
  const ss = String(diff % 60).padStart(2, '0');

  return {
    nextPrayer: 'Fajr',
    nextLabel: PRAYER_LABELS.Fajr,
    nextTime: timings.Fajr,
    countdown: `${hh}:${mm}:${ss}`,
    secondsRemaining: diff,
  };
}
