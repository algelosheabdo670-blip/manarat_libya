import React, { useEffect, useMemo, useState } from 'react';
import { Bookmark, BookmarkCheck, ChevronLeft, ChevronRight, Loader2, Search, Share2 } from 'lucide-react';
import {
  BookmarkedHadith,
  HADITH_BOOKS,
  fetchHadithCollection,
  loadHadithBookmarks,
  saveHadithBookmarks,
} from '../lib/hadithApi';
import { DailyQuote, HadithEditionId, HadithItem } from '../types';

interface HadithViewProps {
  onOpenQuoteCard: (quote: DailyQuote) => void;
}

const PAGE_SIZE = 20;

function normalizeArabic(text: string): string {
  return text
    .replace(/[\u064B-\u065F\u0670\u06D6-\u06ED]/g, '')
    .replace(/[أإآ]/g, 'ا')
    .replace(/ة/g, 'ه')
    .replace(/ى/g, 'ي')
    .trim();
}

export const HadithView: React.FC<HadithViewProps> = ({ onOpenQuoteCard }) => {
  const [activeEdition, setActiveEdition] = useState<HadithEditionId | 'bookmarks'>('ara-nawawi');
  const [hadiths, setHadiths] = useState<HadithItem[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [page, setPage] = useState(1);
  const [bookmarks, setBookmarks] = useState<BookmarkedHadith[]>(() => loadHadithBookmarks());

  useEffect(() => {
    saveHadithBookmarks(bookmarks);
  }, [bookmarks]);

  useEffect(() => {
    if (activeEdition === 'bookmarks') return;
    let active = true;
    setLoading(true);
    setError(null);
    setPage(1);

    fetchHadithCollection(activeEdition)
      .then((items) => {
        if (!active) return;
        setHadiths(items);
      })
      .catch((err) => {
        if (!active) return;
        setError(err instanceof Error ? err.message : 'تعذر تحميل موسوعة الحديث.');
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [activeEdition]);

  const currentBookMeta = HADITH_BOOKS.find((b) => b.id === activeEdition);

  const filteredItems = useMemo(() => {
    const q = normalizeArabic(searchQuery);
    if (activeEdition === 'bookmarks') {
      if (!q) return bookmarks;
      return bookmarks.filter(
        (b) => normalizeArabic(b.text).includes(q) || normalizeArabic(b.bookTitle).includes(q)
      );
    }
    if (!q) return hadiths;
    return hadiths.filter(
      (h) =>
        normalizeArabic(h.text).includes(q) ||
        String(h.hadithnumber) === q ||
        (h.bookName ? normalizeArabic(h.bookName).includes(q) : false)
    );
  }, [activeEdition, hadiths, bookmarks, searchQuery]);

  const totalPages = Math.max(1, Math.ceil(filteredItems.length / PAGE_SIZE));
  const safePage = Math.min(page, totalPages);
  const pagedItems = filteredItems.slice((safePage - 1) * PAGE_SIZE, safePage * PAGE_SIZE);

  const toggleBookmark = (edition: HadithEditionId, bookTitle: string, h: HadithItem) => {
    const key = `${edition}:${h.hadithnumber}`;
    setBookmarks((prev) => {
      const exists = prev.some((b) => b.key === key);
      if (exists) return prev.filter((b) => b.key !== key);
      return [{ key, edition, bookTitle, hadithnumber: h.hadithnumber, text: h.text }, ...prev];
    });
  };

  return (
    <div className="max-w-5xl mx-auto px-3 sm:px-4 pt-4 pb-8 space-y-4">
      <div className="rounded-2xl border border-[#d4af37]/50 bg-[#072e24] p-4 space-y-3">
        <div>
          <h2 className="text-xl font-extrabold text-[#fae29c]">موسوعة الحديث النبوي الشريف</h2>
          <p className="text-xs text-[#b8d8cc]">
            دواوين السنة النبوية المعتمدة مع البحث الفوري والحفظ والاستخدام دون اتصال بعد التحميل
          </p>
        </div>

        {/* Collection Tabs */}
        <div className="flex items-center gap-2 overflow-x-auto no-scrollbar pb-1">
          {HADITH_BOOKS.map((book) => (
            <button
              key={book.id}
              type="button"
              onClick={() => setActiveEdition(book.id)}
              className={`min-h-[40px] px-3.5 rounded-xl text-xs font-bold whitespace-nowrap shrink-0 border transition-colors ${
                activeEdition === book.id
                  ? 'gold-gradient-bg text-[#05261e] border-transparent'
                  : 'border-[#d4af37]/30 bg-[#05231b] text-[#e0ede8] hover:border-[#d4af37]/70'
              }`}
            >
              {book.titleAr}
            </button>
          ))}
          <button
            type="button"
            onClick={() => {
              setActiveEdition('bookmarks');
              setPage(1);
            }}
            className={`min-h-[40px] px-3.5 rounded-xl text-xs font-bold whitespace-nowrap shrink-0 border flex items-center gap-1.5 ${
              activeEdition === 'bookmarks'
                ? 'gold-gradient-bg text-[#05261e] border-transparent'
                : 'border-[#d4af37]/30 bg-[#05231b] text-[#fae29c]'
            }`}
          >
            <BookmarkCheck className="w-4 h-4" />
            <span>المحفوظات ({bookmarks.length})</span>
          </button>
        </div>

        {currentBookMeta && (
          <div className="text-xs text-[#cde2d9] bg-[#05231b] rounded-xl px-3 py-2 border border-[#d4af37]/20">
            <strong className="text-[#f3cf68]">{currentBookMeta.authorAr}</strong> —{' '}
            {currentBookMeta.descriptionAr}
          </div>
        )}
      </div>

      {/* Search Bar */}
      <div className="relative">
        <Search className="w-4 h-4 text-[#d4af37] absolute right-3.5 top-1/2 -translate-y-1/2" />
        <input
          type="text"
          value={searchQuery}
          onChange={(e) => {
            setSearchQuery(e.target.value);
            setPage(1);
          }}
          placeholder="ابحث في نص الحديث أو رقم الحديث أو اسم الكتاب..."
          className="w-full min-h-[46px] rounded-2xl border border-[#d4af37]/40 bg-[#06271f] pr-10 pl-4 text-sm text-white placeholder:text-[#90b5a8]"
        />
      </div>

      {/* Content */}
      {loading && activeEdition !== 'bookmarks' ? (
        <div className="rounded-2xl border border-[#d4af37]/35 bg-[#072e24] p-10 flex flex-col items-center justify-center gap-3">
          <Loader2 className="w-8 h-8 animate-spin text-[#f3cf68]" />
          <p className="text-sm font-semibold text-[#cde2d9]">
            جاري تحميل {currentBookMeta?.titleAr}...
          </p>
        </div>
      ) : error && activeEdition !== 'bookmarks' ? (
        <div className="rounded-2xl border border-red-400/40 bg-[#072e24] p-6 text-center space-y-3">
          <p className="text-sm font-semibold text-red-200">{error}</p>
          <button
            type="button"
            onClick={() => setActiveEdition(activeEdition)}
            className="min-h-[42px] px-5 rounded-xl gold-gradient-bg text-[#05261e] text-xs font-bold"
          >
            إعادة المحاولة
          </button>
        </div>
      ) : pagedItems.length === 0 ? (
        <div className="rounded-2xl border border-[#d4af37]/30 bg-[#072e24] p-8 text-center text-sm text-[#b8d8cc]">
          {activeEdition === 'bookmarks'
            ? 'لم تقم بحفظ أي أحاديث بعد. اضغط على أيقونة الحفظ بجانب أي حديث لإضافته هنا.'
            : 'لا توجد نتائج مطابقة لبحثك في هذا الكتاب.'}
        </div>
      ) : (
        <div className="space-y-3">
          <div className="flex items-center justify-between text-xs text-[#b8d8cc] px-1">
            <span>
              إجمالي النتائج: <strong className="font-tabular text-[#fae29c]">{filteredItems.length}</strong>
            </span>
            <span>
              صفحة <strong className="font-tabular text-[#fae29c]">{safePage}</strong> من{' '}
              <strong className="font-tabular">{totalPages}</strong>
            </span>
          </div>

          {pagedItems.map((item) => {
            const isBmView = activeEdition === 'bookmarks';
            const editionId = isBmView
              ? (item as BookmarkedHadith).edition
              : (activeEdition as HadithEditionId);
            const bookTitle = isBmView
              ? (item as BookmarkedHadith).bookTitle
              : currentBookMeta?.titleAr || '';
            const hadithNum = item.hadithnumber;
            const bmKey = `${editionId}:${hadithNum}`;
            const isBookmarked = bookmarks.some((b) => b.key === bmKey);
            const sectionName = !isBmView ? (item as HadithItem).bookName : undefined;
            const grade = !isBmView ? (item as HadithItem).grades?.[0]?.grade : undefined;

            return (
              <article
                key={bmKey}
                className="rounded-2xl border border-[#d4af37]/35 bg-[#072c22] p-4 space-y-3"
              >
                <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                  <div className="flex flex-wrap items-center gap-2 text-[#f3cf68] font-bold">
                    <span>{bookTitle}</span>
                    <span aria-hidden="true">·</span>
                    <span>
                      حديث رقم <span className="font-tabular">{hadithNum}</span>
                    </span>
                    {sectionName && (
                      <>
                        <span aria-hidden="true">·</span>
                        <span className="text-[#cde2d9] font-normal">{sectionName}</span>
                      </>
                    )}
                    {grade && (
                      <>
                        <span aria-hidden="true">·</span>
                        <span className="text-[#34d399]">{grade}</span>
                      </>
                    )}
                  </div>

                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() =>
                        toggleBookmark(editionId, bookTitle, {
                          hadithnumber: hadithNum,
                          arabicnumber: hadithNum,
                          text: item.text,
                        })
                      }
                      className="min-h-[36px] min-w-[36px] flex items-center justify-center rounded-lg border border-[#d4af37]/30 bg-[#05231b] text-[#fae29c]"
                      aria-label="حفظ الحديث"
                    >
                      {isBookmarked ? (
                        <BookmarkCheck className="w-4 h-4 text-[#f3cf68]" />
                      ) : (
                        <Bookmark className="w-4 h-4" />
                      )}
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        onOpenQuoteCard({
                          id: `hadith-${editionId}-${hadithNum}`,
                          kind: 'hadith',
                          leadIn: 'حديث شريف:',
                          text: item.text.length > 260 ? `${item.text.slice(0, 260)}...` : item.text,
                          source: `(${bookTitle} · رقم ${hadithNum})`,
                        })
                      }
                      className="min-h-[36px] min-w-[36px] flex items-center justify-center rounded-lg border border-[#d4af37]/30 bg-[#05231b] text-[#fae29c]"
                      aria-label="تصميم بطاقة للحديث"
                    >
                      <Share2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>

                <p className="font-amiri text-lg sm:text-xl leading-loose text-white">
                  {item.text}
                </p>
              </article>
            );
          })}

          {totalPages > 1 && (
            <div className="flex items-center justify-center gap-3 pt-2">
              <button
                type="button"
                disabled={safePage <= 1}
                onClick={() => setPage((p) => Math.max(1, p - 1))}
                className="min-h-[42px] px-4 flex items-center gap-1 rounded-xl border border-[#d4af37]/40 bg-[#06271f] text-xs font-bold text-[#fae29c] disabled:opacity-40"
              >
                <ChevronRight className="w-4 h-4" />
                <span>السابق</span>
              </button>
              <span className="font-tabular text-xs font-bold text-[#cde2d9]">
                {safePage} / {totalPages}
              </span>
              <button
                type="button"
                disabled={safePage >= totalPages}
                onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                className="min-h-[42px] px-4 flex items-center gap-1 rounded-xl border border-[#d4af37]/40 bg-[#06271f] text-xs font-bold text-[#fae29c] disabled:opacity-40"
              >
                <span>التالي</span>
                <ChevronLeft className="w-4 h-4" />
              </button>
            </div>
          )}
        </div>
      )}
    </div>
  );
};
