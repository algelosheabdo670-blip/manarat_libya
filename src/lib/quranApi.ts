import { KhatmahPlan, QuranAyah, QuranRiwayah } from '../types';

const KHATMAH_KEY = 'manarat_khatmah_plan_v1';

interface ApiAyahRaw {
  number: number;
  numberInSurah: number;
  text: string;
  juz: number;
  page: number;
  hizbQuarter: number;
  sajda: boolean | object;
}

interface RawSurahEntry {
  number: number;
  ayahs: ApiAyahRaw[];
}

interface FullQuranFile {
  data?: {
    surahs?: RawSurahEntry[];
  };
}

const memorySurahCache = new Map<string, QuranAyah[]>();
const fullQuranPromises = new Map<string, Promise<RawSurahEntry[]>>();

async function loadLocalFullQuran(path: string, fallbackUrl: string): Promise<RawSurahEntry[]> {
  if (fullQuranPromises.has(path)) {
    return fullQuranPromises.get(path)!;
  }

  const loader = (async () => {
    try {
      const localRes = await fetch(path);
      if (localRes.ok) {
        const json = (await localRes.json()) as FullQuranFile;
        if (Array.isArray(json?.data?.surahs) && json.data.surahs.length === 114) {
          return json.data.surahs;
        }
      }
    } catch {
      // Fall back to remote endpoint below
    }

    const remoteRes = await fetch(fallbackUrl);
    if (!remoteRes.ok) {
      throw new Error('تعذر تحميل بيانات القرآن الكريم.');
    }
    const remoteJson = (await remoteRes.json()) as FullQuranFile;
    if (!Array.isArray(remoteJson?.data?.surahs)) {
      throw new Error('بيانات القرآن الكريم غير مكتملة.');
    }
    return remoteJson.data.surahs;
  })();

  fullQuranPromises.set(path, loader);
  try {
    return await loader;
  } catch (err) {
    fullQuranPromises.delete(path);
    throw err;
  }
}

export async function fetchSurahWithTafseer(
  surahNumber: number,
  riwayah: QuranRiwayah
): Promise<QuranAyah[]> {
  const cacheKey = `${surahNumber}_${riwayah}`;
  if (memorySurahCache.has(cacheKey)) {
    return memorySurahCache.get(cacheKey)!;
  }

  const primaryPath =
    riwayah === 'qaloon' ? '/data/quran-qaloon.json' : '/data/quran-hafs.json';
  const primaryFallbackUrl =
    riwayah === 'qaloon'
      ? 'https://api.alquran.cloud/v1/quran/ar.qaloon'
      : 'https://api.alquran.cloud/v1/quran/quran-uthmani';

  const [primarySurahs, cleanSurahs, tafseerSurahs] = await Promise.all([
    loadLocalFullQuran(primaryPath, primaryFallbackUrl),
    loadLocalFullQuran(
      '/data/quran-simple-clean.json',
      'https://api.alquran.cloud/v1/quran/quran-simple-clean'
    ),
    loadLocalFullQuran(
      '/data/quran-muyassar.json',
      'https://api.alquran.cloud/v1/quran/ar.muyassar'
    ).catch(() => [] as RawSurahEntry[]),
  ]);

  const primarySurah = primarySurahs.find((s) => s.number === surahNumber);
  const cleanSurah = cleanSurahs.find((s) => s.number === surahNumber);
  const tafseerSurah = tafseerSurahs.find((s) => s.number === surahNumber);

  if (!primarySurah || !Array.isArray(primarySurah.ayahs)) {
    throw new Error('تعذر العثور على السورة المطلوبة.');
  }

  const cleanMap = new Map<number, string>();
  for (const c of cleanSurah?.ayahs || []) {
    cleanMap.set(c.numberInSurah, c.text.replace(/\uFEFF/g, '').trim());
  }

  const tafseerMap = new Map<number, string>();
  for (const t of tafseerSurah?.ayahs || []) {
    tafseerMap.set(t.numberInSurah, t.text.replace(/\uFEFF/g, '').trim());
  }

  const merged: QuranAyah[] = primarySurah.ayahs.map((ayah) => {
    const cleanText = cleanMap.get(ayah.numberInSurah) || ayah.text.replace(/\uFEFF/g, '').trim();
    const tafseerText =
      tafseerMap.get(ayah.numberInSurah) || 'التفسير الميسر غير متاح لهذه الآية.';

    return {
      number: ayah.number,
      numberInSurah: ayah.numberInSurah,
      text: ayah.text.replace(/\uFEFF/g, '').trim(),
      cleanText,
      tafseer: tafseerText,
      audioUrl: `https://cdn.islamic.network/quran/audio/128/ar.husary/${ayah.number}.mp3`,
      juz: ayah.juz,
      page: ayah.page,
      hizbQuarter: ayah.hizbQuarter,
      sajda: Boolean(ayah.sajda),
    };
  });

  memorySurahCache.set(cacheKey, merged);
  return merged;
}

export function loadKhatmahPlan(): KhatmahPlan {
  try {
    const raw = localStorage.getItem(KHATMAH_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as KhatmahPlan;
      if (parsed && typeof parsed.targetDays === 'number') {
        return parsed;
      }
    }
  } catch {
    // Fallback
  }
  return {
    targetDays: 30,
    startDate: new Date().toISOString().slice(0, 10),
    currentPage: 1,
    completedPages: [],
    dailyPagesTarget: 20,
  };
}

export function saveKhatmahPlan(plan: KhatmahPlan): void {
  try {
    localStorage.setItem(KHATMAH_KEY, JSON.stringify(plan));
  } catch {
    // Ignore
  }
}
