import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  CheckCircle2,
  Headphones,
  Loader2,
  Mic,
  MicOff,
  Play,
  RotateCcw,
  Square,
  Volume2,
} from 'lucide-react';
import { SURAHS_META } from '../data/surahs';
import { fetchSurahWithTafseer } from '../lib/quranApi';
import { QURAN_RECITERS, getAyahAudioUrl, getReciterById } from '../lib/reciters';
import { QuranAyah, ReciterId } from '../types';

type TalqeenPhase = 'idle' | 'listening' | 'repeating' | 'evaluating' | 'paused';

interface WordEval {
  original: string;
  status: 'matched' | 'missed' | 'neutral';
}

interface SpeechRecognitionAlternativeLike {
  transcript: string;
}

interface SpeechRecognitionResultLike {
  isFinal: boolean;
  [index: number]: SpeechRecognitionAlternativeLike;
}

interface SpeechRecognitionEventLike {
  results: ArrayLike<SpeechRecognitionResultLike>;
}

interface SpeechRecognitionLike {
  lang: string;
  interimResults: boolean;
  continuous: boolean;
  maxAlternatives: number;
  onresult: ((ev: SpeechRecognitionEventLike) => void) | null;
  onerror: ((ev: { error?: string }) => void) | null;
  onend: (() => void) | null;
  start: () => void;
  stop: () => void;
  abort: () => void;
}

function normalizeCleanReferenceWord(raw: string): string {
  return raw
    .replace(/[٠-٩0-9﴿﴾]/g, '')
    .replace(/[أإآٱ]/g, 'ا')
    .replace(/[^\u0621-\u064A]/g, '')
    .trim();
}

function normalizeSpokenWord(raw: string): string {
  return raw
    .replace(/\u0640/g, '')
    .replace(/[\u0610-\u061A\u064B-\u065F\u0670\u06D6-\u06ED]/g, '')
    .replace(/[أإآٱ]/g, 'ا')
    .replace(/[^\u0621-\u064A]/g, '')
    .trim();
}

function asrSoftEquivalent(word: string): string {
  return word.replace(/ى/g, 'ي').replace(/ة/g, 'ه');
}

function editDistance(a: string, b: string): number {
  const m = a.length;
  const n = b.length;
  const dp: number[][] = Array.from({ length: m + 1 }, () => Array(n + 1).fill(0));
  for (let i = 0; i <= m; i++) dp[i][0] = i;
  for (let j = 0; j <= n; j++) dp[0][j] = j;
  for (let i = 1; i <= m; i++) {
    for (let j = 1; j <= n; j++) {
      const cost = a[i - 1] === b[j - 1] ? 0 : 1;
      dp[i][j] = Math.min(dp[i - 1][j] + 1, dp[i][j - 1] + 1, dp[i - 1][j - 1] + cost);
    }
  }
  return dp[m][n];
}

function wordsMatchCleanRef(cleanCanonWord: string, spokenWord: string): boolean {
  const c = normalizeCleanReferenceWord(cleanCanonWord);
  const s = normalizeSpokenWord(spokenWord);
  if (!c || !s) return false;
  if (c === s) return true;

  const cSoft = asrSoftEquivalent(c);
  const sSoft = asrSoftEquivalent(s);
  if (cSoft === sSoft) return true;

  // Handle minor ASR omission of medial alef in words like الرحمن/الرحمان
  const cNoAlef = cSoft.replace(/ا/g, '');
  const sNoAlef = sSoft.replace(/ا/g, '');
  if (cNoAlef.length >= 2 && cNoAlef === sNoAlef) return true;

  const maxLen = Math.max(cSoft.length, sSoft.length);
  if (maxLen >= 4 && editDistance(cSoft, sSoft) <= 1) return true;
  if (maxLen >= 7 && editDistance(cSoft, sSoft) <= 2) return true;
  return false;
}

