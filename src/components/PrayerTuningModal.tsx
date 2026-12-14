import React, { useState } from 'react';
import { Minus, Plus, RotateCcw, X } from 'lucide-react';
import { PrayerKey, PrayerOffsets, PrayerTimings } from '../types';
import { DEFAULT_OFFSETS, PRAYER_LABELS, PRAYER_ORDER, applyOffsetToTime } from '../lib/prayerTimes';

interface PrayerTuningModalProps {
  open: boolean;
  baseTimings: PrayerTimings;
  offsets: PrayerOffsets;
  cityAr: string;
  onChangeOffsets: (next: PrayerOffsets) => void;
  onClose: () => void;
}

export const PrayerTuningModal: React.FC<PrayerTuningModalProps> = ({
  open,
  baseTimings,
  offsets,
  cityAr,
  onChangeOffsets,
  onClose,
}) => {
  const [localOffsets, setLocalOffsets] = useState<PrayerOffsets>(offsets);

  if (!open) return null;

  const adjust = (key: PrayerKey, delta: number) => {
    const next = {
      ...localOffsets,
      [key]: Math.max(-30, Math.min(30, localOffsets[key] + delta)),
    };
    setLocalOffsets(next);
    onChangeOffsets(next);
  };

  const resetAll = () => {
    setLocalOffsets({ ...DEFAULT_OFFSETS });
    onChangeOffsets({ ...DEFAULT_OFFSETS });
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4"
      role="dialog"
      aria-modal="true"
      aria-label="ضبط مواقيت الصلاة"
    >
      <div className="w-full max-w-md rounded-2xl border border-[#d4af37]/50 bg-[#072b22] p-5 shadow-2xl space-y-4">
        <div className="flex items-center justify-between border-b border-[#d4af37]/20 pb-3">
          <div>
            <h3 className="text-lg font-bold text-[#fae29c]">معايرة مواقيت الصلاة</h3>
            <p className="text-xs text-[#b5d4c8]">تعديل الدقائق (+/-) لمدينة {cityAr}</p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-xl text-[#d4af37] hover:bg-[#0d4234]"
            aria-label="إغلاق"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="space-y-2.5">
          {PRAYER_ORDER.map((key) => {
            const adjTime = applyOffsetToTime(baseTimings[key], localOffsets[key]);
            const diff = localOffsets[key];
            return (
              <div
                key={key}
                className="flex items-center justify-between rounded-xl border border-[#d4af37]/25 bg-[#05231b] px-3 py-2.5"
              >
                <div>
                  <span className="font-bold text-sm text-[#f8f5ec]">{PRAYER_LABELS[key]}</span>
                  <span className="mr-3 font-tabular text-sm font-bold text-[#f3cf68]">
                    {adjTime}
                  </span>
                </div>

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => adjust(key, -1)}
                    className="min-h-[40px] min-w-[40px] flex items-center justify-center rounded-lg border border-[#d4af37]/30 bg-[#0b3b2f] text-[#fae29c]"
                    aria-label={`إنقاص دقيقة لـ ${PRAYER_LABELS[key]}`}
                  >
                    <Minus className="w-4 h-4" />
                  </button>
                  <span className="w-12 text-center font-tabular text-xs font-bold text-[#cde2d9]">
                    {diff > 0 ? `+${diff}` : diff} د
                  </span>
                  <button
                    type="button"
                    onClick={() => adjust(key, 1)}
                    className="min-h-[40px] min-w-[40px] flex items-center justify-center rounded-lg border border-[#d4af37]/30 bg-[#0b3b2f] text-[#fae29c]"
                    aria-label={`زيادة دقيقة لـ ${PRAYER_LABELS[key]}`}
                  >
                    <Plus className="w-4 h-4" />
                  </button>
                </div>
              </div>
            );
          })}
        </div>

        <div className="flex items-center gap-3 pt-1">
          <button
            type="button"
            onClick={resetAll}
            className="min-h-[44px] px-4 flex items-center justify-center gap-1.5 rounded-xl border border-[#d4af37]/40 bg-[#0b3b2f] text-xs font-bold text-[#fae29c]"
          >
            <RotateCcw className="w-4 h-4" />
            <span>استعادة الافتراضي</span>
          </button>
          <button
            type="button"
            onClick={onClose}
            className="flex-1 min-h-[44px] rounded-xl gold-gradient-bg text-[#05261e] font-bold text-sm"
          >
            حفظ وإغلاق
          </button>
        </div>
      </div>
    </div>
  );
};
