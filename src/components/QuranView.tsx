import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowRight,
  BookOpen,
  BookOpenText,
  CalendarCheck,
  Eye,
  EyeOff,
  Headphones,
  LayoutList,
  Loader2,
  Mic,
  Pause,
  Play,
  Search,
  Share2,
  Volume2,
} from 'lucide-react';
import { SURAHS_META } from '../data/surahs';
import { fetchSurahWithTafseer, loadKhatmahPlan, saveKhatmahPlan } from '../lib/quranApi';
import { QURAN_RECITERS, getAyahAudioUrl, getReciterById } from '../lib/reciters';
import {
  DailyQuote,
  KhatmahPlan,
  QuranAyah,
  QuranRiwayah,
  QuranSubSection,
  ReciterId,
  SurahMeta,
} from '../types';
import { TalqeenStudio } from './TalqeenStudio';

interface QuranViewProps {
  initialSection?: QuranSubSection;
  initialReaderMode?: 'mushaf' | 'cards';
  initialShowKhatmah?: boolean;
  activeSurahAudioNumber: number | null;
  activeReciterId: ReciterId;
  isSurahAudioPlaying: boolean;
  onPlayFullSurah: (surahNumber: number, reciterId?: ReciterId) => void;
  onChangeReciter: (reciterId: ReciterId) => void;
  onOpenQuoteCard: (quote: DailyQuote) => void;
}

function normalizeArabicForSearch(text: string): string {
  return text
    .replace(/[\u064B-\u065F\u0670\u06D6-\u06ED]/g, '')
    .replace(/[أإآ]/g, 'ا')
    .replace(/ة/g, 'ه')
    .replace(/ى/g, 'ي')
    .trim();
}

