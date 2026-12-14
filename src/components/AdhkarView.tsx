import React, { useEffect, useState } from 'react';
import {
  Bell,
  BellRing,
  CheckCircle2,
  RotateCcw,
  Sparkles,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { ADHKAR_CATEGORIES, ADHKAR_ITEMS } from '../data/adhkar';
import { requestSystemNotificationPermission } from '../lib/notifications';
import { AdhkarSubTab, AlertSettings } from '../types';

interface AdhkarViewProps {
  activeSubTab: AdhkarSubTab;
  onChangeSubTab: (tab: AdhkarSubTab) => void;
  alertSettings: AlertSettings;
  onChangeAlertSettings: (next: AlertSettings) => void;
  isAdhanPlaying: boolean;
  onTestAlertAndAdhan: () => void;
  onStopAdhan: () => void;
}

const TASBIH_PHRASES = [
  'سُبْحَانَ اللَّهِ',
  'الْحَمْدُ لِلَّهِ',
  'لَا إِلَهَ إِلَّا اللَّهُ',
  'اللَّهُ أَكْبَرُ',
  'أَسْتَغْفِرُ اللَّهَ الْعَظِيمَ',
  'اللَّهُمَّ صَلِّ عَلَى مُحَمَّدٍ',
];

const TASBIH_STORAGE_KEY = 'manarat_tasbih_v1';
const ADHKAR_COUNTS_KEY = 'manarat_adhkar_counts_v1';

function loadJson<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return fallback;
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

export const AdhkarView: React.FC<AdhkarViewProps> = ({
  activeSubTab,
  onChangeSubTab,
  alertSettings,
  onChangeAlertSettings,
  isAdhanPlaying,
  onTestAlertAndAdhan,
  onStopAdhan,
}) => {
  const [activeAdhkarCat, setActiveAdhkarCat] = useState<string>('morning');
  const [adhkarCounts, setAdhkarCounts] = useState<Record<string, number>>(() =>
    loadJson(ADHKAR_COUNTS_KEY, {})
  );
  const [tasbihState, setTasbihState] = useState<{
    phraseIdx: number;
    count: number;
    total: number;
    target: number;
  }>(() =>
    loadJson(TASBIH_STORAGE_KEY, {
      phraseIdx: 0,
      count: 0,
      total: 0,
      target: 33,
    })
  );
  const [permState, setPermState] = useState<string>(() =>
    typeof window !== 'undefined' && 'Notification' in window ? Notification.permission : 'unsupported'
  );

  useEffect(() => {
    try {
      localStorage.setItem(TASBIH_STORAGE_KEY, JSON.stringify(tasbihState));
    } catch {
      // Ignore
    }
  }, [tasbihState]);

  useEffect(() => {
    try {
      localStorage.setItem(ADHKAR_COUNTS_KEY, JSON.stringify(adhkarCounts));
    } catch {
      // Ignore
    }
  }, [adhkarCounts]);

  const handleTasbihTap = () => {
    if (typeof navigator !== 'undefined' && typeof navigator.vibrate === 'function') {
      navigator.vibrate(25);
    }
    setTasbihState((prev) => {
      const nextCount = prev.target > 0 && prev.count >= prev.target ? 1 : prev.count + 1;
      if (
        prev.target > 0 &&
        nextCount === prev.target &&
        typeof navigator !== 'undefined' &&
        typeof navigator.vibrate === 'function'
      ) {
        navigator.vibrate([40, 40, 60]);
      }
      return {
        ...prev,
        count: nextCount,
        total: prev.total + 1,
      };
    });
  };

  const handleAdhkarTap = (id: string, maxRepeat: number) => {
    if (typeof navigator !== 'undefined' && typeof navigator.vibrate === 'function') {
      navigator.vibrate(15);
    }
    setAdhkarCounts((prev) => {
      const current = prev[id] || 0;
      if (current >= maxRepeat) return prev;
      return { ...prev, [id]: current + 1 };
    });
  };

  const handleGrantNotifications = async () => {
    const res = await requestSystemNotificationPermission();
    setPermState(res);
  };

  const subTabs: Array<{ id: AdhkarSubTab; label: string }> = [
    { id: 'adhkar', label: 'حصن المسلم (دون اتصال)' },
    { id: 'tasbih', label: 'السبحة الإلكترونية' },
    { id: 'alerts', label: 'تنبيهات الصلاة والأذان' },
  ];

  return (
    <div className="max-w-5xl mx-auto px-3 sm:px-4 pt-4 pb-8 space-y-4">
      <div className="rounded-2xl border border-[#d4af37]/50 bg-[#072e24] p-4 space-y-3">
        <div>
          <h2 className="text-xl font-extrabold text-[#fae29c]">
            حصن المسلم والسبحة والتنبيهات
          </h2>
          <p className="text-xs text-[#b8d8cc]">
            أذكار المسلم اليومية والسبحة الإلكترونية دون إنترنت، مع تنبيهات الصلوات والأذكار والأذان
          </p>
        </div>

        <div className="grid grid-cols-3 gap-2 p-1 rounded-xl bg-[#041d17] border border-[#d4af37]/25">
          {subTabs.map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => onChangeSubTab(t.id)}
              className={`min-h-[42px] px-2 rounded-lg text-[11px] sm:text-xs font-bold transition-colors ${
                activeSubTab === t.id
                  ? 'gold-gradient-bg text-[#05261e]'
                  : 'text-[#d6e6df] hover:text-white'
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>
      </div>

      {/* === TAB 1: HISN AL-MUSLIM ADHKAR === */}
      {activeSubTab === 'adhkar' && (
        <div className="space-y-4">
          <div className="flex items-center gap-2 overflow-x-auto no-scrollbar pb-1">
            {ADHKAR_CATEGORIES.map((cat) => (
              <button
                key={cat.id}
                type="button"
                onClick={() => setActiveAdhkarCat(cat.id)}
                className={`min-h-[40px] px-3.5 rounded-xl text-xs font-bold whitespace-nowrap shrink-0 border ${
                  activeAdhkarCat === cat.id
                    ? 'gold-gradient-bg text-[#05261e] border-transparent'
                    : 'border-[#d4af37]/30 bg-[#05231b] text-[#e0ede8]'
                }`}
              >
                {cat.title}
              </button>
            ))}
          </div>

          <div className="flex items-center justify-between px-1">
            <span className="text-xs text-[#b8d8cc]">
              {ADHKAR_CATEGORIES.find((c) => c.id === activeAdhkarCat)?.subtitle}
            </span>
            <button
              type="button"
              onClick={() => setAdhkarCounts({})}
              className="text-xs font-bold text-[#f3cf68] hover:underline"
            >
              إعادة ضبط العدادات
            </button>
          </div>

          <div className="space-y-3">
            {ADHKAR_ITEMS.filter((item) => item.categoryId === activeAdhkarCat).map((item) => {
              const count = adhkarCounts[item.id] || 0;
              const isDone = count >= item.repeat;
              return (
                <article
                  key={item.id}
                  className={`rounded-2xl border p-4 space-y-3 transition-colors ${
                    isDone
                      ? 'border-[#34d399]/60 bg-[#0a3c2f]'
                      : 'border-[#d4af37]/35 bg-[#072c22]'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <h4 className="text-sm font-extrabold text-[#fae29c]">{item.title}</h4>
                    <span className="text-xs text-[#b8d8cc]">{item.reference}</span>
                  </div>

                  <p className="font-amiri text-xl leading-loose text-white">{item.text}</p>

                  {item.virtue && (
                    <p className="text-xs text-[#b8d8cc] bg-[#052019] rounded-xl px-3 py-2">
                      {item.virtue}
                    </p>
                  )}

                  <button
                    type="button"
                    onClick={() => handleAdhkarTap(item.id, item.repeat)}
                    className={`w-full min-h-[44px] rounded-xl font-bold text-sm flex items-center justify-center gap-2 transition-colors ${
                      isDone
                        ? 'bg-[#10b981]/20 border border-[#34d399]/50 text-[#6ee7b7]'
                        : 'gold-gradient-bg text-[#05261e]'
                    }`}
                  >
                    {isDone ? (
                      <>
                        <CheckCircle2 className="w-4 h-4" />
                        <span>اكتمل الذكر ({item.repeat}/{item.repeat})</span>
                      </>
                    ) : (
                      <span>
                        تسبيح / قراءة (<span className="font-tabular">{count}</span> /{' '}
                        <span className="font-tabular">{item.repeat}</span>)
                      </span>
                    )}
                  </button>
                </article>
              );
            })}
          </div>
        </div>
      )}

      {/* === TAB 2: DIGITAL TASBIH === */}
      {activeSubTab === 'tasbih' && (
        <section className="rounded-3xl border border-[#d4af37]/55 bg-gradient-to-b from-[#0a3d30] to-[#05231b] p-5 text-center space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2 text-[#fae29c] font-bold text-sm">
              <Sparkles className="w-4 h-4" />
              <span>السبحة الإلكترونية</span>
            </div>

            <div className="flex items-center gap-1.5">
              {[33, 99, 100, 0].map((target) => (
                <button
                  key={target}
                  type="button"
                  onClick={() => setTasbihState((prev) => ({ ...prev, target, count: 0 }))}
                  className={`min-h-[34px] px-2.5 rounded-lg text-xs font-bold border ${
                    tasbihState.target === target
                      ? 'gold-gradient-bg text-[#05261e] border-transparent'
                      : 'border-[#d4af37]/30 bg-[#041d17] text-[#cde2d9]'
                  }`}
                >
                  {target === 0 ? 'مفتوح' : target}
                </button>
              ))}
            </div>
          </div>

          <div className="flex items-center gap-2 overflow-x-auto no-scrollbar pb-1">
            {TASBIH_PHRASES.map((phrase, idx) => (
              <button
                key={phrase}
                type="button"
                onClick={() =>
                  setTasbihState((prev) => ({ ...prev, phraseIdx: idx, count: 0 }))
                }
                className={`min-h-[38px] px-3 rounded-xl text-xs font-bold whitespace-nowrap shrink-0 border ${
                  tasbihState.phraseIdx === idx
                    ? 'border-[#fae29c] bg-[#125140] text-[#fae29c]'
                    : 'border-[#d4af37]/25 bg-[#041d17] text-[#d6e6df]'
                }`}
              >
                {phrase}
              </button>
            ))}
          </div>

          <div className="py-4 flex flex-col items-center gap-3">
            <p className="font-amiri text-3xl font-bold text-[#fae29c]">
              {TASBIH_PHRASES[tasbihState.phraseIdx]}
            </p>

            <button
              type="button"
              onClick={handleTasbihTap}
              className="w-44 h-44 rounded-full border-4 border-[#e7c86d] bg-gradient-to-b from-[#0e4e3d] to-[#041f18] shadow-[0_0_28px_rgba(212,175,55,0.22)] flex flex-col items-center justify-center active:scale-95 transition-transform"
            >
              <span className="font-tabular text-5xl font-extrabold text-white">
                {tasbihState.count}
              </span>
              <span className="text-xs text-[#e7c86d] mt-1">
                {tasbihState.target > 0 ? `من ${tasbihState.target}` : 'اضغط للتسبيح'}
              </span>
            </button>

            <div className="flex items-center gap-4 text-xs text-[#b8d8cc]">
              <span>
                المجموع الكلي:{' '}
                <strong className="font-tabular text-[#fae29c]">{tasbihState.total}</strong>
              </span>
              <button
                type="button"
                onClick={() => setTasbihState((prev) => ({ ...prev, count: 0 }))}
                className="min-h-[34px] px-3 rounded-lg border border-[#d4af37]/30 bg-[#041d17] text-[#fae29c] flex items-center gap-1"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span>تصفير الدورة</span>
              </button>
            </div>
          </div>
        </section>
      )}

      {/* === TAB 3: PRAYER & ADHKAR SYSTEM ALERTS + ADHAN === */}
      {activeSubTab === 'alerts' && (
        <div className="rounded-2xl border border-[#d4af37]/50 bg-[#072c22] p-5 space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#d4af37]/25 pb-3">
            <div className="flex items-center gap-2.5">
              <BellRing className="w-5 h-5 text-[#f3cf68]" />
              <div>
                <h3 className="text-base sm:text-lg font-extrabold text-[#fae29c]">
                  تنبيهات الصلوات والأذكار وصوت الأذان
                </h3>
                <p className="text-xs text-[#b8d8cc]">
                  إشعارات النظام الفورية في شريط الإشعارات عند دخول وقت الصلاة أو الأذكار
                </p>
              </div>
            </div>

            {permState !== 'granted' && (
              <button
                type="button"
                onClick={handleGrantNotifications}
                className="min-h-[40px] px-4 rounded-xl gold-gradient-bg text-[#05261e] text-xs font-extrabold flex items-center gap-1.5"
              >
                <Bell className="w-4 h-4" />
                <span>السماح بالإشعارات</span>
              </button>
            )}
          </div>

          <div className="space-y-3">
            <label className="flex items-center justify-between rounded-xl border border-[#d4af37]/30 bg-[#05231b] px-4 py-3 cursor-pointer">
              <span className="text-sm font-bold text-white">
                تفعيل إشعارات الصلوات الخمس (الفجر، الظهر، العصر، المغرب، العشاء)
              </span>
              <input
                type="checkbox"
                checked={alertSettings.prayerAlertsEnabled}
                onChange={(e) =>
                  onChangeAlertSettings({
                    ...alertSettings,
                    prayerAlertsEnabled: e.target.checked,
                  })
                }
                className="w-5 h-5 accent-[#d4af37]"
              />
            </label>

            <label className="flex items-center justify-between rounded-xl border border-[#d4af37]/30 bg-[#05231b] px-4 py-3 cursor-pointer">
              <span className="text-sm font-bold text-white">
                تشغيل صوت الأذان العذب تلقائياً عند دخول وقت الصلاة
              </span>
              <input
                type="checkbox"
                checked={alertSettings.adhanSoundEnabled}
                onChange={(e) =>
                  onChangeAlertSettings({
                    ...alertSettings,
                    adhanSoundEnabled: e.target.checked,
                  })
                }
                className="w-5 h-5 accent-[#d4af37]"
              />
            </label>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="rounded-xl border border-[#d4af37]/30 bg-[#05231b] px-4 py-3 flex items-center justify-between gap-2">
                <label className="flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={alertSettings.morningAdhkarEnabled}
                    onChange={(e) =>
                      onChangeAlertSettings({
                        ...alertSettings,
                        morningAdhkarEnabled: e.target.checked,
                      })
                    }
                    className="w-4 h-4 accent-[#d4af37]"
                  />
                  <span className="text-xs font-bold text-white">تذكير أذكار الصباح</span>
                </label>
                <input
                  type="time"
                  value={alertSettings.morningAdhkarTime}
                  onChange={(e) =>
                    onChangeAlertSettings({
                      ...alertSettings,
                      morningAdhkarTime: e.target.value,
                    })
                  }
                  className="rounded-lg border border-[#d4af37]/35 bg-[#041d17] px-2 py-1 text-xs font-tabular text-[#fae29c]"
                />
              </div>

              <div className="rounded-xl border border-[#d4af37]/30 bg-[#05231b] px-4 py-3 flex items-center justify-between gap-2">
                <label className="flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={alertSettings.eveningAdhkarEnabled}
                    onChange={(e) =>
                      onChangeAlertSettings({
                        ...alertSettings,
                        eveningAdhkarEnabled: e.target.checked,
                      })
                    }
                    className="w-4 h-4 accent-[#d4af37]"
                  />
                  <span className="text-xs font-bold text-white">تذكير أذكار المساء</span>
                </label>
                <input
                  type="time"
                  value={alertSettings.eveningAdhkarTime}
                  onChange={(e) =>
                    onChangeAlertSettings({
                      ...alertSettings,
                      eveningAdhkarTime: e.target.value,
                    })
                  }
                  className="rounded-lg border border-[#d4af37]/35 bg-[#041d17] px-2 py-1 text-xs font-tabular text-[#fae29c]"
                />
              </div>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-3 pt-1">
            <button
              type="button"
              onClick={onTestAlertAndAdhan}
              className="flex-1 min-w-[220px] min-h-[48px] px-5 rounded-xl gold-gradient-bg text-[#05261e] text-sm font-extrabold flex items-center justify-center gap-2 shadow-lg"
            >
              <Volume2 className="w-5 h-5" />
              <span>تجربة الإشعار والأذان الآن 🔔</span>
            </button>

            {isAdhanPlaying && (
              <button
                type="button"
                onClick={onStopAdhan}
                className="min-h-[48px] px-5 rounded-xl border border-red-400/60 bg-red-950/70 text-red-100 text-sm font-extrabold flex items-center gap-2"
              >
                <VolumeX className="w-5 h-5" />
                <span>إيقاف صوت الأذان</span>
              </button>
            )}
          </div>
        </div>
      )}
    </div>
  );
};
