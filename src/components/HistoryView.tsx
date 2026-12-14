import React, { useEffect, useMemo, useState } from 'react';
import {
  BookMarked,
  Calendar,
  Check,
  ChevronDown,
  ChevronUp,
  Copy,
  Flag,
  Loader2,
  MapPin,
  ScrollText,
  Search,
  Share2,
  Shield,
  Sparkles,
} from 'lucide-react';
import { fetchIslamicHistoryDataset } from '../lib/historyApi';
import {
  ConquestStory,
  DailyQuote,
  GhazwahStory,
  HistorySubTab,
  IslamicHistoryDataset,
  ProphetStory,
} from '../types';

interface HistoryViewProps {
  initialSubTab?: HistorySubTab;
  onOpenQuoteCard: (quote: DailyQuote) => void;
}

function normalizeArabic(text: string): string {
  return text
    .replace(/[\u064B-\u065F\u0670\u06D6-\u06ED]/g, '')
    .replace(/[أإآٱ]/g, 'ا')
    .replace(/ة/g, 'ه')
    .replace(/ى/g, 'ي')
    .trim();
}

function buildWhatsAppHref(text: string): string {
  return `https://wa.me/?text=${encodeURIComponent(text)}`;
}

export const HistoryView: React.FC<HistoryViewProps> = ({
  initialSubTab = 'prophets',
  onOpenQuoteCard,
}) => {
  const [subTab, setSubTab] = useState<HistorySubTab>(initialSubTab);
  const [dataset, setDataset] = useState<IslamicHistoryDataset | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [fontSizePx, setFontSizePx] = useState(17);
  const [expandedIds, setExpandedIds] = useState<Record<string, boolean>>({
    adam: true,
    badr: true,
    'riddah-and-quran': true,
  });
  const [copiedId, setCopiedId] = useState<string | null>(null);

  useEffect(() => {
    setSubTab(initialSubTab);
  }, [initialSubTab]);

  useEffect(() => {
    let active = true;
    setLoading(true);
    setError(null);

    fetchIslamicHistoryDataset()
      .then((data) => {
        if (!active) return;
        setDataset(data);
      })
      .catch((err) => {
        if (!active) return;
        setError(err instanceof Error ? err.message : 'تعذر تحميل قصص السيرة والتاريخ.');
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, []);

  const toggleExpand = (id: string) => {
    setExpandedIds((prev) => ({ ...prev, [id]: !prev[id] }));
  };

  const handleCopyText = async (id: string, text: string) => {
    try {
      if (navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(text);
        setCopiedId(id);
        window.setTimeout(() => setCopiedId((curr) => (curr === id ? null : curr)), 2000);
      }
    } catch {
      // Ignore clipboard failure
    }
  };

  const filteredProphets = useMemo<ProphetStory[]>(() => {
    const list = dataset?.prophets || [];
    const q = normalizeArabic(searchQuery);
    if (!q) return list;
    return list.filter((p) => {
      const hay = normalizeArabic(
        `${p.name} ${p.title} ${p.era} ${p.narrative} ${p.lessons.join(' ')} ${p.quranVerses
          .map((v) => v.text)
          .join(' ')}`
      );
      return hay.includes(q) || String(p.order) === q;
    });
  }, [dataset, searchQuery]);

  const filteredGhazawat = useMemo<GhazwahStory[]>(() => {
    const list = dataset?.ghazawat || [];
    const q = normalizeArabic(searchQuery);
    if (!q) return list;
    return list.filter((g) => {
      const hay = normalizeArabic(
        `${g.title} ${g.hijriDate} ${g.location} ${g.reasonAndEvents} ${g.heroismAndOutcomes}`
      );
      return hay.includes(q) || String(g.order) === q;
    });
  }, [dataset, searchQuery]);

  const filteredConquests = useMemo<ConquestStory[]>(() => {
    const list = dataset?.conquests || [];
    const q = normalizeArabic(searchQuery);
    if (!q) return list;
    return list.filter((c) => {
      const hay = normalizeArabic(
        `${c.title} ${c.hijriDate} ${c.location} ${c.events} ${c.outcomesAndLessons}`
      );
      return hay.includes(q) || String(c.order) === q;
    });
  }, [dataset, searchQuery]);

  const expandAllVisible = () => {
    const next: Record<string, boolean> = { ...expandedIds };
    if (subTab === 'prophets') filteredProphets.forEach((p) => (next[p.id] = true));
    if (subTab === 'ghazawat') filteredGhazawat.forEach((g) => (next[g.id] = true));
    if (subTab === 'conquests') filteredConquests.forEach((c) => (next[c.id] = true));
    setExpandedIds(next);
  };

  const collapseAllVisible = () => {
    const next: Record<string, boolean> = { ...expandedIds };
    if (subTab === 'prophets') filteredProphets.forEach((p) => (next[p.id] = false));
    if (subTab === 'ghazawat') filteredGhazawat.forEach((g) => (next[g.id] = false));
    if (subTab === 'conquests') filteredConquests.forEach((c) => (next[c.id] = false));
    setExpandedIds(next);
  };

  const subTabs: Array<{ id: HistorySubTab; label: string; icon: React.ReactNode }> = [
    { id: 'prophets', label: 'قصص الأنبياء (25)', icon: <Sparkles className="w-4 h-4 shrink-0" /> },
    { id: 'ghazawat', label: 'غزوات الرسول ﷺ', icon: <Shield className="w-4 h-4 shrink-0" /> },
    { id: 'conquests', label: 'فتوحات الصحابة', icon: <Flag className="w-4 h-4 shrink-0" /> },
  ];

  return (
    <div className="max-w-5xl mx-auto px-3 sm:px-4 pt-4 pb-8 space-y-4">
      {/* Header & Chronological Sub-Tabs */}
      <div className="rounded-2xl border border-[#d4af37]/50 bg-[#072e24] p-4 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="text-xl font-extrabold text-[#fae29c]">
              السيرة والقصص التاريخية الموثقة
            </h2>
            <p className="text-xs text-[#b8d8cc]">
              موسوعة محلية دون اتصال · مستقاة من القرآن الكريم والصحيحين وابن كثير والرحيق المختوم
            </p>
          </div>

          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => setFontSizePx((s) => Math.max(14, s - 2))}
              className="min-h-[38px] min-w-[38px] rounded-xl border border-[#d4af37]/35 bg-[#05231b] text-xs font-bold text-[#fae29c]"
              aria-label="تصغير الخط"
            >
              أ-
            </button>
            <button
              type="button"
              onClick={() => setFontSizePx((s) => Math.min(26, s + 2))}
              className="min-h-[38px] min-w-[38px] rounded-xl border border-[#d4af37]/35 bg-[#05231b] text-xs font-bold text-[#fae29c]"
              aria-label="تكبير الخط"
            >
              أ+
            </button>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 p-1 rounded-xl bg-[#041d17] border border-[#d4af37]/25">
          {subTabs.map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => setSubTab(t.id)}
              className={`min-h-[42px] px-3 rounded-lg text-xs sm:text-sm font-bold flex items-center justify-center gap-1.5 transition-colors ${
                subTab === t.id
                  ? 'gold-gradient-bg text-[#05261e]'
                  : 'text-[#d6e6df] hover:text-white'
              }`}
            >
              {t.icon}
              <span>{t.label}</span>
            </button>
          ))}
        </div>
      </div>

      {/* Search & Expand/Collapse Controls */}
      <div className="flex flex-wrap items-center gap-2">
        <div className="relative flex-1 min-w-[220px]">
          <Search className="w-4 h-4 text-[#d4af37] absolute right-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="ابحث باسم النبي، الغزوة، الفتح، أو الدروس المستفادة..."
            className="w-full min-h-[46px] rounded-2xl border border-[#d4af37]/40 bg-[#06271f] pr-10 pl-4 text-sm text-white placeholder:text-[#90b5a8]"
          />
        </div>

        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={expandAllVisible}
            className="min-h-[42px] px-3 rounded-xl border border-[#d4af37]/35 bg-[#06271f] text-xs font-bold text-[#fae29c]"
          >
            توسيع الكل
          </button>
          <button
            type="button"
            onClick={collapseAllVisible}
            className="min-h-[42px] px-3 rounded-xl border border-[#d4af37]/35 bg-[#06271f] text-xs font-bold text-[#cde2d9]"
          >
            طي الكل
          </button>
        </div>
      </div>

      {/* Loading / Error */}
      {loading ? (
        <div className="rounded-2xl border border-[#d4af37]/35 bg-[#072e24] p-10 flex flex-col items-center gap-3">
          <Loader2 className="w-8 h-8 animate-spin text-[#f3cf68]" />
          <p className="text-sm text-[#cde2d9]">جاري تحميل موسوعة السيرة والقصص التاريخية...</p>
        </div>
      ) : error ? (
        <div className="rounded-2xl border border-red-400/40 bg-[#072e24] p-6 text-center text-sm text-red-200">
          {error}
        </div>
      ) : null}

      {/* === TAB 1: STORIES OF THE 25 PROPHETS === */}
      {!loading && !error && subTab === 'prophets' && (
        <div className="space-y-3">
          {filteredProphets.length === 0 ? (
            <div className="rounded-2xl border border-[#d4af37]/30 bg-[#072e24] p-8 text-center text-sm text-[#b8d8cc]">
              لا توجد نتائج مطابقة للبحث في قصص الأنبياء عليهم السلام.
            </div>
          ) : (
            filteredProphets.map((p) => {
              const isOpen = Boolean(expandedIds[p.id]);
              const shareBody = `📖 قصة نبي الله ${p.name} (${p.title})\n\n${p.quranVerses[0]?.text || ''}\n\n${p.narrative}\n\n📌 الدروس المستفادة:\n• ${p.lessons.join('\n• ')}\n\n📚 المصدر: ${p.source}\n— عبر تطبيق منارة ليبيا`;

              return (
                <article
                  key={p.id}
                  className="rounded-2xl border border-[#d4af37]/45 bg-[#072c22] overflow-hidden shadow-md"
                >
                  <button
                    type="button"
                    onClick={() => toggleExpand(p.id)}
                    className="w-full p-4 flex items-center justify-between gap-3 text-right hover:bg-[#09362a] transition-colors"
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <span className="w-10 h-10 rounded-xl gold-gradient-bg text-[#05261e] font-tabular text-sm font-extrabold flex items-center justify-center shrink-0">
                        {p.order}
                      </span>
                      <div className="min-w-0">
                        <h3 className="text-base sm:text-lg font-extrabold text-[#fae29c] truncate">
                          {p.name}
                        </h3>
                        <p className="text-xs text-[#b8d8cc] truncate">
                          {p.title} · {p.era}
                        </p>
                      </div>
                    </div>
                    <span className="text-[#f3cf68] shrink-0">
                      {isOpen ? <ChevronUp className="w-5 h-5" /> : <ChevronDown className="w-5 h-5" />}
                    </span>
                  </button>

                  {isOpen && (
                    <div className="px-4 pb-5 pt-2 border-t border-[#d4af37]/25 space-y-4">
                      {/* Quranic Verses */}
                      <div className="space-y-2">
                        <div className="text-xs font-bold text-[#f3cf68] flex items-center gap-1.5">
                          <BookMarked className="w-4 h-4" />
                          <span>الآيات القرآنية الواردة في القصة</span>
                        </div>
                        {p.quranVerses.map((v, idx) => (
                          <div
                            key={idx}
                            className="rounded-xl border border-[#d4af37]/35 bg-[#041d17] p-3.5 space-y-2"
                          >
                            <p
                              style={{ fontSize: `${fontSizePx + 4}px`, lineHeight: 2 }}
                              className="font-amiri text-white"
                            >
                              {v.text}
                            </p>
                            <div className="flex items-center justify-between gap-2">
                              <span className="text-xs font-bold text-[#e7c86d]">
                                ({v.citation})
                              </span>
                              <button
                                type="button"
                                onClick={() =>
                                  onOpenQuoteCard({
                                    id: `prophet-${p.id}-${idx}`,
                                    kind: 'quran',
                                    leadIn: 'قال تعالى:',
                                    text: v.text,
                                    source: `(${v.citation})`,
                                  })
                                }
                                className="min-h-[32px] px-2.5 rounded-lg border border-[#d4af37]/35 bg-[#062920] text-[11px] font-bold text-[#fae29c] flex items-center gap-1"
                              >
                                <Share2 className="w-3.5 h-3.5" />
                                <span>بطاقة للآية</span>
                              </button>
                            </div>
                          </div>
                        ))}
                      </div>

                      {/* Authentic Narrative */}
                      <div className="space-y-1.5">
                        <h4 className="text-xs font-extrabold text-[#f3cf68]">أحداث القصة الصحيحة</h4>
                        <p
                          style={{ fontSize: `${fontSizePx}px`, lineHeight: 1.95 }}
                          className="text-[#eef5f2]"
                        >
                          {p.narrative}
                        </p>
                      </div>

                      {/* Lessons */}
                      <div className="rounded-xl border border-[#34d399]/30 bg-[#05231b] p-3.5 space-y-2">
                        <h4 className="text-xs font-extrabold text-[#6ee7b7]">
                          الدروس والعبر المستفادة
                        </h4>
                        <ul className="space-y-1.5 text-sm text-[#dcebe4] list-disc list-inside">
                          {p.lessons.map((lesson, i) => (
                            <li key={i} style={{ fontSize: `${Math.max(13, fontSizePx - 2)}px` }}>
                              {lesson}
                            </li>
                          ))}
                        </ul>
                      </div>

                      {/* Footer: Verified Source Badge + WhatsApp Share + Copy */}
                      <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-[#d4af37]/20">
                        <span className="px-3 py-1.5 rounded-lg border border-[#d4af37]/35 bg-[#041d17] text-[11px] font-bold text-[#fae29c] flex items-center gap-1.5">
                          <ScrollText className="w-3.5 h-3.5 text-[#f3cf68]" />
                          <span>المصدر الموثق: {p.source}</span>
                        </span>

                        <div className="flex items-center gap-2">
                          <button
                            type="button"
                            onClick={() => handleCopyText(p.id, shareBody)}
                            className="min-h-[38px] px-3 rounded-xl border border-[#d4af37]/35 bg-[#05231b] text-xs font-bold text-[#cde2d9] flex items-center gap-1.5"
                          >
                            {copiedId === p.id ? (
                              <>
                                <Check className="w-3.5 h-3.5 text-[#34d399]" />
                                <span>تم النسخ</span>
                              </>
                            ) : (
                              <>
                                <Copy className="w-3.5 h-3.5" />
                                <span>نسخ</span>
                              </>
                            )}
                          </button>

                          <a
                            href={buildWhatsAppHref(shareBody)}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="min-h-[38px] px-3.5 rounded-xl bg-[#15803d] hover:bg-[#166534] text-white text-xs font-extrabold flex items-center gap-1.5 transition-colors"
                          >
                            <Share2 className="w-3.5 h-3.5" />
                            <span>مشاركة واتساب</span>
                          </a>
                        </div>
                      </div>
                    </div>
                  )}
                </article>
              );
            })
          )}
        </div>
      )}

      {/* === TAB 2: GHAZAWAT OF PROPHET MUHAMMAD (PBUH) === */}
      {!loading && !error && subTab === 'ghazawat' && (
        <div className="space-y-3">
          {filteredGhazawat.length === 0 ? (
            <div className="rounded-2xl border border-[#d4af37]/30 bg-[#072e24] p-8 text-center text-sm text-[#b8d8cc]">
              لا توجد نتائج مطابقة للبحث في الغزوات والسيرة النبوية.
            </div>
          ) : (
            filteredGhazawat.map((g) => {
              const isOpen = Boolean(expandedIds[g.id]);
              const shareBody = `⚔️ ${g.title}\n📅 التاريخ: ${g.hijriDate} | 📍 الموقع: ${g.location}\n\n📜 سبب الغزوة وأحداثها:\n${g.reasonAndEvents}\n\n🏅 بطولات الصحابة والنتائج:\n${g.heroismAndOutcomes}\n\n📚 المصدر: ${g.source}\n— عبر تطبيق منارة ليبيا`;

              return (
                <article
                  key={g.id}
                  className="rounded-2xl border border-[#d4af37]/45 bg-[#072c22] overflow-hidden shadow-md"
                >
                  <button
                    type="button"
                    onClick={() => toggleExpand(g.id)}
                    className="w-full p-4 flex items-center justify-between gap-3 text-right hover:bg-[#09362a] transition-colors"
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <span className="w-10 h-10 rounded-xl gold-gradient-bg text-[#05261e] font-tabular text-sm font-extrabold flex items-center justify-center shrink-0">
                        {g.order}
                      </span>
                      <div className="min-w-0 space-y-0.5">
                        <h3 className="text-base sm:text-lg font-extrabold text-[#fae29c] truncate">
                          {g.title}
                        </h3>
                        <div className="flex flex-wrap items-center gap-3 text-xs text-[#b8d8cc]">
                          <span className="flex items-center gap-1">
                            <Calendar className="w-3.5 h-3.5 text-[#f3cf68]" />
                            <span>{g.hijriDate}</span>
                          </span>
                          <span className="flex items-center gap-1">
                            <MapPin className="w-3.5 h-3.5 text-[#f3cf68]" />
                            <span>{g.location}</span>
                          </span>
                        </div>
                      </div>
                    </div>
                    <span className="text-[#f3cf68] shrink-0">
                      {isOpen ? <ChevronUp className="w-5 h-5" /> : <ChevronDown className="w-5 h-5" />}
                    </span>
                  </button>

                  {isOpen && (
                    <div className="px-4 pb-5 pt-2 border-t border-[#d4af37]/25 space-y-4">
                      {g.quranOrHadithRef && (
                        <div className="rounded-xl border border-[#d4af37]/35 bg-[#041d17] p-3.5">
                          <p
                            style={{ fontSize: `${fontSizePx + 2}px`, lineHeight: 1.95 }}
                            className="font-amiri text-[#fae29c]"
                          >
                            {g.quranOrHadithRef}
                          </p>
                        </div>
                      )}

                      <div className="space-y-1.5">
                        <h4 className="text-xs font-extrabold text-[#f3cf68]">
                          سبب الغزوة وأحداثها
                        </h4>
                        <p
                          style={{ fontSize: `${fontSizePx}px`, lineHeight: 1.95 }}
                          className="text-[#eef5f2]"
                        >
                          {g.reasonAndEvents}
                        </p>
                      </div>

                      <div className="rounded-xl border border-[#34d399]/30 bg-[#05231b] p-3.5 space-y-1.5">
                        <h4 className="text-xs font-extrabold text-[#6ee7b7]">
                          بطولات الصحابة والنتائج
                        </h4>
                        <p
                          style={{ fontSize: `${Math.max(14, fontSizePx - 1)}px`, lineHeight: 1.9 }}
                          className="text-[#dcebe4]"
                        >
                          {g.heroismAndOutcomes}
                        </p>
                      </div>

                      <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-[#d4af37]/20">
                        <span className="px-3 py-1.5 rounded-lg border border-[#d4af37]/35 bg-[#041d17] text-[11px] font-bold text-[#fae29c] flex items-center gap-1.5">
                          <ScrollText className="w-3.5 h-3.5 text-[#f3cf68]" />
                          <span>المصدر الموثق: {g.source}</span>
                        </span>

                        <div className="flex items-center gap-2">
                          <button
                            type="button"
                            onClick={() => handleCopyText(g.id, shareBody)}
                            className="min-h-[38px] px-3 rounded-xl border border-[#d4af37]/35 bg-[#05231b] text-xs font-bold text-[#cde2d9] flex items-center gap-1.5"
                          >
                            {copiedId === g.id ? (
                              <>
                                <Check className="w-3.5 h-3.5 text-[#34d399]" />
                                <span>تم النسخ</span>
                              </>
                            ) : (
                              <>
                                <Copy className="w-3.5 h-3.5" />
                                <span>نسخ</span>
                              </>
                            )}
                          </button>

                          <a
                            href={buildWhatsAppHref(shareBody)}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="min-h-[38px] px-3.5 rounded-xl bg-[#15803d] hover:bg-[#166534] text-white text-xs font-extrabold flex items-center gap-1.5 transition-colors"
                          >
                            <Share2 className="w-3.5 h-3.5" />
                            <span>مشاركة واتساب</span>
                          </a>
                        </div>
                      </div>
                    </div>
                  )}
                </article>
              );
            })
          )}
        </div>
      )}

      {/* === TAB 3: CONQUESTS OF THE SAHABA (RIGHTLY GUIDED CALIPHS) === */}
      {!loading && !error && subTab === 'conquests' && (
        <div className="space-y-3">
          {filteredConquests.length === 0 ? (
            <div className="rounded-2xl border border-[#d4af37]/30 bg-[#072e24] p-8 text-center text-sm text-[#b8d8cc]">
              لا توجد نتائج مطابقة للبحث في فتوحات الصحابة رضي الله عنهم.
            </div>
          ) : (
            filteredConquests.map((c) => {
              const isOpen = Boolean(expandedIds[c.id]);
              const shareBody = `🏴 ${c.title}\n📅 التاريخ: ${c.hijriDate} | 📍 الموقع: ${c.location}\n\n📜 الأحداث التاريخية:\n${c.events}\n\n🌟 النتائج والعبر:\n${c.outcomesAndLessons}\n\n📚 المصدر: ${c.source}\n— عبر تطبيق منارة ليبيا`;

              return (
                <article
                  key={c.id}
                  className="rounded-2xl border border-[#d4af37]/45 bg-[#072c22] overflow-hidden shadow-md"
                >
                  <button
                    type="button"
                    onClick={() => toggleExpand(c.id)}
                    className="w-full p-4 flex items-center justify-between gap-3 text-right hover:bg-[#09362a] transition-colors"
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <span className="w-10 h-10 rounded-xl gold-gradient-bg text-[#05261e] font-tabular text-sm font-extrabold flex items-center justify-center shrink-0">
                        {c.order}
                      </span>
                      <div className="min-w-0 space-y-0.5">
                        <h3 className="text-base sm:text-lg font-extrabold text-[#fae29c] truncate">
                          {c.title}
                        </h3>
                        <div className="flex flex-wrap items-center gap-3 text-xs text-[#b8d8cc]">
                          <span className="flex items-center gap-1">
                            <Calendar className="w-3.5 h-3.5 text-[#f3cf68]" />
                            <span>{c.hijriDate}</span>
                          </span>
                          <span className="flex items-center gap-1">
                            <MapPin className="w-3.5 h-3.5 text-[#f3cf68]" />
                            <span>{c.location}</span>
                          </span>
                        </div>
                      </div>
                    </div>
                    <span className="text-[#f3cf68] shrink-0">
                      {isOpen ? <ChevronUp className="w-5 h-5" /> : <ChevronDown className="w-5 h-5" />}
                    </span>
                  </button>

                  {isOpen && (
                    <div className="px-4 pb-5 pt-2 border-t border-[#d4af37]/25 space-y-4">
                      <div className="space-y-1.5">
                        <h4 className="text-xs font-extrabold text-[#f3cf68]">
                          الأحداث التاريخية الموثقة
                        </h4>
                        <p
                          style={{ fontSize: `${fontSizePx}px`, lineHeight: 1.95 }}
                          className="text-[#eef5f2]"
                        >
                          {c.events}
                        </p>
                      </div>

                      <div className="rounded-xl border border-[#34d399]/30 bg-[#05231b] p-3.5 space-y-1.5">
                        <h4 className="text-xs font-extrabold text-[#6ee7b7]">
                          النتائج والدروس المستفادة
                        </h4>
                        <p
                          style={{ fontSize: `${Math.max(14, fontSizePx - 1)}px`, lineHeight: 1.9 }}
                          className="text-[#dcebe4]"
                        >
                          {c.outcomesAndLessons}
                        </p>
                      </div>

                      <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-[#d4af37]/20">
                        <span className="px-3 py-1.5 rounded-lg border border-[#d4af37]/35 bg-[#041d17] text-[11px] font-bold text-[#fae29c] flex items-center gap-1.5">
                          <ScrollText className="w-3.5 h-3.5 text-[#f3cf68]" />
                          <span>المصدر الموثق: {c.source}</span>
                        </span>

                        <div className="flex items-center gap-2">
                          <button
                            type="button"
                            onClick={() => handleCopyText(c.id, shareBody)}
                            className="min-h-[38px] px-3 rounded-xl border border-[#d4af37]/35 bg-[#05231b] text-xs font-bold text-[#cde2d9] flex items-center gap-1.5"
                          >
                            {copiedId === c.id ? (
                              <>
                                <Check className="w-3.5 h-3.5 text-[#34d399]" />
                                <span>تم النسخ</span>
                              </>
                            ) : (
                              <>
                                <Copy className="w-3.5 h-3.5" />
                                <span>نسخ</span>
                              </>
                            )}
                          </button>

                          <a
                            href={buildWhatsAppHref(shareBody)}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="min-h-[38px] px-3.5 rounded-xl bg-[#15803d] hover:bg-[#166534] text-white text-xs font-extrabold flex items-center gap-1.5 transition-colors"
                          >
                            <Share2 className="w-3.5 h-3.5" />
                            <span>مشاركة واتساب</span>
                          </a>
                        </div>
                      </div>
                    </div>
                  )}
                </article>
              );
            })
          )}
        </div>
      )}
    </div>
  );
};
