import { HadithBookMeta, HadithEditionId, HadithItem } from '../types';

export const HADITH_BOOKS: HadithBookMeta[] = [
  {
    id: 'ara-nawawi',
    titleAr: 'الأربعون النووية',
    authorAr: 'الإمام يحيى بن شرف النووي',
    totalApprox: 42,
    descriptionAr: 'جوامع الكلم وأصول الدين في أربعين حديثاً منتقاة (متوفر دون اتصال).',
  },
  {
    id: 'ara-malik',
    titleAr: 'موطأ الإمام مالك',
    authorAr: 'الإمام مالك بن أنس (إمام دار الهجرة)',
    totalApprox: 1850,
    descriptionAr: 'من أقدم وأوثق دواوين الحديث النبوي وآثار الصحابة (متوفر دون اتصال).',
  },
  {
    id: 'ara-bukhari',
    titleAr: 'صحيح البخاري',
    authorAr: 'الإمام محمد بن إسماعيل البخاري',
    totalApprox: 7563,
    descriptionAr: 'أصح كتاب بعد كتاب الله تعالى في الحديث النبوي الشريف (متوفر دون اتصال).',
  },
  {
    id: 'ara-muslim',
    titleAr: 'صحيح مسلم',
    authorAr: 'الإمام مسلم بن الحجاج النيسابوري',
    totalApprox: 7453,
    descriptionAr: 'الجامع الصحيح المسند من حديث رسول الله ﷺ (متوفر دون اتصال).',
  },
  {
    id: 'ara-abudawud',
    titleAr: 'سنن أبي داود',
    authorAr: 'الإمام سليمان بن الأشعث السجستاني',
    totalApprox: 5274,
    descriptionAr: 'ديوان حافل بأحاديث العبادات والمعاملات والآداب النبوية.',
  },
  {
    id: 'ara-tirmidhi',
    titleAr: 'جامع الترمذي',
    authorAr: 'الإمام محمد بن عيسى الترمذي',
    totalApprox: 3956,
    descriptionAr: 'الجامع الكبير للحديث النبوي الشريف مع بيان درجات الروايات.',
  },
];

const LOCAL_HADITH_PATHS: Partial<Record<HadithEditionId, string>> = {
  'ara-bukhari': '/data/hadith-bukhari.json',
  'ara-muslim': '/data/hadith-muslim.json',
  'ara-malik': '/data/hadith-malik.json',
  'ara-nawawi': '/data/hadith-nawawi.json',
};

const memoryHadithCache = new Map<HadithEditionId, HadithItem[]>();
const BOOKMARKS_KEY = 'manarat_hadith_bookmarks_v1';

const DB_NAME = 'manarat_hadith_db_v1';
const STORE_NAME = 'editions';

function openHadithDb(): Promise<IDBDatabase | null> {
  if (typeof indexedDB === 'undefined') return Promise.resolve(null);
  return new Promise((resolve) => {
    try {
      const req = indexedDB.open(DB_NAME, 1);
      req.onupgradeneeded = () => {
        const db = req.result;
        if (!db.objectStoreNames.contains(STORE_NAME)) {
          db.createObjectStore(STORE_NAME);
        }
      };
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => resolve(null);
    } catch {
      resolve(null);
    }
  });
}

async function readFromIdb(edition: HadithEditionId): Promise<HadithItem[] | null> {
  const db = await openHadithDb();
  if (!db) return null;
  return new Promise((resolve) => {
    try {
      const tx = db.transaction(STORE_NAME, 'readonly');
      const store = tx.objectStore(STORE_NAME);
      const req = store.get(edition);
      req.onsuccess = () => resolve(Array.isArray(req.result) ? req.result : null);
      req.onerror = () => resolve(null);
    } catch {
      resolve(null);
    }
  });
}

async function writeToIdb(edition: HadithEditionId, items: HadithItem[]): Promise<void> {
  const db = await openHadithDb();
  if (!db) return;
  try {
    const tx = db.transaction(STORE_NAME, 'readwrite');
    tx.objectStore(STORE_NAME).put(items, edition);
  } catch {
    // Ignore IDB write error
  }
}

export async function fetchHadithCollection(edition: HadithEditionId): Promise<HadithItem[]> {
  if (memoryHadithCache.has(edition)) {
    return memoryHadithCache.get(edition)!;
  }

  const cachedIdb = await readFromIdb(edition);
  if (cachedIdb && cachedIdb.length > 0) {
    memoryHadithCache.set(edition, cachedIdb);
    return cachedIdb;
  }

  const localPath = LOCAL_HADITH_PATHS[edition];
  const remoteUrl = `https://cdn.jsdelivr.net/gh/fawazahmed0/hadith-api@1/editions/${edition}.min.json`;

  let res: Response | null = null;
  if (localPath) {
    try {
      const localRes = await fetch(localPath);
      if (localRes.ok) {
        res = localRes;
      }
    } catch {
      // Fallback to remote CDN below
    }
  }

  if (!res) {
    res = await fetch(remoteUrl);
  }

  if (!res.ok) {
    throw new Error('تعذر تحميل موسوعة الحديث، يرجى المحاولة لاحقاً.');
  }

  const data = await res.json();
  const sections = (data?.metadata?.sections || {}) as Record<string, string>;
  const sectionDetails = (data?.metadata?.section_details || {}) as Record<
    string,
    { hadithnumber_first: number; hadithnumber_last: number }
  >;

  const rawHadiths = (data?.hadiths || []) as Array<{
    hadithnumber: number;
    arabicnumber?: number | string;
    text?: string;
    grades?: Array<{ name: string; grade: string }>;
  }>;

  const sectionEntries = Object.entries(sectionDetails).map(([secKey, range]) => ({
    name: sections[secKey] || '',
    first: range.hadithnumber_first,
    last: range.hadithnumber_last,
  }));

  const normalized: HadithItem[] = rawHadiths
    .filter((h) => typeof h.text === 'string' && h.text.trim().length > 0)
    .map((h) => {
      const matchedSec = sectionEntries.find(
        (s) => h.hadithnumber >= s.first && h.hadithnumber <= s.last && s.name
      );
      return {
        hadithnumber: h.hadithnumber,
        arabicnumber: h.arabicnumber ?? h.hadithnumber,
        text: (h.text || '').trim(),
        bookName: matchedSec?.name || undefined,
        grades: h.grades,
      };
    });

  memoryHadithCache.set(edition, normalized);
  void writeToIdb(edition, normalized);

  return normalized;
}

export interface BookmarkedHadith {
  key: string;
  edition: HadithEditionId;
  bookTitle: string;
  hadithnumber: number;
  text: string;
}

export function loadHadithBookmarks(): BookmarkedHadith[] {
  try {
    const raw = localStorage.getItem(BOOKMARKS_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function saveHadithBookmarks(bookmarks: BookmarkedHadith[]): void {
  try {
    localStorage.setItem(BOOKMARKS_KEY, JSON.stringify(bookmarks));
  } catch {
    // Ignore
  }
}
