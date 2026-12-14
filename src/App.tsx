import React, { useCallback, useEffect, useRef, useState } from 'react';
import { BookOpen, Home, Layers, ScrollText, Sparkles, VolumeX } from 'lucide-react';
import { AdhkarView } from './components/AdhkarView';
import { FloatingSurahPlayer } from './components/FloatingSurahPlayer';
import { HadithView } from './components/HadithView';
import { HistoryView } from './components/HistoryView';
import { HomeView } from './components/HomeView';
import { MosqueDisplayModal } from './components/MosqueDisplayModal';
import { OfflineIndicator } from './components/PWAControls';
import { PrayerTuningModal } from './components/PrayerTuningModal';
import { QiblaModal } from './components/QiblaModal';
import { QuoteCardModal } from './components/QuoteCardModal';
import { QuranView } from './components/QuranView';
import { DAILY_QUOTES } from './data/dailyQuotes';
import { LIBYAN_CITIES } from './lib/cities';
import {
  ADHAN_AUDIO_URL,
  dispatchSystemNotification,
  hasFiredAlertToday,
  loadAlertSettings,
  markAlertFiredToday,
  requestSystemNotificationPermission,
  saveAlertSettings,
} from './lib/notifications';
import {
  DEFAULT_OFFSETS,
  PRAYER_LABELS,
  PRAYER_ORDER,
  calculateOfflinePrayerDay,
  fetchPrayerTimesForCity,
  getAdjustedTimings,
  getCityClockTimeParts,
  loadPrayerOffsets,
  savePrayerOffsets,
} from './lib/prayerTimes';
import {
  AdhkarSubTab,
  AlertSettings,
  DailyQuote,
  HistorySubTab,
  LibyanCity,
  MainTab,
  PrayerDayData,
  PrayerOffsets,
  QuranSubSection,
  ReciterId,
} from './types';

const CITY_STORAGE_KEY = 'manarat_selected_city_v1';

function loadInitialCity(): LibyanCity {
  try {
    const id = localStorage.getItem(CITY_STORAGE_KEY);
    if (id) {
      const found = LIBYAN_CITIES.find((c) => c.id === id);
      if (found) return found;
    }
  } catch {
    // Fallback
  }
  return LIBYAN_CITIES[0];
}

