import React, { useEffect, useState } from 'react';
import { Edit3, Monitor, Save, X } from 'lucide-react';
import { LibyanCity, MosqueDisplayConfig, PrayerDayData, PrayerKey, PrayerTimings } from '../types';
import {
  PRAYER_LABELS,
  PRAYER_ORDER,
  applyOffsetToTime,
  getCityClockTimeParts,
  getNextPrayerCountdown,
} from '../lib/prayerTimes';
import { ManaratLogoEmblem } from './IslamicArtwork';

interface MosqueDisplayModalProps {
  open: boolean;
  city: LibyanCity;
  dayData: PrayerDayData;
  adjustedTimings: PrayerTimings;
  onClose: () => void;
}

const MOSQUE_CONFIG_KEY = 'manarat_mosque_display_v1';

const DEFAULT_MOSQUE_CONFIG: MosqueDisplayConfig = {
  mosqueName: 'مسجد منارة ليبيا الجامع',
  noticeText: 'يرجى إغلاق الهواتف النقالة وتسوية الصفوف وتراصّها قبل إقامة الصلاة — جزاكم الله خيراً.',
  iqamahOffsets: {
    Fajr: 25,
    Dhuhr: 15,
    Asr: 15,
    Maghrib: 10,
    Isha: 15,
  },
};

function loadMosqueConfig(): MosqueDisplayConfig {
  try {
    const raw = localStorage.getItem(MOSQUE_CONFIG_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as Partial<MosqueDisplayConfig>;
      return {
        mosqueName: parsed.mosqueName || DEFAULT_MOSQUE_CONFIG.mosqueName,
        noticeText: parsed.noticeText || DEFAULT_MOSQUE_CONFIG.noticeText,
        iqamahOffsets: { ...DEFAULT_MOSQUE_CONFIG.iqamahOffsets, ...(parsed.iqamahOffsets || {}) },
      };
    }
  } catch {
    // Fallback
  }
  return DEFAULT_MOSQUE_CONFIG;
}

