import { IslamicHistoryDataset } from '../types';

let cachedDataset: IslamicHistoryDataset | null = null;
let loadPromise: Promise<IslamicHistoryDataset> | null = null;

export async function fetchIslamicHistoryDataset(): Promise<IslamicHistoryDataset> {
  if (cachedDataset) {
    return cachedDataset;
  }
  if (loadPromise) {
    return loadPromise;
  }

  loadPromise = (async () => {
    const res = await fetch('/data/islamic-history.json');
    if (!res.ok) {
      throw new Error('تعذر تحميل موسوعة السيرة والقصص التاريخية.');
    }
    const data = (await res.json()) as IslamicHistoryDataset;
    if (!Array.isArray(data?.prophets) || !Array.isArray(data?.ghazawat) || !Array.isArray(data?.conquests)) {
      throw new Error('تنسيق بيانات السيرة والقصص غير مكتمل.');
    }
    cachedDataset = data;
    return data;
  })();

  try {
    return await loadPromise;
  } catch (err) {
    loadPromise = null;
    throw err;
  }
}