function compareRecitationAgainstCleanRef(
  vocalizedText: string,
  cleanText: string,
  transcript: string
): {
  results: WordEval[];
  ratio: number;
} {
  const vocalizedTokens = vocalizedText.split(/\s+/).filter(Boolean);
  const cleanTokens = cleanText
    .split(/\s+/)
    .map((t) => t.replace(/[٠-٩0-9﴿﴾]/g, '').trim())
    .filter((t) => normalizeCleanReferenceWord(t).length > 0);
  const spokenTokens = transcript.split(/\s+/).filter((t) => normalizeSpokenWord(t).length > 0);

  if (cleanTokens.length === 0) {
    return {
      results: vocalizedTokens.map((original) => ({ original, status: 'matched' })),
      ratio: 1,
    };
  }

  let spokenCursor = 0;
  let matchedCount = 0;

  const cleanMatches: boolean[] = cleanTokens.map((cleanWord) => {
    const windowEnd = Math.min(spokenTokens.length, spokenCursor + 4);
    let foundIdx = -1;
    for (let j = spokenCursor; j < windowEnd; j++) {
      if (wordsMatchCleanRef(cleanWord, spokenTokens[j])) {
        foundIdx = j;
        break;
      }
    }
    if (foundIdx !== -1) {
      spokenCursor = foundIdx + 1;
      matchedCount += 1;
      return true;
    }
    const backStart = Math.max(0, spokenCursor - 1);
    for (let j = backStart; j < spokenCursor; j++) {
      if (wordsMatchCleanRef(cleanWord, spokenTokens[j])) {
        matchedCount += 1;
        return true;
      }
    }
    return false;
  });

  // Identify indices of vocalized tokens that represent actual spoken words (not standalone pause symbols/verse numbers)
  const spokenVocalizedIndices: number[] = [];
  vocalizedTokens.forEach((tok, idx) => {
    const stripped = tok
      .replace(/[\u0610-\u061A\u064B-\u065F\u0670\u06D6-\u06ED\u0640]/g, '')
      .replace(/[٠-٩0-9﴿﴾]/g, '');
    if (/[\u0621-\u064A]/.test(stripped)) {
      spokenVocalizedIndices.push(idx);
    }
  });

  const results: WordEval[] = vocalizedTokens.map((original, idx) => {
    const wordPos = spokenVocalizedIndices.indexOf(idx);
    if (wordPos === -1) {
      return { original, status: 'neutral' };
    }

    if (spokenVocalizedIndices.length === cleanTokens.length) {
      return { original, status: cleanMatches[wordPos] ? 'matched' : 'missed' };
    }

    // Proportional mapping if Uthmani script merges/splits a prefix word relative to simple-clean
    const startIdx = Math.floor((wordPos * cleanTokens.length) / spokenVocalizedIndices.length);
    const endIdx = Math.max(
      startIdx + 1,
      Math.floor(((wordPos + 1) * cleanTokens.length) / spokenVocalizedIndices.length)
    );
    const segmentAllMatched = cleanMatches
      .slice(startIdx, Math.min(cleanMatches.length, endIdx))
      .every(Boolean);

    return { original, status: segmentAllMatched ? 'matched' : 'missed' };
  });

  return {
    results,
    ratio: matchedCount / cleanTokens.length,
  };
}

