import React, { useEffect, useState } from 'react';
import { Compass, LocateFixed, X } from 'lucide-react';
import { LibyanCity } from '../types';
import { calculateDistanceToKaabaKm, calculateQiblaBearing, describeBearingAr } from '../lib/qibla';
import { QiblaCompassBadge } from './IslamicArtwork';

interface QiblaModalProps {
  open: boolean;
  city: LibyanCity;
  onClose: () => void;
}

export const QiblaModal: React.FC<QiblaModalProps> = ({ open, city, onClose }) => {
  const [coords, setCoords] = useState<{ lat: number; lng: number; isGps: boolean }>({
    lat: city.lat,
    lng: city.lng,
    isGps: false,
  });
  const [deviceHeading, setDeviceHeading] = useState<number | null>(null);
  const [gpsStatus, setGpsStatus] = useState<string | null>(null);

  useEffect(() => {
    if (!open) return;
    setCoords({ lat: city.lat, lng: city.lng, isGps: false });
    setGpsStatus(null);
  }, [open, city]);

  useEffect(() => {
    if (!open) return;
    const handleOrientation = (e: DeviceOrientationEvent) => {
      const webkitHeading = (e as DeviceOrientationEvent & { webkitCompassHeading?: number })
        .webkitCompassHeading;
      if (typeof webkitHeading === 'number' && !Number.isNaN(webkitHeading)) {
        setDeviceHeading(webkitHeading);
      } else if (typeof e.alpha === 'number' && !Number.isNaN(e.alpha)) {
        setDeviceHeading((360 - e.alpha) % 360);
      }
    };
    window.addEventListener('deviceorientation', handleOrientation, true);
    return () => window.removeEventListener('deviceorientation', handleOrientation, true);
  }, [open]);

  if (!open) return null;

  const qiblaBearing = calculateQiblaBearing(coords.lat, coords.lng);
  const distanceKm = calculateDistanceToKaabaKm(coords.lat, coords.lng);
  const needleRotation =
    deviceHeading !== null ? ((qiblaBearing - deviceHeading) % 360 + 360) % 360 : qiblaBearing;

  const handleRequestGps = () => {
    if (!navigator.geolocation) {
      setGpsStatus('المتصفح لا يدعم تحديد الموقع التلقائي.');
      return;
    }
    setGpsStatus('جاري تحديد موقعك بدقة...');
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setCoords({
          lat: pos.coords.latitude,
          lng: pos.coords.longitude,
          isGps: true,
        });
        setGpsStatus('تم تحديد موقعك عبر GPS بنجاح.');
      },
      () => {
        setGpsStatus('تعذر الوصول إلى GPS، يتم استخدام إحداثيات المدينة المختارة.');
      },
      { enableHighAccuracy: true, timeout: 8000 }
    );
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4"
      role="dialog"
      aria-modal="true"
      aria-label="بوصلة القبلة"
    >
      <div className="w-full max-w-sm rounded-2xl border border-[#d4af37]/55 bg-[#062920] p-5 shadow-2xl space-y-5">
        <div className="flex items-center justify-between border-b border-[#d4af37]/20 pb-3">
          <div className="flex items-center gap-2 text-[#f3cf68]">
            <Compass className="w-5 h-5" />
            <h3 className="text-lg font-bold">اتجاه القبلة الشريفة</h3>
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

        <div className="flex flex-col items-center py-2 space-y-4">
          <div className="relative">
            <QiblaCompassBadge bearingDeg={needleRotation} className="w-44 h-44" />
          </div>
          <div className="text-center space-y-1">
            <p className="text-2xl font-extrabold text-[#fae29c] font-tabular">
              {Math.round(qiblaBearing)}° {describeBearingAr(qiblaBearing)}
            </p>
            <p className="text-sm text-[#cde2d9]">
              الموقع: {coords.isGps ? 'موقعك الحالي (GPS)' : `${city.ar}، ${city.countryAr}`} · المسافة إلى الكعبة:{' '}
              <span className="font-tabular font-bold text-[#e7c86d]">
                {distanceKm.toLocaleString('ar-LY')} كم
              </span>
            </p>
            {deviceHeading !== null ? (
              <p className="text-xs text-[#9ed0be]">
                مستشعر البوصلة الحية مفعّل — وجّه رأس الهاتف مع السهم الأحمر.
              </p>
            ) : (
              <p className="text-xs text-[#9ed0be]">
                زاوية القبلة مقاسة من الشمال الجغرافي باتجاه الجنوب الشرقي نحو مكة المكرمة.
              </p>
            )}
          </div>
        </div>

        {gpsStatus && (
          <p className="text-center text-xs text-[#f3cf68] bg-[#0a3b2f] rounded-xl py-2 px-3 border border-[#d4af37]/25">
            {gpsStatus}
          </p>
        )}

        <button
          type="button"
          onClick={handleRequestGps}
          className="w-full min-h-[46px] flex items-center justify-center gap-2 rounded-xl gold-gradient-bg text-[#05261e] font-bold text-sm"
        >
          <LocateFixed className="w-4 h-4" />
          <span>تحديث عبر GPS الدقيق</span>
        </button>
      </div>
    </div>
  );
};
