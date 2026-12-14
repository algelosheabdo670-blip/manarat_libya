export type MainTab = 'home' | 'quran' | 'hadith' | 'history' | 'adhkar';

export type HistorySubTab = 'prophets' | 'ghazawat' | 'conquests';

export type QuranSubSection = 'reader' | 'talqeen';

export type AdhkarSubTab = 'adhkar' | 'tasbih' | 'alerts';

export type PrayerKey = 'Fajr' | 'Dhuhr' | 'Asr' | 'Maghrib' | 'Isha';

export type PrayerCalcMethodId = 'egyptian' | 'umm_al_qura' | 'mwl' | 'gulf';

export interface LibyanCity {
  id: string;
  ar: string;
  en: string;
  countryAr: string;
  lat: number;
  lng: number;
  timeZone: string;
  calcMethod?: PrayerCalcMethodId;
}

export interface PrayerTimings {
  Fajr: string;
  Sunrise: string;
  Dhuhr: string;
  Asr: string;
  Maghrib: string;
  Isha: string;
}

export interface PrayerDayData {
  timings: PrayerTimings;
  hijriFormatted: string;
  gregorianFormatted: string;
  weekdayAr: string;
  source: 'adhan' | 'aladhan' | 'cache' | 'offline';
}

export type PrayerOffsets = Record<PrayerKey, number>;

export interface SurahMeta {
  number: number;
  name: string;
  englishName: string;
  ayahsCount: number;
  revelationType: 'مكية' | 'مدنية';
  startPage: number;
}

export type QuranRiwayah = 'qaloon' | 'hafs';

export type ReciterId = 'dokali' | 'husary_qaloon' | 'maher' | 'yasser' | 'ajamy' | 'fares';

export interface ReciterMeta {
  id: ReciterId;
  nameAr: string;
  riwayah: QuranRiwayah;
  riwayahLabel: string;
  ayahEdition: string;
  getSurahPrimaryUrl: (surahNumber: number) => string;
  getSurahFallbackUrl: (surahNumber: number) => string;
}

export interface QuranAyah {
  number: number;
  numberInSurah: number;
  text: string;
  cleanText: string;
  tafseer: string;
  audioUrl: string;
  juz: number;
  page: number;
  hizbQuarter: number;
  sajda: boolean;
}

export interface KhatmahPlan {
  targetDays: number;
  startDate: string;
  currentPage: number;
  completedPages: number[];
  dailyPagesTarget: number;
}

export type HadithEditionId =
  | 'ara-bukhari'
  | 'ara-muslim'
  | 'ara-malik'
  | 'ara-abudawud'
  | 'ara-tirmidhi'
  | 'ara-nawawi';

export interface HadithBookMeta {
  id: HadithEditionId;
  titleAr: string;
  authorAr: string;
  totalApprox: number;
  descriptionAr: string;
}

export interface HadithItem {
  hadithnumber: number;
  arabicnumber: number | string;
  text: string;
  bookName?: string;
  grades?: Array<{ name: string; grade: string }>;
}

export interface AdhkarItem {
  id: string;
  categoryId: string;
  title: string;
  text: string;
  reference: string;
  repeat: number;
  virtue?: string;
}

export interface AdhkarCategory {
  id: string;
  title: string;
  subtitle: string;
}

export interface DailyQuote {
  id: string;
  kind: 'quran' | 'hadith';
  leadIn: string;
  text: string;
  source: string;
}

export interface MosqueDisplayConfig {
  mosqueName: string;
  noticeText: string;
  iqamahOffsets: PrayerOffsets;
}

export interface AlertSettings {
  prayerAlertsEnabled: boolean;
  adhanSoundEnabled: boolean;
  morningAdhkarEnabled: boolean;
  morningAdhkarTime: string;
  eveningAdhkarEnabled: boolean;
  eveningAdhkarTime: string;
}

export interface ProphetVerse {
  text: string;
  citation: string;
}

export interface ProphetStory {
  id: string;
  order: number;
  name: string;
  title: string;
  era: string;
  quranVerses: ProphetVerse[];
  narrative: string;
  lessons: string[];
  source: string;
}

export interface GhazwahStory {
  id: string;
  order: number;
  title: string;
  hijriDate: string;
  location: string;
  reasonAndEvents: string;
  heroismAndOutcomes: string;
  quranOrHadithRef?: string;
  source: string;
}

export interface ConquestStory {
  id: string;
  order: number;
  title: string;
  hijriDate: string;
  location: string;
  events: string;
  outcomesAndLessons: string;
  source: string;
}

export interface IslamicHistoryDataset {
  prophets: ProphetStory[];
  ghazawat: GhazwahStory[];
  conquests: ConquestStory[];
}
