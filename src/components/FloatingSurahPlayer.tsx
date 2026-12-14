import React, { useEffect, useRef, useState } from 'react';
import { Pause, Play, SkipBack, SkipForward, Volume2, X } from 'lucide-react';
import { SURAHS_META } from '../data/surahs';
import { QURAN_RECITERS, getReciterById } from '../lib/reciters';
import { ReciterId } from '../types';

interface FloatingSurahPlayerProps {
  surahNumber: number | null;
  reciterId: ReciterId;
  isPlaying: boolean;
  onChangeSurah: (surahNumber: number) => void;
  onChangeReciter: (reciterId: ReciterId) => void;
  onTogglePlay: (playing: boolean) => void;
  onClose: () => void;
}

function formatSec(sec: number): string {
  if (!Number.isFinite(sec) || sec < 0) return '00:00';
  const h = Math.floor(sec / 3600);
  const m = Math.floor((sec % 3600) / 60);
  const s = Math.floor(sec % 60);
  if (h > 0) {
    return `${h}:${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
  }
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

export const FloatingSurahPlayer: React.FC<FloatingSurahPlayerProps> = ({
  surahNumber,
  reciterId,
  isPlaying,
  onChangeSurah,
  onChangeReciter,
  onTogglePlay,
  onClose,
}) => {
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const [useFallback, setUseFallback] = useState(false);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(0);
  const [audioError, setAudioError] = useState(false);

  const reciter = getReciterById(reciterId);
  const surah = surahNumber ? SURAHS_META.find((s) => s.number === surahNumber) : null;

  useEffect(() => {
    setUseFallback(false);
    setAudioError(false);
    setCurrentTime(0);
    setDuration(0);
  }, [surahNumber, reciterId]);

  useEffect(() => {
    const audio = audioRef.current;
    if (!audio || !surahNumber) return;
    const src = useFallback
      ? reciter.getSurahFallbackUrl(surahNumber)
      : reciter.getSurahPrimaryUrl(surahNumber);

    if (audio.src !== src) {
      audio.src = src;
      audio.load();
    }

    if (isPlaying) {
      audio.play().catch(() => {
        // Browser may require gesture if not initiated by click
      });
    } else {
      audio.pause();
    }
  }, [surahNumber, reciter, useFallback, isPlaying]);

  if (!surahNumber || !surah) return null;

  const handleEnded = () => {
    if (surahNumber < 114) {
      onChangeSurah(surahNumber + 1);
      onTogglePlay(true);
    } else {
      onTogglePlay(false);
    }
  };

  const handleError = () => {
    if (!useFallback) {
      setUseFallback(true);
    } else {
      setAudioError(true);
      onTogglePlay(false);
    }
  };

  const handleSeek = (e: React.ChangeEvent<HTMLInputElement>) => {
    const val = Number(e.target.value);
    if (audioRef.current && Number.isFinite(val)) {
      audioRef.current.currentTime = val;
      setCurrentTime(val);
    }
  };

  return (
    <div
      className="fixed bottom-[68px] left-2 right-2 z-30 max-w-5xl mx-auto rounded-2xl border border-[#d4af37]/70 bg-[#041d17] p-3 shadow-[0_10px_28px_rgba(0,0,0,0.6)]"
      role="region"
      aria-label="مشغل التلاوة المتصلة"
    >
      <audio
        ref={audioRef}
        preload="metadata"
        onTimeUpdate={() => setCurrentTime(audioRef.current?.currentTime || 0)}
        onLoadedMetadata={() => setDuration(audioRef.current?.duration || 0)}
        onEnded={handleEnded}
        onError={handleError}
      />

      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2.5 min-w-0">
          <div className="w-9 h-9 rounded-xl gold-gradient-bg text-[#05261e] flex items-center justify-center shrink-0">
            <Volume2 className="w-4 h-4" />
          </div>
          <div className="min-w-0">
            <div className="text-xs sm:text-sm font-extrabold text-[#fae29c] truncate">
              سورة {surah.name} · <span className="text-white">{reciter.nameAr}</span>
            </div>
            <div className="text-[11px] text-[#b8d8cc]">
              {audioError
                ? 'تعذر الاتصال بخادم الصوت حالياً'
                : `${reciter.riwayahLabel} · تلاوة كاملة متصلة`}
            </div>
          </div>
        </div>

        <div className="flex items-center gap-1.5">
          <select
            value={reciterId}
            onChange={(e) => onChangeReciter(e.target.value as ReciterId)}
            aria-label="اختيار القارئ"
            className="max-w-[150px] min-h-[36px] rounded-xl border border-[#d4af37]/40 bg-[#062920] px-2 text-[11px] font-bold text-[#fae29c]"
          >
            {QURAN_RECITERS.map((r) => (
              <option key={r.id} value={r.id}>
                {r.nameAr} ({r.riwayahLabel})
              </option>
            ))}
          </select>

          <button
            type="button"
            disabled={surahNumber <= 1}
            onClick={() => {
              onChangeSurah(Math.max(1, surahNumber - 1));
              onTogglePlay(true);
            }}
            className="min-h-[36px] min-w-[36px] flex items-center justify-center rounded-xl border border-[#d4af37]/30 bg-[#062920] text-[#fae29c] disabled:opacity-40"
            aria-label="السورة السابقة"
          >
            <SkipForward className="w-4 h-4" />
          </button>

          <button
            type="button"
            onClick={() => onTogglePlay(!isPlaying)}
            className="min-h-[38px] min-w-[38px] flex items-center justify-center rounded-xl gold-gradient-bg text-[#05261e]"
            aria-label={isPlaying ? 'إيقاف مؤقت' : 'تشغيل'}
          >
            {isPlaying ? <Pause className="w-4 h-4" /> : <Play className="w-4 h-4" />}
          </button>

          <button
            type="button"
            disabled={surahNumber >= 114}
            onClick={() => {
              onChangeSurah(Math.min(114, surahNumber + 1));
              onTogglePlay(true);
            }}
            className="min-h-[36px] min-w-[36px] flex items-center justify-center rounded-xl border border-[#d4af37]/30 bg-[#062920] text-[#fae29c] disabled:opacity-40"
            aria-label="السورة التالية"
          >
            <SkipBack className="w-4 h-4" />
          </button>

          <button
            type="button"
            onClick={onClose}
            className="min-h-[36px] min-w-[36px] flex items-center justify-center rounded-xl border border-[#d4af37]/30 bg-[#062920] text-[#cde2d9]"
            aria-label="إغلاق المشغل"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Progress Scrub Bar */}
      <div className="mt-2 flex items-center gap-2 text-[11px] font-tabular text-[#cde2d9]">
        <span>{formatSec(currentTime)}</span>
        <input
          type="range"
          min={0}
          max={duration || 1}
          value={Math.min(currentTime, duration || 1)}
          onChange={handleSeek}
          aria-label="تقديم وتأخير التلاوة"
          className="flex-1 accent-[#d4af37] h-1.5 cursor-pointer"
        />
        <span>{formatSec(duration)}</span>
      </div>
    </div>
  );
};