export function App() {
  const [activeTab, setActiveTab] = useState<MainTab>('home');
  const [adhkarSubTab, setAdhkarSubTab] = useState<AdhkarSubTab>('adhkar');
  const [historySubTab, setHistorySubTab] = useState<HistorySubTab>('prophets');
  const [quranSection, setQuranSection] = useState<QuranSubSection>('reader');
  const [quranReaderMode, setQuranReaderMode] = useState<'mushaf' | 'cards'>('mushaf');
  const [quranOpenKhatmah, setQuranOpenKhatmah] = useState(false);

  // Continuous full-Surah audio player state (6 reciters)
  const [activeSurahAudioNumber, setActiveSurahAudioNumber] = useState<number | null>(null);
  const [activeReciterId, setActiveReciterId] = useState<ReciterId>('dokali');
  const [isSurahAudioPlaying, setIsSurahAudioPlaying] = useState(false);

  const [city, setCity] = useState<LibyanCity>(loadInitialCity);
  const [dayData, setDayData] = useState<PrayerDayData>(() =>
    calculateOfflinePrayerDay(loadInitialCity(), new Date())
  );
  const [offsets, setOffsets] = useState<PrayerOffsets>(() => loadPrayerOffsets() || DEFAULT_OFFSETS);
  const [now, setNow] = useState<Date>(() => new Date());

  // Alerts & Adhan audio state
  const [alertSettings, setAlertSettings] = useState<AlertSettings>(() => loadAlertSettings());
  const [isAdhanPlaying, setIsAdhanPlaying] = useState(false);
  const adhanAudioRef = useRef<HTMLAudioElement | null>(null);

  const [mosqueDisplayOpen, setMosqueDisplayOpen] = useState(false);
  const [qiblaOpen, setQiblaOpen] = useState(false);
  const [tuningOpen, setTuningOpen] = useState(false);
  const [quoteModalData, setQuoteModalData] = useState<DailyQuote | null>(null);

  // Immediate automatic system notification permission request on launch + gesture fallback
  useEffect(() => {
    void requestSystemNotificationPermission();

    const handleFirstGesture = () => {
      if (typeof window !== 'undefined' && 'Notification' in window && Notification.permission === 'default') {
        void requestSystemNotificationPermission();
      }
      window.removeEventListener('pointerdown', handleFirstGesture);
      window.removeEventListener('touchstart', handleFirstGesture);
    };

    window.addEventListener('pointerdown', handleFirstGesture, { passive: true });
    window.addEventListener('touchstart', handleFirstGesture, { passive: true });
    return () => {
      window.removeEventListener('pointerdown', handleFirstGesture);
      window.removeEventListener('touchstart', handleFirstGesture);
    };
  }, []);

  useEffect(() => {
    const timer = setInterval(() => setNow(new Date()), 1000);
    return () => clearInterval(timer);
  }, []);

  useEffect(() => {
    try {
      localStorage.setItem(CITY_STORAGE_KEY, city.id);
    } catch {
      // Ignore
    }
    let active = true;
    fetchPrayerTimesForCity(city).then((data) => {
      if (active) setDayData(data);
    });
    return () => {
      active = false;
    };
  }, [city]);

  const handleChangeOffsets = (next: PrayerOffsets) => {
    setOffsets(next);
    savePrayerOffsets(next);
  };

  const handleChangeAlertSettings = (next: AlertSettings) => {
    setAlertSettings(next);
    saveAlertSettings(next);
  };

  const stopAdhanAudio = useCallback(() => {
    if (adhanAudioRef.current) {
      adhanAudioRef.current.pause();
      adhanAudioRef.current.currentTime = 0;
    }
    setIsAdhanPlaying(false);
  }, []);

  const playAdhanAudio = useCallback(() => {
    if (!adhanAudioRef.current) {
      adhanAudioRef.current = new Audio(ADHAN_AUDIO_URL);
      adhanAudioRef.current.onended = () => setIsAdhanPlaying(false);
      adhanAudioRef.current.onerror = () => setIsAdhanPlaying(false);
    }
    adhanAudioRef.current.currentTime = 0;
    adhanAudioRef.current
      .play()
      .then(() => setIsAdhanPlaying(true))
      .catch(() => setIsAdhanPlaying(false));
  }, []);

  const adjustedTimings = getAdjustedTimings(dayData.timings, offsets);

  // Real-time background scheduler for 5 Daily Prayers + Morning/Evening Adhkar
  useEffect(() => {
    const { hhmm: currentHHMM } = getCityClockTimeParts(now, city.timeZone);
    const dateKey = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(
      now.getDate()
    ).padStart(2, '0')}`;

    if (alertSettings.prayerAlertsEnabled) {
      for (const key of PRAYER_ORDER) {
        if (adjustedTimings[key] === currentHHMM) {
          const alertKey = `prayer_${city.id}_${key}`;
          if (!hasFiredAlertToday(alertKey, dateKey)) {
            markAlertFiredToday(alertKey, dateKey);
            void dispatchSystemNotification(
              `حان الآن موعد صلاة ${PRAYER_LABELS[key]}`,
              `مدينة ${city.ar} · التوقيت ${adjustedTimings[key]} — منارة ليبيا`,
              alertKey
            );
            if (alertSettings.adhanSoundEnabled) {
              playAdhanAudio();
            }
          }
        }
      }
    }

    if (alertSettings.morningAdhkarEnabled && alertSettings.morningAdhkarTime === currentHHMM) {
      const alertKey = 'adhkar_morning';
      if (!hasFiredAlertToday(alertKey, dateKey)) {
        markAlertFiredToday(alertKey, dateKey);
        void dispatchSystemNotification(
          'تذكير أذكار الصباح',
          'ابدأ يومك بذكر الله وتحصين المسلم في قسم الأذكار.',
          alertKey
        );
      }
    }

    if (alertSettings.eveningAdhkarEnabled && alertSettings.eveningAdhkarTime === currentHHMM) {
      const alertKey = 'adhkar_evening';
      if (!hasFiredAlertToday(alertKey, dateKey)) {
        markAlertFiredToday(alertKey, dateKey);
        void dispatchSystemNotification(
          'تذكير أذكار المساء',
          'حان وقت أذكار المساء لحفظ الله وسكينة القلب.',
          alertKey
        );
      }
    }
  }, [now, adjustedTimings, alertSettings, city, playAdhanAudio]);

  const handleTestAlertAndAdhan = async () => {
    await requestSystemNotificationPermission();
    await dispatchSystemNotification(
      'تنبيه تجريبي من منارة ليبيا 🔔',
      `نظام تنبيهات الصلاة والأذكار يعمل بنجاح لمدينة ${city.ar}.`,
      `test-${Date.now()}`
    );
    playAdhanAudio();
  };

  const handlePlayFullSurah = (surahNumber: number, reciterId?: ReciterId) => {
    if (reciterId) setActiveReciterId(reciterId);
    if (activeSurahAudioNumber === surahNumber && (!reciterId || reciterId === activeReciterId)) {
      setIsSurahAudioPlaying((p) => !p);
    } else {
      setActiveSurahAudioNumber(surahNumber);
      setIsSurahAudioPlaying(true);
    }
  };

  const handleNavigateTab = (
    tab: MainTab,
    options?: {
      adhkarSubTab?: AdhkarSubTab;
      quranSection?: QuranSubSection;
      quranMode?: 'mushaf' | 'cards';
      openKhatmah?: boolean;
      historySubTab?: HistorySubTab;
    }
  ) => {
    setActiveTab(tab);
    if (options?.adhkarSubTab) setAdhkarSubTab(options.adhkarSubTab);
    if (options?.historySubTab) setHistorySubTab(options.historySubTab);
    if (options?.quranSection) setQuranSection(options.quranSection);
    if (options?.quranMode) setQuranReaderMode(options.quranMode);
    setQuranOpenKhatmah(Boolean(options?.openKhatmah));
    window.scrollTo({ top: 0, behavior: 'auto' });
  };

  const hasFloatingPlayer = Boolean(activeSurahAudioNumber);

  return (
    <div dir="rtl" className="min-h-screen bg-[#05261e] text-[#f8f5ec] flex flex-col">
      <OfflineIndicator />

      {/* Persistent Stop Adhan Banner whenever Adhan is actively playing */}
      {isAdhanPlaying && (
        <div className="sticky top-0 z-50 bg-[#0b3e31] border-b border-[#d4af37] px-4 py-2.5 flex items-center justify-between gap-3 shadow-lg">
          <span className="text-xs sm:text-sm font-extrabold text-[#fae29c]">
            🔊 صوت الأذان يعمل الآن...
          </span>
          <button
            type="button"
            onClick={stopAdhanAudio}
            className="min-h-[38px] px-4 rounded-xl bg-red-900/80 border border-red-400/60 text-xs font-extrabold text-white flex items-center gap-1.5"
          >
            <VolumeX className="w-4 h-4" />
            <span>إيقاف صوت الأذان</span>
          </button>
        </div>
      )}

      <main className={`flex-1 ${hasFloatingPlayer ? 'pb-40' : 'pb-20'}`}>
        {activeTab === 'home' && (
          <HomeView
            city={city}
            onSelectCity={setCity}
            dayData={dayData}
            adjustedTimings={adjustedTimings}
            offsets={offsets}
            now={now}
            isAdhanPlaying={isAdhanPlaying}
            onTestAlertAndAdhan={handleTestAlertAndAdhan}
            onStopAdhan={stopAdhanAudio}
            onOpenMosqueDisplay={() => setMosqueDisplayOpen(true)}
            onOpenQibla={() => setQiblaOpen(true)}
            onOpenTuning={() => setTuningOpen(true)}
            onNavigateTab={handleNavigateTab}
            onOpenQuoteCard={(q) => setQuoteModalData(q)}
          />
        )}

        {activeTab === 'quran' && (
          <QuranView
            initialSection={quranSection}
            initialReaderMode={quranReaderMode}
            initialShowKhatmah={quranOpenKhatmah}
            activeSurahAudioNumber={activeSurahAudioNumber}
            activeReciterId={activeReciterId}
            isSurahAudioPlaying={isSurahAudioPlaying}
            onPlayFullSurah={handlePlayFullSurah}
            onChangeReciter={setActiveReciterId}
            onOpenQuoteCard={(q) => setQuoteModalData(q)}
          />
        )}

        {activeTab === 'hadith' && (
          <HadithView onOpenQuoteCard={(q) => setQuoteModalData(q)} />
        )}

        {activeTab === 'history' && (
          <HistoryView
            initialSubTab={historySubTab}
            onOpenQuoteCard={(q) => setQuoteModalData(q)}
          />
        )}

        {activeTab === 'adhkar' && (
          <AdhkarView
            activeSubTab={adhkarSubTab}
            onChangeSubTab={setAdhkarSubTab}
            alertSettings={alertSettings}
            onChangeAlertSettings={handleChangeAlertSettings}
            isAdhanPlaying={isAdhanPlaying}
            onTestAlertAndAdhan={handleTestAlertAndAdhan}
            onStopAdhan={stopAdhanAudio}
          />
        )}
      </main>

      {/* Persistent Continuous Full-Surah Audio Player */}
      <FloatingSurahPlayer
        surahNumber={activeSurahAudioNumber}
        reciterId={activeReciterId}
        isPlaying={isSurahAudioPlaying}
        onChangeSurah={(num) => setActiveSurahAudioNumber(num)}
        onChangeReciter={setActiveReciterId}
        onTogglePlay={setIsSurahAudioPlaying}
        onClose={() => {
          setIsSurahAudioPlaying(false);
          setActiveSurahAudioNumber(null);
        }}
      />

      {/* Bottom Navigation Bar (5 Tabs, 60fps Solid Emerald + Gold Hairline) */}
      <nav
        aria-label="التنقل الرئيسي"
        className="fixed bottom-0 left-0 right-0 z-40 bg-[#041d17] border-t border-[#d4af37]/50"
      >
        <div className="max-w-5xl mx-auto grid grid-cols-5 h-[66px]">
          <button
            type="button"
            onClick={() => handleNavigateTab('home')}
            className={`relative flex flex-col items-center justify-center gap-1 transition-colors ${
              activeTab === 'home' ? 'text-[#f3cf68]' : 'text-[#dbe7e2] hover:text-white'
            }`}
          >
            <Home className="w-5 h-5" />
            <span className="text-[11px] font-bold whitespace-nowrap">الرئيسية</span>
            {activeTab === 'home' && (
              <span className="absolute bottom-1 w-11 h-1 rounded-full gold-gradient-bg" />
            )}
          </button>

          <button
            type="button"
            onClick={() => handleNavigateTab('quran', { quranSection: 'reader' })}
            className={`relative flex flex-col items-center justify-center gap-1 transition-colors ${
              activeTab === 'quran' ? 'text-[#f3cf68]' : 'text-[#dbe7e2] hover:text-white'
            }`}
          >
            <BookOpen className="w-5 h-5" />
            <span className="text-[11px] font-bold whitespace-nowrap">المصحف</span>
            {activeTab === 'quran' && (
              <span className="absolute bottom-1 w-11 h-1 rounded-full gold-gradient-bg" />
            )}
          </button>

          <button
            type="button"
            onClick={() => handleNavigateTab('hadith')}
            className={`relative flex flex-col items-center justify-center gap-1 transition-colors ${
              activeTab === 'hadith' ? 'text-[#f3cf68]' : 'text-[#dbe7e2] hover:text-white'
            }`}
          >
            <Layers className="w-5 h-5" />
            <span className="text-[11px] font-bold whitespace-nowrap">الحديث</span>
            {activeTab === 'hadith' && (
              <span className="absolute bottom-1 w-11 h-1 rounded-full gold-gradient-bg" />
            )}
          </button>

          <button
            type="button"
            onClick={() => handleNavigateTab('history', { historySubTab: 'prophets' })}
            className={`relative flex flex-col items-center justify-center gap-1 transition-colors ${
              activeTab === 'history' ? 'text-[#f3cf68]' : 'text-[#dbe7e2] hover:text-white'
            }`}
          >
            <ScrollText className="w-5 h-5" />
            <span className="text-[11px] font-bold whitespace-nowrap">السيرة</span>
            {activeTab === 'history' && (
              <span className="absolute bottom-1 w-11 h-1 rounded-full gold-gradient-bg" />
            )}
          </button>

          <button
            type="button"
            onClick={() => handleNavigateTab('adhkar')}
            className={`relative flex flex-col items-center justify-center gap-1 transition-colors ${
              activeTab === 'adhkar' ? 'text-[#f3cf68]' : 'text-[#dbe7e2] hover:text-white'
            }`}
          >
            <Sparkles className="w-5 h-5" />
            <span className="text-[11px] font-bold whitespace-nowrap">الأذكار</span>
            {activeTab === 'adhkar' && (
              <span className="absolute bottom-1 w-11 h-1 rounded-full gold-gradient-bg" />
            )}
          </button>
        </div>
      </nav>

      {/* Modals */}
      <MosqueDisplayModal
        open={mosqueDisplayOpen}
        city={city}
        dayData={dayData}
        adjustedTimings={adjustedTimings}
        onClose={() => setMosqueDisplayOpen(false)}
      />

      <QiblaModal open={qiblaOpen} city={city} onClose={() => setQiblaOpen(false)} />

      <PrayerTuningModal
        open={tuningOpen}
        baseTimings={dayData.timings}
        offsets={offsets}
        cityAr={city.ar}
        onChangeOffsets={handleChangeOffsets}
        onClose={() => setTuningOpen(false)}
      />

      <QuoteCardModal
        open={Boolean(quoteModalData)}
        quote={quoteModalData || DAILY_QUOTES[0]}
        onClose={() => setQuoteModalData(null)}
      />
    </div>
  );
}

export default App;