export const QuranView: React.FC<QuranViewProps> = ({
  initialSection = 'reader',
  initialReaderMode = 'mushaf',
  initialShowKhatmah = false,
  activeSurahAudioNumber,
  activeReciterId,
  isSurahAudioPlaying,
  onPlayFullSurah,
  onChangeReciter,
  onOpenQuoteCard,
}) => {
  const [section, setSection] = useState<QuranSubSection>(initialSection);
  const [selectedSurah, setSelectedSurah] = useState<SurahMeta | null>(null);
  const [riwayah, setRiwayah] = useState<QuranRiwayah>('qaloon');
  const [readerMode, setReaderMode] = useState<'mushaf' | 'cards'>(initialReaderMode);
  const [mushafPaperTheme, setMushafPaperTheme] = useState<'parchment' | 'emerald'>('parchment');
  const [searchQuery, setSearchQuery] = useState('');
  const [ayahs, setAyahs] = useState<QuranAyah[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [showTafseerAll, setShowTafseerAll] = useState(false);
  const [expandedTafseer, setExpandedTafseer] = useState<Record<number, boolean>>({});
  const [selectedMushafAyahIdx, setSelectedMushafAyahIdx] = useState<number | null>(null);
  const [hifzMode, setHifzMode] = useState(false);
  const [revealedAyahs, setRevealedAyahs] = useState<Record<number, boolean>>({});
  const [fontSizePx, setFontSizePx] = useState(25);

  // Per-verse audio playback (for study / clicking a single Ayah)
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const [playingAyahIdx, setPlayingAyahIdx] = useState<number | null>(null);
  const [isAyahPaused, setIsAyahPaused] = useState(false);

  const [showKhatmah, setShowKhatmah] = useState(initialShowKhatmah);
  const [khatmah, setKhatmah] = useState<KhatmahPlan>(() => loadKhatmahPlan());

  useEffect(() => {
    setSection(initialSection);
  }, [initialSection]);

  useEffect(() => {
    setReaderMode(initialReaderMode);
  }, [initialReaderMode]);

  useEffect(() => {
    if (initialShowKhatmah) setShowKhatmah(true);
  }, [initialShowKhatmah]);

  useEffect(() => {
    saveKhatmahPlan(khatmah);
  }, [khatmah]);

  useEffect(() => {
    if (!selectedSurah) return;
    let active = true;
    setLoading(true);
    setError(null);
    setPlayingAyahIdx(null);
    setSelectedMushafAyahIdx(null);
    setIsAyahPaused(false);
    setRevealedAyahs({});
    if (audioRef.current) {
      audioRef.current.pause();
    }

    fetchSurahWithTafseer(selectedSurah.number, riwayah)
      .then((list) => {
        if (!active) return;
        setAyahs(list);
      })
      .catch((err) => {
        if (!active) return;
        setError(err instanceof Error ? err.message : 'تعذر تحميل آيات السورة.');
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [selectedSurah, riwayah]);

  useEffect(() => {
    return () => {
      if (audioRef.current) {
        audioRef.current.pause();
      }
    };
  }, []);

  const filteredSurahs = useMemo(() => {
    const q = normalizeArabicForSearch(searchQuery).toLowerCase();
    if (!q) return SURAHS_META;
    return SURAHS_META.filter(
      (s) =>
        normalizeArabicForSearch(s.name).includes(q) ||
        s.englishName.toLowerCase().includes(q) ||
        String(s.number) === q
    );
  }, [searchQuery]);

  const playAyahAtIndex = (index: number) => {
    const target = ayahs[index];
    if (!target || !audioRef.current) return;
    setPlayingAyahIdx(index);
    setSelectedMushafAyahIdx(index);
    setIsAyahPaused(false);
    audioRef.current.src = getAyahAudioUrl(activeReciterMeta.ayahEdition, target.number);
    audioRef.current.play().catch(() => {
      setIsAyahPaused(true);
    });
  };

  const togglePlayPauseAyah = (index: number) => {
    if (!audioRef.current) return;
    if (playingAyahIdx === index) {
      if (audioRef.current.paused) {
        audioRef.current.play().catch(() => {});
        setIsAyahPaused(false);
      } else {
        audioRef.current.pause();
        setIsAyahPaused(true);
      }
      return;
    }
    playAyahAtIndex(index);
  };

  const handleAyahAudioEnded = () => {
    if (playingAyahIdx === null) return;
    const nextIdx = playingAyahIdx + 1;
    if (nextIdx < ayahs.length) {
      playAyahAtIndex(nextIdx);
    } else {
      setPlayingAyahIdx(null);
      setIsAyahPaused(false);
    }
  };

  const updateKhatmahPage = (newPage: number) => {
    const clamped = Math.max(1, Math.min(604, newPage));
    setKhatmah((prev) => ({
      ...prev,
      currentPage: clamped,
      dailyPagesTarget: Math.max(1, Math.ceil(604 / prev.targetDays)),
    }));
  };

  const jumpToKhatmahSurah = () => {
    const target = [...SURAHS_META].reverse().find((s) => s.startPage <= khatmah.currentPage);
    if (target) {
      setSelectedSurah(target);
      setSection('reader');
      setShowKhatmah(false);
    }
  };

  const khatmahProgressPercent = Math.min(100, Math.round((khatmah.currentPage / 604) * 100));
  const selectedMushafAyah =
    selectedMushafAyahIdx !== null ? ayahs[selectedMushafAyahIdx] : null;
  const activeReciterMeta = getReciterById(activeReciterId);

  return (
    <div className="max-w-5xl mx-auto px-3 sm:px-4 pt-4 pb-8 space-y-4">
      <audio ref={audioRef} onEnded={handleAyahAudioEnded} preload="none" />

      {/* Header & Top Section Switcher (Mushaf vs Talqeen) */}
      <div className="rounded-2xl border border-[#d4af37]/50 bg-[#072e24] p-4 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            {section === 'reader' && selectedSurah ? (
              <button
                type="button"
                onClick={() => {
                  if (audioRef.current) audioRef.current.pause();
                  setPlayingAyahIdx(null);
                  setSelectedSurah(null);
                }}
                className="min-h-[42px] px-3 flex items-center gap-1.5 rounded-xl border border-[#d4af37]/40 bg-[#05231b] text-xs font-bold text-[#fae29c]"
              >
                <ArrowRight className="w-4 h-4" />
                <span>الفهرس</span>
              </button>
            ) : null}
            <div>
              <h2 className="text-xl font-extrabold text-[#fae29c]">
                {section === 'talqeen'
                  ? 'التلقين القرآني للحفظ'
                  : selectedSurah
                  ? `سورة ${selectedSurah.name}`
                  : 'القرآن الكريم'}
              </h2>
              <p className="text-xs text-[#b8d8cc]">
                {section === 'talqeen'
                  ? 'تكرار الآيات مع الشيخ والتصحيح الصوتي الذكي عبر الميكروفون'
                  : selectedSurah
                  ? `${selectedSurah.revelationType} · ${selectedSurah.ayahsCount} آية · صفحة ${selectedSurah.startPage}`
                  : 'رواية قالون عن نافع ورواية حفص عن عاصم · تلاوة كاملة متصلة لستة قرّاء'}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={() => setShowKhatmah((v) => !v)}
            className="min-h-[42px] px-3.5 flex items-center gap-2 rounded-xl border border-[#d4af37]/55 bg-[#0a3c2f] text-xs font-bold text-[#fae29c]"
          >
            <CalendarCheck className="w-4 h-4" />
            <span>منظّم الختمة ({khatmahProgressPercent}%)</span>
          </button>
        </div>

        {/* Main Quran Section Tabs: Mushaf Reader vs Talqeen Studio */}
        <div className="grid grid-cols-2 gap-2 p-1 rounded-xl bg-[#041d17] border border-[#d4af37]/25">
          <button
            type="button"
            onClick={() => setSection('reader')}
            className={`min-h-[42px] px-2 rounded-lg text-xs sm:text-sm font-bold flex items-center justify-center gap-1.5 transition-colors ${
              section === 'reader'
                ? 'gold-gradient-bg text-[#05261e]'
                : 'text-[#cde2d9] hover:text-white'
            }`}
          >
            <BookOpenText className="w-4 h-4 shrink-0" />
            <span>المصحف والتلاوة المتصلة</span>
          </button>
          <button
            type="button"
            onClick={() => setSection('talqeen')}
            className={`min-h-[42px] px-2 rounded-lg text-xs sm:text-sm font-bold flex items-center justify-center gap-1.5 transition-colors ${
              section === 'talqeen'
                ? 'gold-gradient-bg text-[#05261e]'
                : 'text-[#cde2d9] hover:text-white'
            }`}
          >
            <Mic className="w-4 h-4 shrink-0" />
            <span>التلقين القرآني للحفظ</span>
          </button>
        </div>
      </div>

      {/* Smart Khatmah Planner Drawer */}
      {showKhatmah && (
        <section className="rounded-2xl border border-[#d4af37]/60 bg-[#083328] p-4 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h3 className="text-base font-extrabold text-[#fae29c]">منظّم الختمة الذكية</h3>
              <p className="text-xs text-[#b8d8cc]">
                الورد اليومي المقترح:{' '}
                <strong className="text-[#fae29c] font-tabular">
                  {Math.ceil(604 / khatmah.targetDays)}
                </strong>{' '}
                صفحة يومياً
              </p>
            </div>
            <button
              type="button"
              onClick={jumpToKhatmahSurah}
              className="min-h-[38px] px-3.5 rounded-xl gold-gradient-bg text-[#05261e] text-xs font-extrabold"
            >
              متابعة القراءة (ص {khatmah.currentPage})
            </button>
          </div>

          <div className="w-full h-3 rounded-full bg-[#041d17] overflow-hidden border border-[#d4af37]/30">
            <div
              className="h-full gold-gradient-bg transition-all duration-300"
              style={{ width: `${khatmahProgressPercent}%` }}
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <label className="block space-y-1">
              <span className="text-xs font-bold text-[#cde2d9]">مدة الختمة المستهدفة (أيام)</span>
              <select
                value={khatmah.targetDays}
                onChange={(e) => {
                  const days = Number(e.target.value) || 30;
                  setKhatmah((prev) => ({
                    ...prev,
                    targetDays: days,
                    dailyPagesTarget: Math.ceil(604 / days),
                  }));
                }}
                className="w-full min-h-[42px] rounded-xl border border-[#d4af37]/35 bg-[#041d17] px-3 text-sm text-white"
              >
                <option value={10}>10 أيام (61 صفحة/يوم)</option>
                <option value={15}>15 يوماً (41 صفحة/يوم)</option>
                <option value={30}>30 يوماً (20 صفحة/يوم)</option>
                <option value={60}>60 يوماً (10 صفحات/يوم)</option>
              </select>
            </label>

            <div className="space-y-1">
              <span className="text-xs font-bold text-[#cde2d9]">
                الصفحة الحالية:{' '}
                <span className="font-tabular text-[#fae29c]">{khatmah.currentPage}</span> / 604
              </span>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => updateKhatmahPage(khatmah.currentPage - 1)}
                  className="min-h-[42px] px-3 rounded-xl border border-[#d4af37]/35 bg-[#041d17] text-xs font-bold text-[#fae29c]"
                >
                  -1 صفحة
                </button>
                <input
                  type="number"
                  min={1}
                  max={604}
                  value={khatmah.currentPage}
                  onChange={(e) => updateKhatmahPage(Number(e.target.value) || 1)}
                  className="flex-1 min-h-[42px] rounded-xl border border-[#d4af37]/35 bg-[#041d17] px-3 text-center font-tabular text-sm text-white"
                />
                <button
                  type="button"
                  onClick={() => updateKhatmahPage(khatmah.currentPage + 5)}
                  className="min-h-[42px] px-3 rounded-xl border border-[#d4af37]/35 bg-[#041d17] text-xs font-bold text-[#fae29c]"
                >
                  +5 صفحات
                </button>
              </div>
            </div>
          </div>
        </section>
      )}

      {/* Either Talqeen Studio OR Quran Reader */}
      {section === 'talqeen' ? (
        <TalqeenStudio />
      ) : (
        <>
          {/* Clean Universal Riwayah + Continuous Reciter Strip */}
          <div className="rounded-2xl border border-[#d4af37]/40 bg-[#062920] p-3 space-y-2.5">
            <div className="grid grid-cols-2 gap-2 p-1 rounded-xl bg-[#041d17] border border-[#d4af37]/25">
              <button
                type="button"
                onClick={() => setRiwayah('qaloon')}
                className={`min-h-[38px] rounded-lg text-xs sm:text-sm font-bold transition-colors ${
                  riwayah === 'qaloon'
                    ? 'gold-gradient-bg text-[#05261e]'
                    : 'text-[#cde2d9] hover:text-white'
                }`}
              >
                رواية قالون عن نافع
              </button>
              <button
                type="button"
                onClick={() => setRiwayah('hafs')}
                className={`min-h-[38px] rounded-lg text-xs sm:text-sm font-bold transition-colors ${
                  riwayah === 'hafs'
                    ? 'gold-gradient-bg text-[#05261e]'
                    : 'text-[#cde2d9] hover:text-white'
                }`}
              >
                رواية حفص عن عاصم
              </button>
            </div>

            <div className="grid grid-cols-2 gap-2 p-1 rounded-xl bg-[#041d17] border border-[#d4af37]/25">
              <button
                type="button"
                onClick={() => setReaderMode('mushaf')}
                className={`min-h-[38px] px-2 rounded-lg text-xs font-bold flex items-center justify-center gap-1.5 transition-colors ${
                  readerMode === 'mushaf'
                    ? 'bg-[#125140] text-[#fae29c] border border-[#d4af37]/50'
                    : 'text-[#cde2d9] hover:text-white'
                }`}
              >
                <BookOpenText className="w-4 h-4 shrink-0" />
                <span>مصحف رسمي متصل</span>
              </button>
              <button
                type="button"
                onClick={() => setReaderMode('cards')}
                className={`min-h-[38px] px-2 rounded-lg text-xs font-bold flex items-center justify-center gap-1.5 transition-colors ${
                  readerMode === 'cards'
                    ? 'bg-[#125140] text-[#fae29c] border border-[#d4af37]/50'
                    : 'text-[#cde2d9] hover:text-white'
                }`}
              >
                <LayoutList className="w-4 h-4 shrink-0" />
                <span>آيات منفصلة (تفسير وتحفيظ)</span>
              </button>
            </div>

            {/* 4 Reciters Continuous Full-Surah Bar */}
            <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
              <div className="flex items-center gap-2 text-xs text-[#fae29c] font-bold">
                <Headphones className="w-4 h-4" />
                <span>التلاوة المتصلة:</span>
              </div>
              <div className="flex flex-wrap items-center gap-2 flex-1 justify-end">
                <select
                  value={activeReciterId}
                  onChange={(e) => onChangeReciter(e.target.value as ReciterId)}
                  aria-label="اختيار القارئ للتلاوة المتصلة"
                  className="min-h-[38px] rounded-xl border border-[#d4af37]/40 bg-[#041d17] px-3 text-xs font-bold text-[#fae29c]"
                >
                  {QURAN_RECITERS.map((r) => (
                    <option key={r.id} value={r.id}>
                      {r.nameAr} — {r.riwayahLabel}
                    </option>
                  ))}
                </select>
                {selectedSurah && (
                  <button
                    type="button"
                    onClick={() => onPlayFullSurah(selectedSurah.number, activeReciterId)}
                    className="min-h-[38px] px-3.5 rounded-xl gold-gradient-bg text-[#05261e] text-xs font-extrabold flex items-center gap-1.5"
                  >
                    {activeSurahAudioNumber === selectedSurah.number && isSurahAudioPlaying ? (
                      <Pause className="w-4 h-4" />
                    ) : (
                      <Play className="w-4 h-4" />
                    )}
                    <span>استماع للسورة كاملة</span>
                  </button>
                )}
              </div>
            </div>
          </div>

          {!selectedSurah ? (
            <div className="space-y-3">
              <div className="relative">
                <Search className="w-4 h-4 text-[#d4af37] absolute right-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="ابحث باسم السورة أو رقمها (مثال: البقرة، الكهف، 18)..."
                  className="w-full min-h-[46px] rounded-2xl border border-[#d4af37]/40 bg-[#06271f] pr-10 pl-4 text-sm text-white placeholder:text-[#90b5a8]"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                {filteredSurahs.map((s) => {
                  const isThisPlaying =
                    activeSurahAudioNumber === s.number && isSurahAudioPlaying;
                  return (
                    <div
                      key={s.number}
                      className="rounded-2xl border border-[#d4af37]/35 bg-[#072e24] hover:border-[#fae29c] p-3 flex items-center justify-between gap-2 transition-colors"
                    >
                      <button
                        type="button"
                        onClick={() => setSelectedSurah(s)}
                        className="flex-1 flex items-center gap-3 text-right min-h-[54px]"
                      >
                        <span className="w-10 h-10 rounded-xl bg-[#0a3e31] border border-[#d4af37]/45 flex items-center justify-center font-tabular text-sm font-extrabold text-[#fae29c] shrink-0">
                          {s.number}
                        </span>
                        <div>
                          <div className="font-amiri text-xl font-bold text-white leading-none">
                            {s.name}
                          </div>
                          <div className="text-xs text-[#a9c9bd] mt-1">
                            {s.revelationType} · <span className="font-tabular">{s.ayahsCount}</span> آية
                          </div>
                        </div>
                      </button>

                      <button
                        type="button"
                        onClick={() => onPlayFullSurah(s.number, activeReciterId)}
                        title={`استماع سورة ${s.name} بصوت ${activeReciterMeta.nameAr}`}
                        className={`min-h-[40px] min-w-[40px] rounded-xl flex items-center justify-center border shrink-0 ${
                          isThisPlaying
                            ? 'gold-gradient-bg text-[#05261e] border-transparent'
                            : 'border-[#d4af37]/35 bg-[#05231b] text-[#fae29c]'
                        }`}
                        aria-label={`استماع سورة ${s.name}`}
                      >
                        {isThisPlaying ? (
                          <Pause className="w-4 h-4" />
                        ) : (
                          <Play className="w-4 h-4" />
                        )}
                      </button>
                    </div>
                  );
                })}
              </div>
            </div>
          ) : (
            <div className="space-y-4">
              {/* Reader Toolbar */}
              <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-[#d4af37]/35 bg-[#06271f] p-3">
                <div className="flex flex-wrap items-center gap-2">
                  {readerMode === 'mushaf' ? (
                    <button
                      type="button"
                      onClick={() =>
                        setMushafPaperTheme((p) => (p === 'parchment' ? 'emerald' : 'parchment'))
                      }
                      className="min-h-[40px] px-3.5 rounded-xl border border-[#d4af37]/40 bg-[#05231b] text-xs font-bold text-[#fae29c]"
                    >
                      {mushafPaperTheme === 'parchment'
                        ? 'نمط المصحف الليلي'
                        : 'ورق المصحف الرسمي'}
                    </button>
                  ) : (
                    <>
                      <button
                        type="button"
                        onClick={() => setHifzMode((v) => !v)}
                        className={`min-h-[40px] px-3.5 flex items-center gap-1.5 rounded-xl border text-xs font-bold ${
                          hifzMode
                            ? 'border-[#fae29c] bg-[#125140] text-[#fae29c]'
                            : 'border-[#d4af37]/35 bg-[#05231b] text-[#d6e6df]'
                        }`}
                      >
                        {hifzMode ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                        <span>وضع التحفيظ</span>
                      </button>

                      <button
                        type="button"
                        onClick={() => setShowTafseerAll((v) => !v)}
                        className={`min-h-[40px] px-3.5 flex items-center gap-1.5 rounded-xl border text-xs font-bold ${
                          showTafseerAll
                            ? 'border-[#fae29c] bg-[#125140] text-[#fae29c]'
                            : 'border-[#d4af37]/35 bg-[#05231b] text-[#d6e6df]'
                        }`}
                      >
                        <BookOpen className="w-4 h-4" />
                        <span>التفسير الميسر</span>
                      </button>
                    </>
                  )}
                </div>

                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => setFontSizePx((s) => Math.max(18, s - 2))}
                    className="min-h-[38px] min-w-[38px] rounded-xl border border-[#d4af37]/35 bg-[#05231b] text-xs font-bold text-[#fae29c]"
                  >
                    أ-
                  </button>
                  <button
                    type="button"
                    onClick={() => setFontSizePx((s) => Math.min(38, s + 2))}
                    className="min-h-[38px] min-w-[38px] rounded-xl border border-[#d4af37]/35 bg-[#05231b] text-xs font-bold text-[#fae29c]"
                  >
                    أ+
                  </button>
                </div>
              </div>

              {loading ? (
                <div className="rounded-2xl border border-[#d4af37]/35 bg-[#072e24] p-10 flex flex-col items-center justify-center gap-3">
                  <Loader2 className="w-8 h-8 animate-spin text-[#f3cf68]" />
                  <p className="text-sm font-semibold text-[#cde2d9]">
                    جاري تحميل سورة {selectedSurah.name} (
                    {riwayah === 'qaloon' ? 'رواية قالون عن نافع' : 'رواية حفص عن عاصم'})...
                  </p>
                </div>
              ) : error ? (
                <div className="rounded-2xl border border-red-400/40 bg-[#072e24] p-6 text-center space-y-3">
                  <p className="text-sm font-semibold text-red-200">{error}</p>
                  <button
                    type="button"
                    onClick={() => setSelectedSurah({ ...selectedSurah })}
                    className="min-h-[42px] px-5 rounded-xl gold-gradient-bg text-[#05261e] text-xs font-bold"
                  >
                    إعادة المحاولة
                  </button>
                </div>
              ) : readerMode === 'mushaf' ? (
                <div className="space-y-4">
                  <div
                    className={`relative rounded-2xl p-2 sm:p-3 shadow-[0_14px_38px_rgba(0,0,0,0.5)] border-2 ${
                      mushafPaperTheme === 'parchment'
                        ? 'bg-[#f6ebd0] border-[#b78929]'
                        : 'bg-[#041f18] border-[#d4af37]'
                    }`}
                  >
                    <div
                      className={`rounded-xl border-2 p-4 sm:p-8 space-y-5 ${
                        mushafPaperTheme === 'parchment'
                          ? 'border-[#8f6818]/75 bg-[#fbf4e1] text-[#1c1608]'
                          : 'border-[#d4af37]/60 bg-[#06261d] text-[#fdf9ee]'
                      }`}
                    >
                      <div
                        className={`rounded-xl border-2 px-4 py-3 text-center flex flex-wrap items-center justify-between gap-2 ${
                          mushafPaperTheme === 'parchment'
                            ? 'border-[#a6791d] bg-gradient-to-r from-[#ecd8a4] via-[#f7ebc9] to-[#ecd8a4]'
                            : 'border-[#d4af37]/75 bg-gradient-to-r from-[#09362a] via-[#0e4a39] to-[#09362a]'
                        }`}
                      >
                        <span
                          className={`text-xs font-bold ${
                            mushafPaperTheme === 'parchment' ? 'text-[#5b410e]' : 'text-[#fae29c]'
                          }`}
                        >
                          {selectedSurah.revelationType}
                        </span>
                        <h3
                          className={`font-amiri text-2xl sm:text-3xl font-extrabold ${
                            mushafPaperTheme === 'parchment' ? 'text-[#2c1d05]' : 'text-[#fae29c]'
                          }`}
                        >
                          سُورَةُ {selectedSurah.name}
                        </h3>
                        <span
                          className={`text-xs font-bold font-tabular ${
                            mushafPaperTheme === 'parchment' ? 'text-[#5b410e]' : 'text-[#fae29c]'
                          }`}
                        >
                          آياتها {selectedSurah.ayahsCount}
                        </span>
                      </div>

                      {selectedSurah.number !== 9 && selectedSurah.number !== 1 && (
                        <p
                          className={`font-amiri text-2xl sm:text-3xl font-bold text-center ${
                            mushafPaperTheme === 'parchment' ? 'text-[#2a1d06]' : 'text-[#fae29c]'
                          }`}
                        >
                          بِسْمِ اللَّهِ الرَّحْمَٰنِ الرَّحِيمِ
                        </p>
                      )}

                      <div
                        dir="rtl"
                        style={{ fontSize: `${fontSizePx}px`, lineHeight: 2.15 }}
                        className="font-amiri text-justify select-text"
                      >
                        {ayahs.map((ayah, idx) => {
                          const isActive =
                            playingAyahIdx === idx || selectedMushafAyahIdx === idx;
                          return (
                            <React.Fragment key={ayah.number}>
                              <span
                                onClick={() => setSelectedMushafAyahIdx(idx)}
                                className={`cursor-pointer rounded px-1 transition-colors ${
                                  isActive
                                    ? mushafPaperTheme === 'parchment'
                                      ? 'bg-[#e3be58]/40 text-[#0f0a02]'
                                      : 'bg-[#135946] text-[#fae29c]'
                                    : ''
                                }`}
                              >
                                {ayah.text}
                              </span>{' '}
                              <span
                                onClick={() => setSelectedMushafAyahIdx(idx)}
                                className={`inline-flex items-center justify-center mx-1 font-tabular text-[0.72em] font-bold cursor-pointer select-none ${
                                  mushafPaperTheme === 'parchment'
                                    ? 'text-[#966a12]'
                                    : 'text-[#f3cf68]'
                                }`}
                                aria-label={`آية ${ayah.numberInSurah}`}
                              >
                                ﴿{ayah.numberInSurah}﴾
                              </span>{' '}
                            </React.Fragment>
                          );
                        })}
                      </div>

                      <div
                        className={`pt-3 border-t flex items-center justify-between text-xs font-bold ${
                          mushafPaperTheme === 'parchment'
                            ? 'border-[#b78929]/45 text-[#5c4310]'
                            : 'border-[#d4af37]/30 text-[#e7c86d]'
                        }`}
                      >
                        <span>
                          {riwayah === 'qaloon' ? 'رواية قالون عن نافع' : 'رواية حفص عن عاصم'}
                        </span>
                        <span className="font-tabular">
                          الجزء {ayahs[0]?.juz || 1} · صفحة {ayahs[0]?.page || selectedSurah.startPage}
                        </span>
                      </div>
                    </div>
                  </div>

                  {selectedMushafAyah && selectedMushafAyahIdx !== null && (
                    <div className="rounded-2xl border border-[#d4af37]/60 bg-[#072e24] p-4 space-y-2.5 shadow-xl">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <span className="text-xs font-bold text-[#fae29c]">
                          الآية {selectedMushafAyah.numberInSurah} · سورة {selectedSurah.name}
                        </span>
                        <div className="flex items-center gap-2">
                          <button
                            type="button"
                            onClick={() => togglePlayPauseAyah(selectedMushafAyahIdx)}
                            className="min-h-[36px] px-3 rounded-xl gold-gradient-bg text-[#05261e] text-xs font-extrabold flex items-center gap-1.5"
                          >
                            {playingAyahIdx === selectedMushafAyahIdx && !isAyahPaused ? (
                              <Pause className="w-3.5 h-3.5" />
                            ) : (
                              <Volume2 className="w-3.5 h-3.5" />
                            )}
                            <span>تلاوة الآية</span>
                          </button>
                          <button
                            type="button"
                            onClick={() =>
                              onOpenQuoteCard({
                                id: `ayah-${selectedSurah.number}-${selectedMushafAyah.numberInSurah}`,
                                kind: 'quran',
                                leadIn: 'قال تعالى:',
                                text: `{ ${selectedMushafAyah.text} }`,
                                source: `(${selectedSurah.name} : ${selectedMushafAyah.numberInSurah})`,
                              })
                            }
                            className="min-h-[36px] px-3 rounded-xl border border-[#d4af37]/40 bg-[#05231b] text-xs font-bold text-[#fae29c] flex items-center gap-1"
                          >
                            <Share2 className="w-3.5 h-3.5" />
                            <span>بطاقة مشاركة</span>
                          </button>
                        </div>
                      </div>
                      <p className="text-sm leading-relaxed text-[#dcebe4]">
                        <strong className="text-[#f3cf68] ml-1">التفسير الميسر:</strong>
                        {selectedMushafAyah.tafseer}
                      </p>
                    </div>
                  )}

                  <div className="rounded-2xl border border-[#d4af37]/45 bg-[#062920] p-4 flex flex-wrap items-center justify-between gap-3">
                    <p className="text-xs sm:text-sm font-semibold text-[#cde2d9]">
                      تحديث تقدمك في الختمة إلى نهاية سورة {selectedSurah.name}؟
                    </p>
                    <button
                      type="button"
                      onClick={() => {
                        const lastAyahPage = ayahs[ayahs.length - 1]?.page || selectedSurah.startPage;
                        updateKhatmahPage(lastAyahPage);
                        setShowKhatmah(true);
                      }}
                      className="min-h-[42px] px-4 rounded-xl gold-gradient-bg text-[#05261e] text-xs font-extrabold"
                    >
                      حفظ في سجل الختمة
                    </button>
                  </div>
                </div>
              ) : (
                <div className="space-y-3">
                  {selectedSurah.number !== 9 && selectedSurah.number !== 1 && (
                    <div className="rounded-2xl border border-[#d4af37]/35 bg-[#062920] py-4 text-center">
                      <p className="font-amiri text-2xl sm:text-3xl font-bold text-[#fae29c]">
                        بِسْمِ اللَّهِ الرَّحْمَٰنِ الرَّحِيمِ
                      </p>
                    </div>
                  )}

                  {ayahs.map((ayah, idx) => {
                    const isCurrentlyPlaying = playingAyahIdx === idx;
                    const isBlurred = hifzMode && !revealedAyahs[ayah.numberInSurah];
                    const isTafseerShown =
                      showTafseerAll || Boolean(expandedTafseer[ayah.numberInSurah]);

                    return (
                      <article
                        key={ayah.number}
                        className={`rounded-2xl border p-4 space-y-3 transition-colors ${
                          isCurrentlyPlaying
                            ? 'border-[#fae29c] bg-[#0d4637]'
                            : 'border-[#d4af37]/35 bg-[#072c22]'
                        }`}
                      >
                        <div className="flex items-center justify-between gap-2 text-xs text-[#b8d8cc]">
                          <span className="font-bold text-[#f3cf68]">
                            الآية <span className="font-tabular">{ayah.numberInSurah}</span> · صفحة{' '}
                            <span className="font-tabular">{ayah.page}</span> · الجزء{' '}
                            <span className="font-tabular">{ayah.juz}</span>
                          </span>

                          <div className="flex items-center gap-1.5">
                            <button
                              type="button"
                              onClick={() => togglePlayPauseAyah(idx)}
                              className="min-h-[36px] min-w-[36px] flex items-center justify-center rounded-lg border border-[#d4af37]/30 bg-[#05231b] text-[#fae29c]"
                              aria-label={`استماع للآية ${ayah.numberInSurah}`}
                            >
                              {isCurrentlyPlaying && !isAyahPaused ? (
                                <Pause className="w-4 h-4" />
                              ) : (
                                <Volume2 className="w-4 h-4" />
                              )}
                            </button>
                            <button
                              type="button"
                              onClick={() =>
                                setExpandedTafseer((prev) => ({
                                  ...prev,
                                  [ayah.numberInSurah]: !prev[ayah.numberInSurah],
                                }))
                              }
                              className="min-h-[36px] px-2.5 rounded-lg border border-[#d4af37]/30 bg-[#05231b] text-[11px] font-bold text-[#d9ebe4]"
                            >
                              التفسير
                            </button>
                            <button
                              type="button"
                              onClick={() =>
                                onOpenQuoteCard({
                                  id: `ayah-${selectedSurah.number}-${ayah.numberInSurah}`,
                                  kind: 'quran',
                                  leadIn: 'قال تعالى:',
                                  text: `{ ${ayah.text} }`,
                                  source: `(${selectedSurah.name} : ${ayah.numberInSurah})`,
                                })
                              }
                              className="min-h-[36px] min-w-[36px] flex items-center justify-center rounded-lg border border-[#d4af37]/30 bg-[#05231b] text-[#fae29c]"
                              aria-label="مشاركة الآية كبطاقة"
                            >
                              <Share2 className="w-4 h-4" />
                            </button>
                          </div>
                        </div>

                        <p
                          onClick={() => {
                            if (hifzMode) {
                              setRevealedAyahs((prev) => ({
                                ...prev,
                                [ayah.numberInSurah]: !prev[ayah.numberInSurah],
                              }));
                            }
                          }}
                          style={{ fontSize: `${fontSizePx}px`, lineHeight: 2 }}
                          className={`font-amiri text-white text-right select-text transition-[filter] duration-200 ${
                            hifzMode ? 'cursor-pointer' : ''
                          } ${isBlurred ? 'blur-md opacity-70' : ''}`}
                        >
                          {ayah.text}{' '}
                          <span className="inline-block text-[#f3cf68] text-lg font-tabular">
                            ﴿{ayah.numberInSurah}﴾
                          </span>
                        </p>

                        {hifzMode && isBlurred && (
                          <p className="text-[11px] text-[#e7c86d]">
                            اضغط على الآية لإظهار النص والتحقق من الحفظ
                          </p>
                        )}

                        {isTafseerShown && (
                          <div className="rounded-xl border border-[#d4af37]/25 bg-[#052019] p-3 text-sm leading-relaxed text-[#dcebe4]">
                            <span className="font-bold text-[#f3cf68] ml-1.5">التفسير الميسر:</span>
                            {ayah.tafseer}
                          </div>
                        )}
                      </article>
                    );
                  })}

                  <div className="rounded-2xl border border-[#d4af37]/45 bg-[#062920] p-4 flex flex-wrap items-center justify-between gap-3">
                    <p className="text-xs sm:text-sm font-semibold text-[#cde2d9]">
                      تحديث تقدمك في الختمة إلى نهاية سورة {selectedSurah.name}؟
                    </p>
                    <button
                      type="button"
                      onClick={() => {
                        const lastAyahPage = ayahs[ayahs.length - 1]?.page || selectedSurah.startPage;
                        updateKhatmahPage(lastAyahPage);
                        setShowKhatmah(true);
                      }}
                      className="min-h-[42px] px-4 rounded-xl gold-gradient-bg text-[#05261e] text-xs font-extrabold"
                    >
                      حفظ في سجل الختمة
                    </button>
                  </div>
                </div>
              )}
            </div>
          )}
        </>
      )}
    </div>
  );
};
