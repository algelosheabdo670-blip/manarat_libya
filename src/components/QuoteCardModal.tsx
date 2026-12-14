import React, { useEffect, useRef, useState } from 'react';
import { Download, Share2, X, Check } from 'lucide-react';
import { DailyQuote } from '../types';

interface QuoteCardModalProps {
  open: boolean;
  quote: DailyQuote;
  onClose: () => void;
}

type CardThemeId = 'emerald' | 'midnight' | 'parchment';

const CARD_THEMES: Record<
  CardThemeId,
  { label: string; bgTop: string; bgBottom: string; text: string; accent: string; sub: string }
> = {
  emerald: {
    label: 'زمردي ملكي',
    bgTop: '#0a3b2f',
    bgBottom: '#041d17',
    text: '#fdf9ee',
    accent: '#e3be58',
    sub: '#d7c38a',
  },
  midnight: {
    label: 'كحلي ليلي',
    bgTop: '#0f2338',
    bgBottom: '#06101c',
    text: '#f8fafc',
    accent: '#e3be58',
    sub: '#cbd5e1',
  },
  parchment: {
    label: 'مخطوط ذهبي',
    bgTop: '#fbf5e5',
    bgBottom: '#efe2c2',
    text: '#103428',
    accent: '#9f7518',
    sub: '#4d6056',
  },
};

function wrapArabicText(
  ctx: CanvasRenderingContext2D,
  text: string,
  maxWidth: number
): string[] {
  const words = text.split(/\s+/);
  const lines: string[] = [];
  let current = '';

  for (const word of words) {
    const test = current ? `${current} ${word}` : word;
    if (ctx.measureText(test).width <= maxWidth) {
      current = test;
    } else {
      if (current) lines.push(current);
      current = word;
    }
  }
  if (current) lines.push(current);
  return lines;
}