export const TalqeenStudio: React.FC = () => {
  const [surahNum, setSurahNum] = useState(1);
  const [reciterId, setReciterId] = useState<ReciterId>('dokali');
  const [ayahs, setAyahs] = useState<QuranAyah[]>([]);
  const [loading, setLoading] = useState(false);

  const [fromAyah, setFromAyah] = useState(1);
  const [toAyah, setToAyah] = useState(7);
  const [repeatTarget, setRepeatTarget] = useState(3);
  const [micEnabled, setMicEnabled] = useState(true);

  const [phase, setPhase] = useState<TalqeenPhase>('idle');
  const [currentAyahNum, setCurrentAyahNum] = useState(1);
  const [currentRepeat, setCurrentRepeat] = useState(1);
  const [transcript, setTranscript] = useState('');
  const [wordEvaluations, setWordEvaluations] = useState<WordEval[] | null>(null);
  const [feedbackBanner, setFeedbackBanner] = useState<{
    kind: 'success' | 'retry' | 'info';
    message: string;
  } | null>(null);

  const audioRef = useRef<HTMLAudioElement | null>(null);
  const recognitionRef = useRef<SpeechRecognitionLike | null>(null);
  const timerRef = useRef<number | null>(null);
  const phaseRef = useRef<TalqeenPhase>('idle');
  const currentAyahNumRef = useRef<number>(1);
  const currentRepeatRef = useRef<number>(1);
  const ayahsRef = useRef<QuranAyah[]>([]);

  const reciter = getReciterById(reciterId);
  const selectedSurah = SURAHS_META.find((s) => s.number === surahNum) || SURAHS_META[0];

  const speechApiAvailable = useMemo(() => {
    if (typeof window === 'undefined') return false;
    const w = window as unknown as {
      SpeechRecognition?: unknown;
      webkitSpeechRecognition?: unknown;
    };
    return Boolean(w.SpeechRecognition || w.webkitSpeechRecognition);
  }, []);

  useEffect(() => {
    phaseRef.current = phase;
  }, [phase]);

  useEffect(() => {
    ayahsRef.current = ayahs;
  }, [ayahs]);

  useEffect(() => {
    let active = true;
    setLoading(true);
    stopAllAudioAndMic();
    setPhase('idle');
    setWordEvaluations(null);
    setFeedbackBanner(null);

    fetchSurahWithTafseer(surahNum, reciter.riwayah)
      .then((list) => {
        if (!active) return;
        setAyahs(list);
        setFromAyah(1);
        setToAyah(Math.min(7, list.length));
        setCurrentAyahNum(1);
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [surahNum, reciter.riwayah]);

  useEffect(() => {
    return () => {
      stopAllAudioAndMic();
    };
  }, []);

  function stopAllAudioAndMic() {
    if (timerRef.current) {
      window.clearTimeout(timerRef.current);
      timerRef.current = null;
    }
    if (audioRef.current) {
      audioRef.current.pause();
      audioRef.current.removeAttribute('src');
    }
    if (recognitionRef.current) {
      try {
        recognitionRef.current.abort();
      } catch {
        // Ignore
      }
      recognitionRef.current = null;
    }
  }

  const activeAyah = ayahs.find((a) => a.numberInSurah === currentAyahNum) || ayahs[0];

  const playSheikhAyah = (ayahNum: number, repeatIdx: number) => {
    const target = ayahsRef.current.find((a) => a.numberInSurah === ayahNum);
    if (!target || !audioRef.current) return;

    if (timerRef.current) {
      window.clearTimeout(timerRef.current);
      timerRef.current = null;
    }
    if (recognitionRef.current) {
      try {
        recognitionRef.current.abort();
      } catch {
        // Ignore
      }
      recognitionRef.current = null;
    }

    currentAyahNumRef.current = ayahNum;
    currentRepeatRef.current = repeatIdx;
    setCurrentAyahNum(ayahNum);
    setCurrentRepeat(repeatIdx);
    setPhase('listening');
    setTranscript('');
    setWordEvaluations(null);
    setFeedbackBanner(null);

    const url = getAyahAudioUrl(reciter.ayahEdition, target.number);
    audioRef.current.src = url;
    audioRef.current.play().catch(() => {
      setFeedbackBanner({
        kind: 'info',
        message: 'اضغط على زر البدء لتشغيل تلاوة الشيخ.',
      });
    });
  };

  const advanceAfterCorrectRepeat = (ayahNum: number, repeatIdx: number) => {
    if (phaseRef.current === 'idle' || phaseRef.current === 'paused') return;
    if (repeatIdx < repeatTarget) {
      playSheikhAyah(ayahNum, repeatIdx + 1);
    } else if (ayahNum < toAyah) {
      playSheikhAyah(ayahNum + 1, 1);
    } else {
      setPhase('idle');
      setFeedbackBanner({
        kind: 'success',
        message: 'بارك الله فيك! أتممت ورد التلقين والحفظ للآيات المختارة ✅',
      });
    }
  };

  const startRepeatTurn = (ayah: QuranAyah, repeatIdx: number) => {
    setPhase('repeating');
    setTranscript('');
    setWordEvaluations(null);
    setFeedbackBanner(null);

    if (!micEnabled || !speechApiAvailable) {
      const wordsCount = ayah.cleanText.split(/\s+/).length;
      const repeatMs = Math.max(4000, Math.min(16000, wordsCount * 700));
      timerRef.current = window.setTimeout(() => {
        if (phaseRef.current === 'repeating') {
          advanceAfterCorrectRepeat(ayah.numberInSurah, repeatIdx);
        }
      }, repeatMs);
      return;
    }

    const w = window as unknown as {
      SpeechRecognition?: new () => SpeechRecognitionLike;
      webkitSpeechRecognition?: new () => SpeechRecognitionLike;
    };
    const RecCtor = w.SpeechRecognition || w.webkitSpeechRecognition;
    if (!RecCtor) return;

    const recognition = new RecCtor();
    recognition.lang = 'ar-SA';
    recognition.interimResults = true;
    recognition.continuous = false;
    recognition.maxAlternatives = 1;
    recognitionRef.current = recognition;

    let latestTranscript = '';
    let handledResult = false;

    recognition.onresult = (event) => {
      let combined = '';
      let isFinal = false;
      for (let i = 0; i < event.results.length; i++) {
        combined += `${event.results[i][0]?.transcript || ''} `;
        if (event.results[i].isFinal) isFinal = true;
      }
      latestTranscript = combined.trim();
      setTranscript(latestTranscript);

      if (isFinal && latestTranscript && !handledResult) {
        handledResult = true;
        evaluateSpokenAyah(ayah, repeatIdx, latestTranscript);
      }
    };

    recognition.onerror = (err) => {
      if (phaseRef.current !== 'repeating') return;
      if (err?.error === 'not-allowed' || err?.error === 'service-not-allowed') {
        setFeedbackBanner({
          kind: 'info',
          message:
            'لم يتم منح صلاحية الميكروفون — يمكنك القراءة بالوضع اليدوي أو تفعيل الميكروفون من إعدادات المتصفح.',
        });
      } else {
        setFeedbackBanner({
          kind: 'info',
          message: 'لم يُسمع صوت واضح، سيعيد الشيخ تلقين الآية الآن 🔄',
        });
        timerRef.current = window.setTimeout(() => {
          if (phaseRef.current === 'repeating') {
            playSheikhAyah(ayah.numberInSurah, repeatIdx);
          }
        }, 1600);
      }
    };

    recognition.onend = () => {
      if (!handledResult && phaseRef.current === 'repeating') {
        if (latestTranscript.trim().length > 0) {
          handledResult = true;
          evaluateSpokenAyah(ayah, repeatIdx, latestTranscript);
        } else {
          setFeedbackBanner({
            kind: 'retry',
            message: 'لم نلتقط صوت الترديد — سيعيد الشيخ تلقين الآية الآن 🔄',
          });
          timerRef.current = window.setTimeout(() => {
            if (phaseRef.current === 'repeating') {
              playSheikhAyah(ayah.numberInSurah, repeatIdx);
            }
          }, 1500);
        }
      }
    };

    try {
      recognition.start();
    } catch {
      // Ignore if already started
    }
  };

  const evaluateSpokenAyah = (ayah: QuranAyah, repeatIdx: number, spoken: string) => {
    setPhase('evaluating');
    const { results, ratio } = compareRecitationAgainstCleanRef(
      ayah.text,
      ayah.cleanText,
      spoken
    );
    setWordEvaluations(results);

    if (ratio >= 0.85) {
      setFeedbackBanner({
        kind: 'success',
        message: 'أحسنت! تلاوة صحيحة ✅',
      });
      timerRef.current = window.setTimeout(() => {
        advanceAfterCorrectRepeat(ayah.numberInSurah, repeatIdx);
      }, 1500);
    } else {
      setFeedbackBanner({
        kind: 'retry',
        message: 'يوجد خطأ أو نقص في الكلمة المحددة باللون الأحمر — سيعيد الشيخ تلقين الآية الآن 🔄',
      });
      timerRef.current = window.setTimeout(() => {
        if (phaseRef.current === 'evaluating') {
          playSheikhAyah(ayah.numberInSurah, repeatIdx);
        }
      }, 2400);
    }
  };

  const handleSheikhAudioEnded = () => {
    if (phaseRef.current !== 'listening') return;
    const target =
      ayahsRef.current.find((a) => a.numberInSurah === currentAyahNumRef.current) ||
      ayahsRef.current[0];
    if (!target) return;
    startRepeatTurn(target, currentRepeatRef.current);
  };

  const handleStartSession = () => {
    const start = Math.max(1, Math.min(fromAyah, toAyah));
    const end = Math.max(start, Math.min(selectedSurah.ayahsCount, toAyah));
    setFromAyah(start);
    setToAyah(end);
    playSheikhAyah(start, 1);
  };

  const handleStopSession = () => {
    stopAllAudioAndMic();
    setPhase('idle');
    setFeedbackBanner(null);
  };

  return (
    <div className="space-y-4">
      <audio ref={audioRef} onEnded={handleSheikhAudioEnded} preload="none" />

      {/* Setup Card */}
      <div className="rounded-2xl border border-[#d4af37]/55 bg-[#072e24] p-4 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h3 className="text-lg font-extrabold text-[#fae29c]">
              التلقين القرآني والمصحح الصوتي للحفظ
            </h3>
            <p className="text-xs text-[#b8d8cc]">
              استمع إلى الشيخ ثم ردد الآية مع متابعة فورية بالكلمات عبر الميكروفون
            </p>
          </div>

          <button
            type="button"
            onClick={() => setMicEnabled((v) => !v)}
            className={`min-h-[40px] px-3.5 rounded-xl border text-xs font-bold flex items-center gap-2 transition-colors ${
              micEnabled
                ? 'border-[#34d399]/60 bg-[#0b4937] text-[#6ee7b7]'
                : 'border-[#d4af37]/35 bg-[#05231b] text-[#cde2d9]'
            }`}
          >
            {micEnabled ? <Mic className="w-4 h-4" /> : <MicOff className="w-4 h-4" />}
            <span>تفعيل التصحيح الصوتي الذكي (الميكروفون)</span>
          </button>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          <label className="block space-y-1">
            <span className="text-xs font-bold text-[#cde2d9]">السورة</span>
            <select
              value={surahNum}
              onChange={(e) => setSurahNum(Number(e.target.value))}
              className="w-full min-h-[42px] rounded-xl border border-[#d4af37]/35 bg-[#041d17] px-3 text-sm text-white"
            >
              {SURAHS_META.map((s) => (
                <option key={s.number} value={s.number}>
                  {s.number}. سورة {s.name} ({s.ayahsCount} آية)
                </option>
              ))}
            </select>
          </label>

          <label className="block space-y-1">
            <span className="text-xs font-bold text-[#cde2d9]">القارئ المُلقّن</span>
            <select
              value={reciterId}
              onChange={(e) => setReciterId(e.target.value as ReciterId)}
              className="w-full min-h-[42px] rounded-xl border border-[#d4af37]/35 bg-[#041d17] px-3 text-sm text-white"
            >
              {QURAN_RECITERS.map((r) => (
                <option key={r.id} value={r.id}>
                  {r.nameAr} ({r.riwayahLabel})
                </option>
              ))}
            </select>
          </label>

          <div className="grid grid-cols-2 gap-2">
            <label className="block space-y-1">
              <span className="text-xs font-bold text-[#cde2d9]">من الآية</span>
              <input
                type="number"
                min={1}
                max={selectedSurah.ayahsCount}
                value={fromAyah}
                onChange={(e) => setFromAyah(Math.max(1, Number(e.target.value) || 1))}
                className="w-full min-h-[42px] rounded-xl border border-[#d4af37]/35 bg-[#041d17] px-3 font-tabular text-sm text-white"
              />
            </label>
            <label className="block space-y-1">
              <span className="text-xs font-bold text-[#cde2d9]">إلى الآية</span>
              <input
                type="number"
                min={fromAyah}
                max={selectedSurah.ayahsCount}
                value={toAyah}
                onChange={(e) =>
                  setToAyah(Math.min(selectedSurah.ayahsCount, Number(e.target.value) || fromAyah))
                }
                className="w-full min-h-[42px] rounded-xl border border-[#d4af37]/35 bg-[#041d17] px-3 font-tabular text-sm text-white"
              />
            </label>
          </div>

          <label className="block space-y-1">
            <span className="text-xs font-bold text-[#cde2d9]">عدد التكرار لكل آية</span>
            <select
              value={repeatTarget}
              onChange={(e) => setRepeatTarget(Number(e.target.value))}
              className="w-full min-h-[42px] rounded-xl border border-[#d4af37]/35 bg-[#041d17] px-3 text-sm text-white font-tabular"
            >
              <option value={3}>3 مرات (3x)</option>
              <option value={5}>5 مرات (5x)</option>
              <option value={7}>7 مرات (7x)</option>
              <option value={10}>10 مرات (10x)</option>
            </select>
          </label>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          {phase === 'idle' ? (
            <button
              type="button"
              disabled={loading || ayahs.length === 0}
              onClick={handleStartSession}
              className="min-h-[46px] px-6 rounded-xl gold-gradient-bg text-[#05261e] text-sm font-extrabold flex items-center gap-2 disabled:opacity-50"
            >
              <Play className="w-4 h-4" />
              <span>بدء جلسة التلقين والحفظ</span>
            </button>
          ) : (
            <>
              <button
                type="button"
                onClick={handleStopSession}
                className="min-h-[44px] px-5 rounded-xl border border-red-400/50 bg-red-950/50 text-red-200 text-xs font-bold flex items-center gap-2"
              >
                <Square className="w-4 h-4" />
                <span>إيقاف الجلسة</span>
              </button>
              <button
                type="button"
                onClick={() => playSheikhAyah(currentAyahNum, currentRepeat)}
                className="min-h-[44px] px-4 rounded-xl border border-[#d4af37]/45 bg-[#05231b] text-[#fae29c] text-xs font-bold flex items-center gap-1.5"
              >
                <RotateCcw className="w-4 h-4" />
                <span>إعادة تلاوة الشيخ</span>
              </button>
              {phase === 'repeating' && (
                <button
                  type="button"
                  onClick={() => advanceAfterCorrectRepeat(currentAyahNum, currentRepeat)}
                  className="min-h-[44px] px-4 rounded-xl gold-gradient-bg text-[#05261e] text-xs font-extrabold flex items-center gap-1.5"
                >
                  <CheckCircle2 className="w-4 h-4" />
                  <span>تم الترديد · التالي</span>
                </button>
              )}
            </>
          )}
        </div>
      </div>

      {/* Live Talqeen Stage */}
      {loading ? (
        <div className="rounded-2xl border border-[#d4af37]/35 bg-[#072e24] p-8 flex flex-col items-center gap-3">
          <Loader2 className="w-7 h-7 animate-spin text-[#f3cf68]" />
          <p className="text-sm text-[#cde2d9]">جاري تحضير آيات التلقين من المصحف المحلي...</p>
        </div>
      ) : (
        activeAyah && (
          <div className="rounded-3xl border-[1.5px] border-[#d4af37]/65 bg-gradient-to-b from-[#09382c] to-[#05221a] p-5 sm:p-6 space-y-4 text-center">
            <div className="flex flex-wrap items-center justify-between gap-2 text-xs font-bold">
              <span className="text-[#fae29c]">
                الآية <span className="font-tabular">{activeAyah.numberInSurah}</span> (التكرار{' '}
                <span className="font-tabular">
                  {currentRepeat}/{repeatTarget}
                </span>
                )
              </span>

              {phase === 'listening' && (
                <span className="px-3 py-1 rounded-full bg-[#134e3e] border border-[#d4af37]/50 text-[#fae29c] flex items-center gap-1.5">
                  <Headphones className="w-4 h-4" />
                  <span>استمع للشيخ 🎧</span>
                </span>
              )}

              {phase === 'repeating' && (
                <span className="px-3 py-1 rounded-full bg-[#065f46] border border-[#34d399]/60 text-[#6ee7b7] flex items-center gap-1.5">
                  <Mic className="w-4 h-4" />
                  <span>ردد الآن خلف الشيخ 🎙️</span>
                </span>
              )}

              {phase === 'idle' && (
                <span className="text-[#b8d8cc] flex items-center gap-1.5">
                  <Volume2 className="w-4 h-4 text-[#e7c86d]" />
                  <span>جاهز لبدء التلقين</span>
                </span>
              )}
            </div>

            {/* Untouched Vocalized Mushaf Text with Mapped Word Highlighting */}
            <div className="py-3 px-2 font-amiri text-2xl sm:text-4xl leading-[2.2] text-white">
              {wordEvaluations ? (
                <span>
                  {wordEvaluations.map((w, idx) => (
                    <span
                      key={idx}
                      className={`inline-block mx-1 px-1 rounded-lg ${
                        w.status === 'matched'
                          ? 'text-[#34d399] bg-[#064e3b]/60'
                          : w.status === 'missed'
                          ? 'text-[#f87171] bg-red-950/65 underline decoration-red-400'
                          : 'text-[#f3cf68]'
                      }`}
                    >
                      {w.original}
                    </span>
                  ))}
                </span>
              ) : (
                <span>{activeAyah.text}</span>
              )}{' '}
              <span className="text-[#f3cf68] text-xl font-tabular">
                ﴿{activeAyah.numberInSurah}﴾
              </span>
            </div>

            {transcript && (
              <div className="rounded-xl border border-[#d4af37]/25 bg-[#041d17] px-3 py-2 text-xs text-[#cde2d9]">
                <strong className="text-[#f3cf68] ml-1.5">ما التقطه الميكروفون:</strong>
                <span>{transcript}</span>
              </div>
            )}

            {feedbackBanner && (
              <div
                className={`rounded-xl px-4 py-3 text-sm font-bold border ${
                  feedbackBanner.kind === 'success'
                    ? 'border-[#34d399]/60 bg-[#064e3b]/60 text-[#6ee7b7]'
                    : feedbackBanner.kind === 'retry'
                    ? 'border-red-400/60 bg-red-950/60 text-red-200'
                    : 'border-[#d4af37]/45 bg-[#062920] text-[#fae29c]'
                }`}
              >
                {feedbackBanner.message}
              </div>
            )}

            <p className="text-xs text-[#b8d8cc] pt-2 border-t border-[#d4af37]/20">
              ملاحظة: المصحح الصوتي وسيلة مساعدة لتثبيت الحفظ، ولا يغني عن التلقي والمشافهة على يد
              شيخ متقن لأحكام التجويد.
            </p>
          </div>
        )
      )}
    </div>
  );
};