export const MosqueDisplayModal: React.FC<MosqueDisplayModalProps> = ({
  open,
  city,
  dayData,
  adjustedTimings,
  onClose,
}) => {
  const [now, setNow] = useState<Date>(() => new Date());
  const [config, setConfig] = useState<MosqueDisplayConfig>(() => loadMosqueConfig());
  const [editing, setEditing] = useState(false);

  useEffect(() => {
    if (!open) return;
    const timer = setInterval(() => setNow(new Date()), 1000);
    return () => clearInterval(timer);
  }, [open]);

  if (!open) return null;

  const nextInfo = getNextPrayerCountdown(adjustedTimings, now, city.timeZone);
  const nextIqamahTime = applyOffsetToTime(
    nextInfo.nextTime,
    config.iqamahOffsets[nextInfo.nextPrayer]
  );

  // Check if we are currently inside an Iqamah window (0 to iqamahOffset minutes after an Adhan)
  const { hour, minute, second } = getCityClockTimeParts(now, city.timeZone);
  const currentSec = hour * 3600 + minute * 60 + second;
  let activeIqamahWindow: { prayerLabel: string; countdown: string } | null = null;
  for (const key of PRAYER_ORDER) {
    const [h, m] = adjustedTimings[key].split(':').map(Number);
    const adhanSec = h * 3600 + m * 60;
    const iqamahOffsetSec = (config.iqamahOffsets[key] || 15) * 60;
    const iqamahSec = adhanSec + iqamahOffsetSec;
    if (currentSec >= adhanSec && currentSec < iqamahSec) {
      const rem = iqamahSec - currentSec;
      const mm = String(Math.floor(rem / 60)).padStart(2, '0');
      const ss = String(rem % 60).padStart(2, '0');
      activeIqamahWindow = {
        prayerLabel: PRAYER_LABELS[key],
        countdown: `${mm}:${ss}`,
      };
      break;
    }
  }

  const clockStr = `${String(hour).padStart(2, '0')}:${String(minute).padStart(2, '0')}:${String(
    second
  ).padStart(2, '0')}`;

  const handleSaveConfig = () => {
    try {
      localStorage.setItem(MOSQUE_CONFIG_KEY, JSON.stringify(config));
    } catch {
      // Ignore
    }
    setEditing(false);
  };

  return (
    <div
      className="fixed inset-0 z-50 flex flex-col justify-between bg-[#031914] text-[#f8f5ec] p-4 sm:p-8 overflow-y-auto"
      role="dialog"
      aria-modal="true"
      aria-label="شاشة المسجد الذكية"
    >
      {/* Top Mosque TV Header */}
      <div className="max-w-6xl mx-auto w-full flex flex-wrap items-center justify-between gap-4 border-b border-[#d4af37]/30 pb-4">
        <div className="flex items-center gap-3">
          <ManaratLogoEmblem className="w-12 h-12" />
          <div>
            <h2 className="text-xl sm:text-2xl font-extrabold text-[#fae29c]">
              {config.mosqueName}
            </h2>
            <p className="text-xs sm:text-sm text-[#b9d9cd]">
              {city.ar}، {city.countryAr} · {dayData.weekdayAr} {dayData.hijriFormatted} · {dayData.gregorianFormatted}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setEditing((v) => !v)}
            className="min-h-[44px] px-4 flex items-center gap-2 rounded-xl border border-[#d4af37]/45 bg-[#093429] text-xs font-bold text-[#fae29c]"
          >
            <Edit3 className="w-4 h-4" />
            <span>تخصيص لوحة المسجد</span>
          </button>
          <button
            type="button"
            onClick={onClose}
            className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-xl border border-[#d4af37]/45 bg-[#093429] text-[#fae29c]"
            aria-label="إغلاق شاشة المسجد"
          >
            <X className="w-5 h-5" />
          </button>
        </div>
      </div>

      {/* Main Live Clock & Next Prayer / Iqamah Board */}
      <div className="max-w-6xl mx-auto w-full my-auto py-6 space-y-6">
        {editing ? (
          <div className="rounded-2xl border border-[#d4af37]/50 bg-[#062920] p-5 space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <label className="block space-y-1.5">
                <span className="text-xs font-bold text-[#fae29c]">اسم المسجد</span>
                <input
                  type="text"
                  value={config.mosqueName}
                  onChange={(e) => setConfig({ ...config, mosqueName: e.target.value })}
                  className="w-full min-h-[44px] rounded-xl border border-[#d4af37]/35 bg-[#041d17] px-3 text-sm text-white"
                />
              </label>
              <label className="block space-y-1.5">
                <span className="text-xs font-bold text-[#fae29c]">إعلان وتنبيه المسجد</span>
                <input
                  type="text"
                  value={config.noticeText}
                  onChange={(e) => setConfig({ ...config, noticeText: e.target.value })}
                  className="w-full min-h-[44px] rounded-xl border border-[#d4af37]/35 bg-[#041d17] px-3 text-sm text-white"
                />
              </label>
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
              {PRAYER_ORDER.map((key: PrayerKey) => (
                <label key={key} className="block space-y-1">
                  <span className="text-xs font-bold text-[#cde2d9]">
                    إقامة {PRAYER_LABELS[key]} (دقيقة)
                  </span>
                  <input
                    type="number"
                    min={1}
                    max={60}
                    value={config.iqamahOffsets[key]}
                    onChange={(e) =>
                      setConfig({
                        ...config,
                        iqamahOffsets: {
                          ...config.iqamahOffsets,
                          [key]: Math.max(1, Math.min(60, Number(e.target.value) || 10)),
                        },
                      })
                    }
                    className="w-full min-h-[42px] rounded-xl border border-[#d4af37]/35 bg-[#041d17] px-3 text-sm font-tabular text-[#fae29c]"
                  />
                </label>
              ))}
            </div>
            <button
              type="button"
              onClick={handleSaveConfig}
              className="min-h-[44px] px-6 flex items-center gap-2 rounded-xl gold-gradient-bg text-[#05261e] font-bold text-sm"
            >
              <Save className="w-4 h-4" />
              <span>حفظ الإعدادات</span>
            </button>
          </div>
        ) : null}

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 items-stretch">
          <div className="rounded-3xl border-2 border-[#d4af37]/60 bg-[#062920] p-6 sm:p-8 flex flex-col items-center justify-center text-center space-y-3">
            <span className="text-sm font-bold text-[#b8d8cc]">الساعة الآن</span>
            <div className="text-5xl sm:text-7xl font-extrabold font-tabular text-[#fae29c] tracking-wider">
              {clockStr}
            </div>
            <span className="text-sm text-[#d4af37]">
              الشروق: <span className="font-tabular font-bold">{adjustedTimings.Sunrise}</span>
            </span>
          </div>

          <div className="rounded-3xl border-2 border-[#d4af37]/60 bg-[#083227] p-6 sm:p-8 flex flex-col items-center justify-center text-center space-y-3">
            {activeIqamahWindow ? (
              <>
                <span className="text-base font-bold text-[#fae29c]">
                  المتبقي على إقامة صلاة {activeIqamahWindow.prayerLabel}
                </span>
                <div className="text-5xl sm:text-7xl font-extrabold font-tabular text-[#34d399] tracking-wider">
                  {activeIqamahWindow.countdown}
                </div>
                <span className="text-sm text-[#d7c38a]">أقيموا الصفوف وحاذوا بين المناكب</span>
              </>
            ) : (
              <>
                <span className="text-base font-bold text-[#e7c86d]">
                  المتبقي لأذان {nextInfo.nextLabel}
                </span>
                <div className="text-5xl sm:text-7xl font-extrabold font-tabular text-[#f3cf68] tracking-wider">
                  {nextInfo.countdown}
                </div>
                <span className="text-sm text-[#cde2d9]">
                  الأذان: <span className="font-tabular font-bold text-white">{nextInfo.nextTime}</span>{' '}
                  · الإقامة:{' '}
                  <span className="font-tabular font-bold text-[#fae29c]">{nextIqamahTime}</span>
                </span>
              </>
            )}
          </div>
        </div>

        {/* 5 Prayer Cards with Iqamah Times */}
        <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
          {PRAYER_ORDER.map((key) => {
            const isNext = nextInfo.nextPrayer === key;
            const iqamahTime = applyOffsetToTime(
              adjustedTimings[key],
              config.iqamahOffsets[key]
            );
            return (
              <div
                key={key}
                className={`rounded-2xl border p-4 text-center space-y-2 ${
                  isNext
                    ? 'border-[#e7c86d] bg-[#0e4839]'
                    : 'border-[#d4af37]/30 bg-[#062920]'
                }`}
              >
                <div className={`text-lg font-bold ${isNext ? 'text-[#fae29c]' : 'text-white'}`}>
                  {PRAYER_LABELS[key]}
                </div>
                <div className="text-2xl sm:text-3xl font-extrabold font-tabular text-[#f3cf68]">
                  {adjustedTimings[key]}
                </div>
                <div className="text-xs text-[#b8d8cc]">
                  الإقامة: <span className="font-tabular font-bold text-white">{iqamahTime}</span>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Mosque Notice Ticker */}
      <div className="max-w-6xl mx-auto w-full rounded-2xl border border-[#d4af37]/45 bg-[#083227] px-5 py-4 flex items-center gap-3">
        <Monitor className="w-5 h-5 shrink-0 text-[#e7c86d]" />
        <p className="text-sm sm:text-base font-semibold text-[#fae29c] leading-relaxed">
          {config.noticeText}
        </p>
      </div>
    </div>
  );
};
