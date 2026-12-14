import { ReciterId, ReciterMeta } from '../types';

export function padSurahNumber(surahNumber: number): string {
  return String(surahNumber).padStart(3, '0');
}

export const QURAN_RECITERS: ReciterMeta[] = [
  {
    id: 'dokali',
    nameAr: 'الشيخ الدوكالي محمد العالم',
    riwayah: 'qaloon',
    riwayahLabel: 'رواية قالون عن نافع',
    ayahEdition: 'ar.husary',
    getSurahPrimaryUrl: (surahNumber: number) =>
      `https://server12.mp3quran.net/dokali/${padSurahNumber(surahNumber)}.mp3`,
    getSurahFallbackUrl: (surahNumber: number) =>
      `https://cdn.islamic.network/quran/audio-surah/128/ar.husary/${surahNumber}.mp3`,
  },
  {
    id: 'husary_qaloon',
    nameAr: 'الشيخ محمود خليل الحصري',
    riwayah: 'qaloon',
    riwayahLabel: 'رواية قالون عن نافع',
    ayahEdition: 'ar.husary',
    getSurahPrimaryUrl: (surahNumber: number) =>
      `https://server13.mp3quran.net/husr/Rewayat-Qalon-A-n-Nafi/${padSurahNumber(surahNumber)}.mp3`,
    getSurahFallbackUrl: (surahNumber: number) =>
      `https://cdn.islamic.network/quran/audio-surah/128/ar.husary/${surahNumber}.mp3`,
  },
  {
    id: 'maher',
    nameAr: 'الشيخ ماهر المعيقلي',
    riwayah: 'hafs',
    riwayahLabel: 'رواية حفص عن عاصم',
    ayahEdition: 'ar.mahermuaiqly',
    getSurahPrimaryUrl: (surahNumber: number) =>
      `https://server12.mp3quran.net/maher/${padSurahNumber(surahNumber)}.mp3`,
    getSurahFallbackUrl: (surahNumber: number) =>
      `https://cdn.islamic.network/quran/audio-surah/128/ar.mahermuaiqly/${surahNumber}.mp3`,
  },
  {
    id: 'yasser',
    nameAr: 'الشيخ ياسر الدوسري',
    riwayah: 'hafs',
    riwayahLabel: 'رواية حفص عن عاصم',
    ayahEdition: 'ar.yasseraldossari',
    getSurahPrimaryUrl: (surahNumber: number) =>
      `https://server11.mp3quran.net/yasser/${padSurahNumber(surahNumber)}.mp3`,
    getSurahFallbackUrl: (surahNumber: number) =>
      `https://cdn.islamic.network/quran/audio-surah/128/ar.yasseraldossari/${surahNumber}.mp3`,
  },
  {
    id: 'ajamy',
    nameAr: 'الشيخ أحمد بن علي العجمي',
    riwayah: 'hafs',
    riwayahLabel: 'رواية حفص عن عاصم',
    ayahEdition: 'ar.ahmedajamy',
    getSurahPrimaryUrl: (surahNumber: number) =>
      `https://server10.mp3quran.net/ajm/${padSurahNumber(surahNumber)}.mp3`,
    getSurahFallbackUrl: (surahNumber: number) =>
      `https://cdn.islamic.network/quran/audio-surah/128/ar.ahmedajamy/${surahNumber}.mp3`,
  },
  {
    id: 'fares',
    nameAr: 'الشيخ فارس عباد',
    riwayah: 'hafs',
    riwayahLabel: 'رواية حفص عن عاصم',
    ayahEdition: 'ar.faresabbad',
    getSurahPrimaryUrl: (surahNumber: number) =>
      `https://server8.mp3quran.net/frs_a/${padSurahNumber(surahNumber)}.mp3`,
    getSurahFallbackUrl: (surahNumber: number) =>
      `https://cdn.islamic.network/quran/audio-surah/128/ar.faresabbad/${surahNumber}.mp3`,
  },
];

export function getReciterById(id: ReciterId): ReciterMeta {
  return QURAN_RECITERS.find((r) => r.id === id) || QURAN_RECITERS[0];
}

export function getAyahAudioUrl(ayahEdition: string, globalAyahNumber: number): string {
  return `https://cdn.islamic.network/quran/audio/128/${ayahEdition}/${globalAyahNumber}.mp3`;
}
