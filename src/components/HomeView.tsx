import React, { useState } from 'react';
import {
  BellRing,
  BookOpenText,
  Calendar,
  CalendarCheck,
  ChevronLeft,
  ChevronRight,
  Compass,
  MapPin,
  Mic,
  Monitor,
  Moon,
  ScrollText,
  Share2,
  SlidersHorizontal,
  Sun,
  Sunrise,
  Sunset,
  VolumeX,
} from 'lucide-react';
import {
  AdhkarSubTab,
  DailyQuote,
  HistorySubTab,
  LibyanCity,
  MainTab,
  PrayerDayData,
  PrayerKey,
  PrayerOffsets,
  PrayerTimings,
  QuranSubSection,
} from '../types';
import { LIBYAN_CITIES } from '../lib/cities';
import { PRAYER_LABELS, PRAYER_ORDER, getNextPrayerCountdown } from '../lib/prayerTimes';
import { calculateQiblaBearing } from '../lib/qibla';
import { DAILY_QUOTES } from '../data/dailyQuotes';
import {
  HadithBookIllustration,
  IslamicStarDivider,
  ManaratLogoEmblem,
  QiblaCompassBadge,
  QuranStandIllustration,
  TasbihIllustration,
} from './IslamicArtwork';
import { PWAInstallButton } from './PWAControls';

interface HomeViewProps {
  city: LibyanCity;
  onSelectCity: (city: LibyanCity) => void;
  dayData: PrayerDayData;
  adjustedTimings: PrayerTimings;
  offsets: PrayerOffsets;
  now: Date;
  isAdhanPlaying: boolean;
  onTestAlertAndAdhan: () => void;
  onStopAdhan: () => void;
  onOpenMosqueDisplay: () => void;
  onOpenQibla: () => void;
  onOpenTuning: () => void;
  onNavigateTab: (
    tab: MainTab,
    options?: {
      adhkarSubTab?: AdhkarSubTab;
      quranSection?: QuranSubSection;
      quranMode?: 'mushaf' | 'cards';
      openKhatmah?: boolean;
      historySubTab?: HistorySubTab;
    }
  ) => void;
  onOpenQuoteCard: (quote: DailyQuote) => void;
}

const PRAYER_ICONS: Record<PrayerKey, React.ReactNode> = {
  Fajr: <Sunrise className="w-4 h-4" />,
  Dhuhr: <Sun className="w-4 h-4" />,
  Asr: <Sun className="w-4 h-4" />,
  Maghrib: <Sunset className="w-4 h-4" />,
  Isha: <Moon className="w-4 h-4" />,
};

const ASSET_HEADER_MOSQUE = '/src/assets/images/mosque_header_night_1797267867486.jpg';
const ASSET_HERO_MOSQUE = '/src/assets/images/mosque_hero_backdrop_1797267866139.jpg';
const ASSET_QURAN_CARD = '/src/assets/images/card_quran_rahle_1797267866873.jpg';
const ASSET_HADITH_CARD = '/src/assets/images/card_hadith_book_1797267866744.jpg';
const ASSET_TASBIH_CARD = '/src/assets/images/card_tasbih_beads_1797267868085.jpg';

const RealisticCardThumb: React.FC<{
  src: string;
  alt: string;
  fallback: React.ReactNode;
}> = ({ src, alt, fallback }) => {
  const [failed, setFailed] = useState(false);

  if (failed) {
    return (
      <div className="w-16 h-16 sm:w-20 sm:h-20 rounded-xl bg-[#05231b] border border-[#d4af37]/30 flex items-center justify-center shrink-0">
        {fallback}
      </div>
    );
  }

  return (
    <div className="relative w-16 h-16 sm:w-20 sm:h-20 rounded-xl overflow-hidden border border-[#d4af37]/40 bg-[#072e24] shadow-[0_6px_16px_rgba(0,0,0,0.45)] shrink-0">
      <img
        src={src}
        alt={alt}
        referrerPolicy="no-referrer"
        onError={() => setFailed(true)}
        className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-105"
      />
      <div className="absolute inset-0 bg-gradient-to-t from-[#05261e]/40 via-transparent to-transparent pointer-events-none" />
    </div>
  );
};