export const QuoteCardModal: React.FC<QuoteCardModalProps> = ({ open, quote, onClose }) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [theme, setTheme] = useState<CardThemeId>('emerald');
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    if (!open || !canvasRef.current) return;
    const canvas = canvasRef.current;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const W = 1080;
    const H = 1080;
    canvas.width = W;
    canvas.height = H;

    const t = CARD_THEMES[theme];
    const grad = ctx.createLinearGradient(0, 0, 0, H);
    grad.addColorStop(0, t.bgTop);
    grad.addColorStop(1, t.bgBottom);
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, W, H);

    // Subtle radial highlight
    const radial = ctx.createRadialGradient(W / 2, H / 2 - 40, 40, W / 2, H / 2 - 40, 480);
    radial.addColorStop(0, 'rgba(212, 175, 55, 0.14)');
    radial.addColorStop(1, 'rgba(212, 175, 55, 0)');
    ctx.fillStyle = radial;
    ctx.fillRect(0, 0, W, H);

    // Ornate double gold frame
    ctx.strokeStyle = t.accent;
    ctx.lineWidth = 4;
    ctx.strokeRect(48, 48, W - 96, H - 96);
    ctx.lineWidth = 1.5;
    ctx.strokeRect(64, 64, W - 128, H - 128);

    // Corner stars
    const corners = [
      [88, 88],
      [W - 88, 88],
      [88, H - 88],
      [W - 88, H - 88],
    ];
    ctx.fillStyle = t.accent;
    for (const [cx, cy] of corners) {
      ctx.beginPath();
      ctx.arc(cx, cy, 5, 0, Math.PI * 2);
      ctx.fill();
    }

    // Header badge
    ctx.textAlign = 'center';
    ctx.direction = 'rtl';
    ctx.fillStyle = t.accent;
    ctx.font = 'bold 34px Cairo, sans-serif';
    ctx.fillText('منارة ليبيا', W / 2, 148);

    ctx.fillStyle = t.sub;
    ctx.font = '600 24px Cairo, sans-serif';
    ctx.fillText(quote.leadIn, W / 2, 260);

    // Divider line
    ctx.strokeStyle = t.accent;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(W / 2 - 180, 290);
    ctx.lineTo(W / 2 + 180, 290);
    ctx.stroke();

    // Main Quote text in Amiri
    ctx.fillStyle = t.text;
    ctx.font = 'bold 58px Amiri, serif';
    const lines = wrapArabicText(ctx, quote.text, W - 210);
    const lineHeight = 98;
    const totalHeight = lines.length * lineHeight;
    let startY = H / 2 - totalHeight / 2 + 30;
    for (const line of lines) {
      ctx.fillText(line, W / 2, startY);
      startY += lineHeight;
    }

    // Source
    ctx.fillStyle = t.accent;
    ctx.font = 'bold 34px Cairo, sans-serif';
    ctx.fillText(quote.source, W / 2, Math.min(H - 190, startY + 54));

    // Footer attribution
    ctx.fillStyle = t.sub;
    ctx.font = '600 22px Cairo, sans-serif';
    ctx.fillText('منارة الهداية وخدمة الأمة · تطوير NOVA COMPANY', W / 2, H - 102);
  }, [open, quote, theme]);

  if (!open) return null;

  const handleDownload = () => {
    if (!canvasRef.current) return;
    const link = document.createElement('a');
    link.download = `manarat-libya-${quote.id}.png`;
    link.href = canvasRef.current.toDataURL('image/png');
    link.click();
  };

  const handleShare = async () => {
    const shareText = `${quote.leadIn}\n${quote.text}\n${quote.source}\n\n— تطبيق منارة ليبيا`;
    if (navigator.share) {
      try {
        if (canvasRef.current) {
          const blob = await new Promise<Blob | null>((resolve) =>
            canvasRef.current?.toBlob((b) => resolve(b), 'image/png')
          );
          if (blob) {
            const file = new File([blob], `manarat-libya-${quote.id}.png`, { type: 'image/png' });
            if (navigator.canShare && navigator.canShare({ files: [file] })) {
              await navigator.share({ files: [file], title: 'منارة ليبيا', text: shareText });
              return;
            }
          }
        }
        await navigator.share({ title: 'منارة ليبيا', text: shareText });
        return;
      } catch {
        // Fallback to copy
      }
    }
    try {
      await navigator.clipboard.writeText(shareText);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      handleDownload();
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4"
      role="dialog"
      aria-modal="true"
      aria-label="تصميم بطاقة للمشاركة"
    >
      <div className="w-full max-w-md rounded-2xl border border-[#d4af37]/50 bg-[#072b22] p-4 shadow-2xl space-y-4">
        <div className="flex items-center justify-between border-b border-[#d4af37]/20 pb-3">
          <h3 className="text-lg font-bold text-[#f3cf68]">تصميم بطاقة للمشاركة</h3>
          <button
            type="button"
            onClick={onClose}
            className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-xl text-[#d4af37] hover:bg-[#0d4234]"
            aria-label="إغلاق"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="flex items-center gap-2">
          {(Object.keys(CARD_THEMES) as CardThemeId[]).map((id) => (
            <button
              key={id}
              type="button"
              onClick={() => setTheme(id)}
              className={`flex-1 min-h-[40px] rounded-xl text-xs font-bold border transition-colors ${
                theme === id
                  ? 'border-[#e7c86d] bg-[#10493b] text-[#fae29c]'
                  : 'border-[#d4af37]/25 bg-[#05231b] text-[#cbe0d8]'
              }`}
            >
              {CARD_THEMES[id].label}
            </button>
          ))}
        </div>

        <div className="overflow-hidden rounded-xl border border-[#d4af37]/40 bg-[#041d17]">
          <canvas ref={canvasRef} className="w-full h-auto block" />
        </div>

        <div className="grid grid-cols-2 gap-3">
          <button
            type="button"
            onClick={handleDownload}
            className="min-h-[46px] flex items-center justify-center gap-2 rounded-xl gold-gradient-bg text-[#06241b] font-bold text-sm"
          >
            <Download className="w-4 h-4" />
            <span>حفظ الصورة</span>
          </button>
          <button
            type="button"
            onClick={handleShare}
            className="min-h-[46px] flex items-center justify-center gap-2 rounded-xl border border-[#d4af37]/60 bg-[#0b3e31] text-[#fae29c] font-bold text-sm"
          >
            {copied ? <Check className="w-4 h-4" /> : <Share2 className="w-4 h-4" />}
            <span>{copied ? 'تم النسخ' : 'مشاركة'}</span>
          </button>
        </div>
      </div>
    </div>
  );
};