export const HomeView: React.FC<HomeViewProps> = ({
  city,
  onSelectCity,
  dayData,
  adjustedTimings,
  now,
  isAdhanPlaying,
  onTestAlertAndAdhan,
  onStopAdhan,
  onOpenMosqueDisplay,
  onOpenQibla,
  onOpenTuning,
  onNavigateTab,
  onOpenQuoteCard,
}) => {
  const [cityMenuOpen, setCityMenuOpen] = useState(false);
  const [quoteIdx, setQuoteIdx] = useState(0);
  const [headerImgFailed, setHeaderImgFailed] = useState(false);
  const [heroImgFailed, setHeroImgFailed] = useState(false);

  const nextInfo = getNextPrayerCountdown(adjustedTimings, now, city.timeZone);
  const qiblaBearing = calculateQiblaBearing(city.lat, city.lng);
  const currentQuote = DAILY_QUOTES[quoteIdx] || DAILY_QUOTES[0];

  return (
    <div className="space-y-4 pb-6">
      {/* 1. Photorealistic Illuminated Mosque Header Banner */}
      <header className="relative overflow-hidden rounded-b-3xl border-b border-[#d4af37]/45 bg-[#05261e] shadow-xl">
        {!headerImgFailed && (
          <img
            src={ASSET_HEADER_MOSQUE}
            alt="مسجد منارة ليبيا ليلاً"
            referrerPolicy="no-referrer"
            onError={() => setHeaderImgFailed(true)}
            className="absolute inset-0 w-full h-full object-cover object-center opacity-75 pointer-events-none select-none"
          />
        )}
        <div className="absolute inset-0 bg-gradient-to-b from-[#041d17]/75 via-[#05261e]/45 to-[#05261e] pointer-events-none" />
        <div className="absolute inset-0 bg-gradient-to-l from-[#05261e]/85 via-[#05261e]/35 to-transparent pointer-events-none" />

        <div className="relative z-10 max-w-5xl mx-auto px-4 pt-5 pb-4 space-y-4">
          <div className="flex items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <ManaratLogoEmblem className="w-16 h-16 sm:w-20 sm:h-20 shrink-0 drop-shadow-[0_3px_12px_rgba(212,175,55,0.45)]" />
              <div className="space-y-0.5">
                <h1 className="text-3xl sm:text-4xl font-extrabold gold-text-gradient leading-tight drop-shadow-[0_2px_8px_rgba(0,0,0,0.75)]">
                  منارة ليبيا
                </h1>
                <p className="text-xs sm:text-sm font-semibold text-[#fae29c] drop-shadow">
                  منارة الهداية .. وخدمة الأمة
                </p>
              </div>
            </div>

            <button
              type="button"
              onClick={onOpenQibla}
              className="flex flex-col items-center gap-1 min-w-[56px] min-h-[56px] rounded-2xl p-1 transition-transform active:scale-95"
              aria-label="فتح بوصلة القبلة"
            >
              <QiblaCompassBadge
                bearingDeg={qiblaBearing}
                className="w-13 h-13 sm:w-14 sm:h-14 drop-shadow-[0_4px_10px_rgba(0,0,0,0.65)]"
              />
              <span className="text-xs font-bold text-[#fae29c] drop-shadow">قبلة</span>
            </button>
          </div>

          <IslamicStarDivider />

          <div className="flex flex-wrap items-center justify-between gap-2.5">
            <div className="relative">
              <button
                type="button"
                onClick={() => setCityMenuOpen((prev) => !prev)}
                className="min-h-[42px] flex items-center gap-2 rounded-full border border-[#d4af37]/65 bg-[#041e18]/90 px-4 py-1.5 text-xs sm:text-sm font-bold text-[#f8f5ec] hover:border-[#fae29c] transition-colors shadow-md"
              >
                <MapPin className="w-4 h-4 text-[#f3cf68]" />
                <span>{city.ar}، {city.countryAr}</span>
              </button>

              {cityMenuOpen && (
                <div className="absolute right-0 mt-2 w-60 max-h-72 overflow-y-auto rounded-2xl border border-[#d4af37]/65 bg-[#062920] p-1.5 shadow-2xl z-40">
                  {LIBYAN_CITIES.map((c) => (
                    <button
                      key={c.id}
                      type="button"
                      onClick={() => {
                        onSelectCity(c);
                        setCityMenuOpen(false);
                      }}
                      className={`w-full min-h-[40px] flex items-center justify-between rounded-xl px-3 text-sm font-semibold transition-colors ${
                        c.id === city.id
                          ? 'bg-[#125140] text-[#fae29c]'
                          : 'text-[#e8f2ee] hover:bg-[#0c3f32]'
                      }`}
                    >
                      <span>{c.ar}</span>
                      <span className="text-[11px] text-[#a7c8bc]">{c.countryAr}</span>
                    </button>
                  ))}
                </div>
              )}
            </div>

            <div className="flex items-center gap-2 flex-wrap">
              <PWAInstallButton />
              <div className="min-h-[42px] flex items-center gap-2 rounded-full border border-[#d4af37]/65 bg-[#041e18]/90 px-4 py-1.5 text-xs sm:text-sm font-bold text-[#f8f5ec] shadow-md">
                <Calendar className="w-4 h-4 text-[#f3cf68]" />
                <span>{dayData.hijriFormatted}</span>
              </div>
            </div>
          </div>
        </div>
      </header>

      <div className="max-w-5xl mx-auto px-3 sm:px-4 space-y-4">
        {/* 2. Hero Prayer Times & Smart Mosque Display Card */}
        <section className="relative pt-3">
          <div className="flex justify-center -mb-[1px] pointer-events-none" aria-hidden="true">
            <svg viewBox="0 0 360 32" className="w-72 h-7 text-[#083126]">
              <path
                d="M10 32 C95 30, 145 16, 180 2 C215 16, 265 30, 350 32 Z"
                fill="currentColor"
                stroke="#d4af37"
                strokeWidth="1.8"
              />
            </svg>
          </div>

          <div className="relative overflow-hidden rounded-3xl border-[1.5px] border-[#d4af37]/80 bg-[#06281f] shadow-[0_14px_34px_rgba(0,0,0,0.5)]">
            <div className="relative overflow-hidden px-4 pt-4 pb-4 text-center">
              {!heroImgFailed && (
                <img
                  src={ASSET_HERO_MOSQUE}
                  alt="منظر المسجد الجامع"
                  referrerPolicy="no-referrer"
                  onError={() => setHeroImgFailed(true)}
                  className="absolute inset-0 w-full h-full object-cover object-center opacity-55 pointer-events-none select-none"
                />
              )}
              <div className="absolute inset-0 bg-gradient-to-b from-[#072c22]/65 via-[#062920]/55 to-[#05241c] pointer-events-none" />

              <div className="relative z-10">
                <div className="flex items-center justify-between mb-1">
                  <span className="text-[11px] font-semibold text-[#dcebe4] drop-shadow">
                    {dayData.weekdayAr}
                  </span>
                  <button
                    type="button"
                    onClick={onOpenTuning}
                    className="min-h-[34px] flex items-center gap-1 rounded-lg border border-[#d4af37]/45 bg-[#041f18]/85 px-2.5 text-[11px] font-bold text-[#f3cf68] hover:bg-[#0d4335]"
                  >
                    <SlidersHorizontal className="w-3.5 h-3.5" />
                    <span>ضبط الدقائق</span>
                  </button>
                </div>

                <div className="flex items-center justify-center gap-2 text-lg sm:text-xl font-bold text-white drop-shadow">
                  <span>{nextInfo.nextLabel} بعد</span>
                  <svg
                    viewBox="0 0 36 28"
                    className="w-6 h-5 text-[#f3cf68]"
                    fill="currentColor"
                    aria-hidden="true"
                  >
                    <path d="M6 26 V16 H10 V26 Z M10 26 V14 C10 9, 20 9, 20 14 V26 Z M20 26 V17 H24 V26 Z M26 26 V7 L28 2 L30 7 V26 Z" />
                  </svg>
                </div>

                <div className="mt-1 text-4xl sm:text-5xl font-extrabold font-tabular gold-text-gradient tracking-wider drop-shadow-[0_3px_10px_rgba(0,0,0,0.8)]">
                  {nextInfo.countdown}
                </div>
              </div>
            </div>

            <div className="grid grid-cols-5 border-t border-b border-[#d4af37]/35 bg-[#05241c] divide-x divide-x-reverse divide-[#d4af37]/25">
              {PRAYER_ORDER.map((key) => {
                const isNext = nextInfo.nextPrayer === key;
                return (
                  <div
                    key={key}
                    className={`py-3 px-1 flex flex-col items-center justify-center text-center gap-1 ${
                      isNext ? 'bg-[#0e4537]' : ''
                    }`}
                  >
                    <span className={isNext ? 'text-[#f3cf68]' : 'text-[#dce9e4]'}>
                      {PRAYER_ICONS[key]}
                    </span>
                    <span
                      className={`text-xs sm:text-sm font-bold ${
                        isNext ? 'text-[#f3cf68]' : 'text-[#f2f6f4]'
                      }`}
                    >
                      {PRAYER_LABELS[key]}
                    </span>
                    <span
                      className={`text-xs sm:text-sm font-extrabold font-tabular ${
                        isNext ? 'text-[#fae29c]' : 'text-[#e5eee9]'
                      }`}
                    >
                      {adjustedTimings[key]}
                    </span>
                  </div>
                );
              })}
            </div>

            <div className="p-3 sm:p-4 bg-[#05241c]">
              <button
                type="button"
                onClick={onOpenMosqueDisplay}
                className="w-full min-h-[52px] rounded-full gold-gradient-bg px-4 py-2 flex items-center justify-between shadow-lg transition-transform active:scale-[0.99]"
              >
                <div className="flex items-center gap-2.5 text-[#06241b] font-extrabold text-sm sm:text-base pr-2">
                  <Monitor className="w-5 h-5" />
                  <span>وضع شاشة المسجد الذكية</span>
                </div>
                <div className="w-16 h-9 rounded-full bg-[#0a6b4d] p-1 flex items-center justify-end border border-[#053b29]">
                  <span className="w-7 h-7 rounded-full bg-white shadow-md block" />
                </div>
              </button>
            </div>
          </div>
        </section>

        {/* 3. Primary Photorealistic 2x2 Feature Cards Grid (Strictly Quran, Hadith, Talqeen, Adhkar) */}
        <section className="grid grid-cols-2 gap-3 sm:gap-4" aria-label="الأقسام الرئيسية">
          <button
            type="button"
            onClick={() => onNavigateTab('quran', { quranSection: 'reader', quranMode: 'mushaf' })}
            className="group relative overflow-hidden rounded-2xl border border-[#d4af37]/70 bg-gradient-to-br from-[#0b3e31] via-[#072e24] to-[#041e17] p-3 sm:p-4 flex items-center justify-between gap-2 text-right min-h-[108px] shadow-[0_10px_24px_rgba(0,0,0,0.4)] hover:border-[#fae29c] transition-colors"
          >
            <div className="flex flex-col items-start justify-center gap-1 flex-1 z-10">
              <span className="text-sm sm:text-base font-extrabold text-white leading-snug">
                القرآن الكريم
              </span>
              <span className="text-xs sm:text-sm font-semibold text-[#e7c86d]">
                رواية قالون عن نافع
              </span>
            </div>
            <RealisticCardThumb
              src={ASSET_QURAN_CARD}
              alt="القرآن الكريم برواية قالون عن نافع"
              fallback={<QuranStandIllustration className="w-12 h-12" />}
            />
            <span
              className="w-6 h-6 rounded-full bg-[#e3be58] text-[#05261e] flex items-center justify-center shrink-0 shadow"
              aria-hidden="true"
            >
              <ChevronLeft className="w-4 h-4" />
            </span>
          </button>

          <button
            type="button"
            onClick={() => onNavigateTab('hadith')}
            className="group relative overflow-hidden rounded-2xl border border-[#d4af37]/70 bg-gradient-to-br from-[#0b3e31] via-[#072e24] to-[#041e17] p-3 sm:p-4 flex items-center justify-between gap-2 text-right min-h-[108px] shadow-[0_10px_24px_rgba(0,0,0,0.4)] hover:border-[#fae29c] transition-colors"
          >
            <div className="flex flex-col items-start justify-center gap-1 flex-1 z-10">
              <span className="text-sm sm:text-base font-extrabold text-white leading-snug">
                موسوعة
              </span>
              <span className="text-sm sm:text-base font-extrabold text-white leading-snug">
                الحديث النبوي
              </span>
            </div>
            <RealisticCardThumb
              src={ASSET_HADITH_CARD}
              alt="موسوعة الحديث النبوي"
              fallback={<HadithBookIllustration className="w-12 h-12" />}
            />
            <span
              className="w-6 h-6 rounded-full bg-[#e3be58] text-[#05261e] flex items-center justify-center shrink-0 shadow"
              aria-hidden="true"
            >
              <ChevronLeft className="w-4 h-4" />
            </span>
          </button>

          <button
            type="button"
            onClick={() => onNavigateTab('quran', { quranSection: 'talqeen' })}
            className="group relative overflow-hidden rounded-2xl border border-[#d4af37]/70 bg-gradient-to-br from-[#0b3e31] via-[#072e24] to-[#041e17] p-3 sm:p-4 flex items-center justify-between gap-2 text-right min-h-[108px] shadow-[0_10px_24px_rgba(0,0,0,0.4)] hover:border-[#fae29c] transition-colors"
          >
            <div className="flex flex-col items-start justify-center gap-1 flex-1 z-10">
              <span className="text-sm sm:text-base font-extrabold text-white leading-snug">
                التلقين القرآني للحفظ
              </span>
              <span className="text-xs sm:text-sm font-semibold text-[#e7c86d] leading-snug">
                والمصحح الصوتي الذكي
              </span>
            </div>
            <div className="w-16 h-16 sm:w-20 sm:h-20 rounded-xl border border-[#d4af37]/45 bg-gradient-to-b from-[#125140] to-[#05231b] flex items-center justify-center shrink-0 shadow-[0_6px_16px_rgba(0,0,0,0.45)]">
              <Mic className="w-8 h-8 text-[#fae29c]" />
            </div>
            <span
              className="w-6 h-6 rounded-full bg-[#e3be58] text-[#05261e] flex items-center justify-center shrink-0 shadow"
              aria-hidden="true"
            >
              <ChevronLeft className="w-4 h-4" />
            </span>
          </button>

          <button
            type="button"
            onClick={() => onNavigateTab('adhkar', { adhkarSubTab: 'adhkar' })}
            className="group relative overflow-hidden rounded-2xl border border-[#d4af37]/70 bg-gradient-to-br from-[#0b3e31] via-[#072e24] to-[#041e17] p-3 sm:p-4 flex items-center justify-between gap-2 text-right min-h-[108px] shadow-[0_10px_24px_rgba(0,0,0,0.4)] hover:border-[#fae29c] transition-colors"
          >
            <div className="flex flex-col items-start justify-center gap-1 flex-1 z-10">
              <span className="text-sm sm:text-base font-extrabold text-white leading-snug">
                الأذكار والسبحة
              </span>
              <span className="text-xs sm:text-sm font-semibold text-[#e7c86d]">
                الإلكترونية
              </span>
            </div>
            <RealisticCardThumb
              src={ASSET_TASBIH_CARD}
              alt="الأذكار والسبحة الإلكترونية"
              fallback={<TasbihIllustration className="w-12 h-12" />}
            />
            <span
              className="w-6 h-6 rounded-full bg-[#e3be58] text-[#05261e] flex items-center justify-center shrink-0 shadow"
              aria-hidden="true"
            >
              <ChevronLeft className="w-4 h-4" />
            </span>
          </button>
        </section>

        {/* 4. Secondary Quick-Access Cards (Mushaf Continuous, Alerts/Adhan Test, Khatmah, Qibla) */}
        <section className="grid grid-cols-2 lg:grid-cols-4 gap-3" aria-label="بطاقات الوصول السريع">
          <button
            type="button"
            onClick={() => onNavigateTab('quran', { quranSection: 'reader', quranMode: 'mushaf' })}
            className="rounded-2xl border border-[#d4af37]/50 bg-gradient-to-b from-[#09382c] to-[#05221a] p-3.5 text-right space-y-1.5 shadow-lg hover:border-[#fae29c] transition-colors"
          >
            <div className="flex items-center justify-between text-[#f3cf68]">
              <BookOpenText className="w-5 h-5" />
              <ChevronLeft className="w-4 h-4 text-[#d4af37]" />
            </div>
            <div className="text-sm font-extrabold text-white">مصحف القراءة المتصلة</div>
            <p className="text-[11px] text-[#b8d8cc]">صفحة رسمية متصلة للتلاوة</p>
          </button>

          <button
            type="button"
            onClick={isAdhanPlaying ? onStopAdhan : onTestAlertAndAdhan}
            className="rounded-2xl border border-[#d4af37]/50 bg-gradient-to-b from-[#09382c] to-[#05221a] p-3.5 text-right space-y-1.5 shadow-lg hover:border-[#fae29c] transition-colors"
          >
            <div className="flex items-center justify-between text-[#f3cf68]">
              {isAdhanPlaying ? <VolumeX className="w-5 h-5 text-red-300" /> : <BellRing className="w-5 h-5" />}
              <ChevronLeft className="w-4 h-4 text-[#d4af37]" />
            </div>
            <div className="text-sm font-extrabold text-white">
              {isAdhanPlaying ? 'إيقاف صوت الأذان' : 'تجربة الإشعار والأذان 🔔'}
            </div>
            <p className="text-[11px] text-[#b8d8cc]">
              {isAdhanPlaying ? 'اضغط لإسكات الأذان الآن' : 'اختبار إشعار الصلاة والأذان'}
            </p>
          </button>

          <button
            type="button"
            onClick={() =>
              onNavigateTab('quran', { quranSection: 'reader', openKhatmah: true })
            }
            className="rounded-2xl border border-[#d4af37]/50 bg-gradient-to-b from-[#09382c] to-[#05221a] p-3.5 text-right space-y-1.5 shadow-lg hover:border-[#fae29c] transition-colors"
          >
            <div className="flex items-center justify-between text-[#f3cf68]">
              <CalendarCheck className="w-5 h-5" />
              <ChevronLeft className="w-4 h-4 text-[#d4af37]" />
            </div>
            <div className="text-sm font-extrabold text-white">منظّم الختمة الذكية</div>
            <p className="text-[11px] text-[#b8d8cc]">متابعة الورد اليومي للقرآن</p>
          </button>

          <button
            type="button"
            onClick={onOpenQibla}
            className="rounded-2xl border border-[#d4af37]/50 bg-gradient-to-b from-[#09382c] to-[#05221a] p-3.5 text-right space-y-1.5 shadow-lg hover:border-[#fae29c] transition-colors"
          >
            <div className="flex items-center justify-between text-[#f3cf68]">
              <Compass className="w-5 h-5" />
              <ChevronLeft className="w-4 h-4 text-[#d4af37]" />
            </div>
            <div className="text-sm font-extrabold text-white">بوصلة القبلة الشريفة</div>
            <p className="text-[11px] text-[#b8d8cc]">الاتجاه الدقيق عبر GPS</p>
          </button>
        </section>

        {/* 4b. Seerah, Prophets (25), Ghazawat & Sahaba Conquests Entry Card */}
        <section aria-label="السيرة والقصص التاريخية">
          <div className="rounded-2xl border border-[#d4af37]/65 bg-gradient-to-r from-[#083428] via-[#0a3e30] to-[#06271e] p-4 shadow-lg space-y-3">
            <div className="flex items-center justify-between gap-3">
              <div className="flex items-center gap-3">
                <div className="w-11 h-11 rounded-xl gold-gradient-bg text-[#05261e] flex items-center justify-center shrink-0">
                  <ScrollText className="w-6 h-6" />
                </div>
                <div>
                  <h2 className="text-base sm:text-lg font-extrabold text-[#fae29c]">
                    السيرة والقصص التاريخية
                  </h2>
                  <p className="text-xs text-[#cde2d9]">
                    قصص الـ 25 نبياً · غزوات الرسول ﷺ · فتوحات الصحابة (دون اتصال)
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => onNavigateTab('history', { historySubTab: 'prophets' })}
                className="min-h-[40px] px-4 rounded-xl gold-gradient-bg text-[#05261e] text-xs font-extrabold flex items-center gap-1 shrink-0"
              >
                <span>تصفح الكل</span>
                <ChevronLeft className="w-4 h-4" />
              </button>
            </div>

            <div className="grid grid-cols-3 gap-2">
              <button
                type="button"
                onClick={() => onNavigateTab('history', { historySubTab: 'prophets' })}
                className="min-h-[38px] rounded-xl border border-[#d4af37]/35 bg-[#05231b] px-2 text-xs font-bold text-[#fae29c] hover:border-[#fae29c]"
              >
                قصص الأنبياء (25)
              </button>
              <button
                type="button"
                onClick={() => onNavigateTab('history', { historySubTab: 'ghazawat' })}
                className="min-h-[38px] rounded-xl border border-[#d4af37]/35 bg-[#05231b] px-2 text-xs font-bold text-[#fae29c] hover:border-[#fae29c]"
              >
                غزوات الرسول ﷺ
              </button>
              <button
                type="button"
                onClick={() => onNavigateTab('history', { historySubTab: 'conquests' })}
                className="min-h-[38px] rounded-xl border border-[#d4af37]/35 bg-[#05231b] px-2 text-xs font-bold text-[#fae29c] hover:border-[#fae29c]"
              >
                فتوحات الصحابة
              </button>
            </div>
          </div>
        </section>

        {/* 5. Daily Verse / Hadith Quote Card */}
        <section className="relative overflow-hidden rounded-3xl border-[1.5px] border-[#d4af37]/75 bg-[#05221a] p-5 sm:p-6 text-center shadow-[0_12px_30px_rgba(0,0,0,0.45)]">
          {!heroImgFailed && (
            <img
              src={ASSET_HERO_MOSQUE}
              alt=""
              aria-hidden="true"
              referrerPolicy="no-referrer"
              className="absolute inset-0 w-full h-full object-cover object-bottom opacity-30 pointer-events-none select-none"
            />
          )}
          <div className="absolute inset-0 bg-gradient-to-b from-[#083026]/85 via-[#05221a]/80 to-[#041a14]/95 pointer-events-none" />
          <div className="absolute inset-0 islamic-lattice-pattern opacity-35 pointer-events-none" />

          <div className="relative z-10 space-y-3">
            <div className="flex items-center justify-center gap-3">
              <button
                type="button"
                onClick={() =>
                  setQuoteIdx((prev) => (prev - 1 + DAILY_QUOTES.length) % DAILY_QUOTES.length)
                }
                className="min-h-[36px] min-w-[36px] flex items-center justify-center rounded-full border border-[#d4af37]/35 bg-[#05231b]/90 text-[#e7c86d]"
                aria-label="الاقتباس السابق"
              >
                <ChevronRight className="w-4 h-4" />
              </button>
              <div className="flex items-center gap-2 flex-1 max-w-xs">
                <div className="h-[1px] flex-1 bg-[#d4af37]/55" />
                <span className="text-sm sm:text-base font-bold text-[#f3cf68]">
                  {currentQuote.leadIn}
                </span>
                <div className="h-[1px] flex-1 bg-[#d4af37]/55" />
              </div>
              <button
                type="button"
                onClick={() => setQuoteIdx((prev) => (prev + 1) % DAILY_QUOTES.length)}
                className="min-h-[36px] min-w-[36px] flex items-center justify-center rounded-full border border-[#d4af37]/35 bg-[#05231b]/90 text-[#e7c86d]"
                aria-label="الاقتباس التالي"
              >
                <ChevronLeft className="w-4 h-4" />
              </button>
            </div>

            <blockquote className="font-amiri text-2xl sm:text-3xl font-bold text-white leading-relaxed py-1 drop-shadow">
              {currentQuote.text}
            </blockquote>

            <p className="text-sm font-bold text-[#f3cf68]">{currentQuote.source}</p>

            <div className="pt-1 flex justify-center">
              <button
                type="button"
                onClick={() => onOpenQuoteCard(currentQuote)}
                className="min-h-[46px] px-7 rounded-full gold-gradient-bg text-[#05261e] font-extrabold text-sm sm:text-base flex items-center gap-2 shadow-lg hover:brightness-105 transition"
              >
                <Share2 className="w-4 h-4" />
                <span>تصميم بطاقة للمشاركة</span>
              </button>
            </div>
          </div>
        </section>

        <footer className="text-center pt-1 pb-2">
          <p className="text-xs text-[#9cbcb0]">
            منارة ليبيا — منارة الهداية وخدمة الأمة · تطوير NOVA COMPANY
          </p>
        </footer>
      </div>
    </div>
  );
};
