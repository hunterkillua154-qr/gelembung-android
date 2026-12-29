import React, { useEffect, useRef, useState } from 'react';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import { AlarmClock, BellOff, BellRing, Gift, HeartHandshake, Lock, MapPin, MessageSquareHeart, Plus, Send, Sparkles } from 'lucide-react';
import {
  BirthdayCelebrationState,
  CoupleSpace,
  DailyQuestionState,
  JournalEntry,
  LoveJarNote,
  PartnerId,
  TimeCapsuleItem,
  WatchPartyState,
} from '../types/appTypes';
import {
  requestExternalNotifPermission,
} from '../utils/soundEffects';
import { WatchTogetherCard } from './WatchTogetherCard';
import { BirthdayCelebrationCard } from './BirthdayCelebrationCard';

export interface MorningAlarmSettings {
  enabled: boolean;
  hour: number;
  minute: number;
  label: string;
  lastFiredKey?: string;
}

interface MomentsSectionProps {
  space: CoupleSpace;
  activePartner: PartnerId;
  entries: JournalEntry[];
  loveJar: LoveJarNote[];
  capsules: TimeCapsuleItem[];
  dailyQuestion: DailyQuestionState;
  onAddLoveNote: (msg: string) => void;
  onAddCapsule: (title: string, msg: string, unlockDate: string) => void;
  onAnswerDailyQuestion: (answer: string) => void;
  onUpdateSpace: (next: CoupleSpace) => void;
  autoLocationEnabled: boolean;
  locationSyncStatus: string | null;
  onToggleAutoLocation: (enabled: boolean) => void;
  onSyncLocationNow: () => void;
  alarm: MorningAlarmSettings;
  alarmRinging: boolean;
  onUpdateAlarm: React.Dispatch<React.SetStateAction<MorningAlarmSettings>>;
  onTestAlarm: () => void;
  onDismissAlarm: () => void;
  watchState: WatchPartyState | null;
  onUpdateWatchState: (next: WatchPartyState | null) => void;
  birthdayState: BirthdayCelebrationState | null;
  onUpdateBirthdayState: (next: BirthdayCelebrationState | null) => void;
  onRewardPlant: (pts: number) => void;
}

function haversineKm(lat1: number, lon1: number, lat2: number, lon2: number): number {
  const toRad = (deg: number) => (deg * Math.PI) / 180;
  const R = 6371;
  const dLat = toRad(lat2 - lat1);
  const dLon = toRad(lon2 - lon1);
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLon / 2) ** 2;
  return R * (2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a)));
}

export const ALARM_STORAGE_KEY = 'tumbuh_morning_alarm_v1';

export function loadAlarmSettings(): MorningAlarmSettings {
  try {
    const raw = localStorage.getItem(ALARM_STORAGE_KEY);
    if (raw) {
      const p = JSON.parse(raw) as Partial<MorningAlarmSettings>;
      return {
        enabled: Boolean(p.enabled),
        hour: typeof p.hour === 'number' ? p.hour : 5,
        minute: typeof p.minute === 'number' ? p.minute : 30,
        label: p.label?.trim() || 'Selamat pagi! Waktunya bangun, minum air putih & menyapa hari 🌱',
        lastFiredKey: p.lastFiredKey,
      };
    }
  } catch {
    // Ignore storage error
  }
  return {
    enabled: false,
    hour: 5,
    minute: 30,
    label: 'Selamat pagi! Waktunya bangun, minum air putih & menyapa hari 🌱',
  };
}

export const MomentsSection: React.FC<MomentsSectionProps> = ({
  space,
  activePartner,
  entries,
  loveJar,
  capsules,
  dailyQuestion,
  onAddLoveNote,
  onAddCapsule,
  onAnswerDailyQuestion,
  onUpdateSpace,
  autoLocationEnabled,
  locationSyncStatus,
  onToggleAutoLocation,
  onSyncLocationNow,
  alarm,
  alarmRinging,
  onUpdateAlarm,
  onTestAlarm,
  onDismissAlarm,
  watchState,
  onUpdateWatchState,
  birthdayState,
  onUpdateBirthdayState,
  onRewardPlant,
}) => {
  const mapRef = useRef<HTMLDivElement | null>(null);
  const mapInstanceRef = useRef<L.Map | null>(null);

  const [loveMsg, setLoveMsg] = useState('');
  const [capTitle, setCapTitle] = useState('');
  const [capMsg, setCapMsg] = useState('');
  const [capDate, setCapDate] = useState(new Date(Date.now() + 30 * 86400000).toISOString().slice(0, 10));
  const [questionAns, setQuestionAns] = useState('');

  const distanceKm = haversineKm(space.diraLat, space.diraLon, space.rakaLat, space.rakaLon);
  const myName = activePartner === 'dira' ? space.diraName : space.rakaName;
  const partnerName = activePartner === 'dira' ? space.rakaName : space.diraName;
  const photoEntries = entries.filter((e) => !e.deletedAt && e.photoUrl);

  useEffect(() => {
    if (!mapRef.current || !space.distanceConsent) return;
    if (mapInstanceRef.current) {
      mapInstanceRef.current.remove();
      mapInstanceRef.current = null;
    }

    const map = L.map(mapRef.current, { zoomControl: true, scrollWheelZoom: false });
    mapInstanceRef.current = map;

    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
      attribution: '&copy; OpenStreetMap',
      maxZoom: 18,
    }).addTo(map);

    const p1: L.LatLngExpression = [space.diraLat, space.diraLon];
    const p2: L.LatLngExpression = [space.rakaLat, space.rakaLon];

    L.circleMarker(p1, { radius: 9, color: '#2F6F4F', fillColor: '#A8D5BA', fillOpacity: 0.9 })
      .addTo(map)
      .bindPopup(`${space.diraName} (${space.diraCity})`);

    L.circleMarker(p2, { radius: 9, color: '#B8576C', fillColor: '#D97C8F', fillOpacity: 0.9 })
      .addTo(map)
      .bindPopup(`${space.rakaName} (${space.rakaCity})`);

    L.polyline([p1, p2], { color: '#D97C8F', weight: 3, dashArray: '6 6' }).addTo(map);
    map.fitBounds(L.latLngBounds([p1, p2]).pad(0.28));

    return () => {
      map.remove();
      mapInstanceRef.current = null;
    };
  }, [space.diraLat, space.diraLon, space.rakaLat, space.rakaLon, space.diraName, space.rakaName, space.diraCity, space.rakaCity, space.distanceConsent]);

  return (
    <div className="space-y-6">
      <div>
        <h2 className="font-display text-2xl font-semibold flex items-center gap-2">
          <Sparkles className="h-6 w-6 text-[#D97C8F]" />
          Momen, Nonton Bareng &amp; Peta Jarak
        </h2>
        <p className="text-sm text-[#5C7365] dark:text-[#A9BEB1]">
          Nonton bareng tersinkron, garis jarak kota kalian, kartu kenangan foto, pertanyaan harian, dan kapsul waktu.
        </p>
      </div>

      {/* Birthday Celebration & Lock */}
      <BirthdayCelebrationCard
        diraName={space.diraName}
        rakaName={space.rakaName}
        activePartner={activePartner}
        birthdayState={birthdayState}
        onUpdateBirthday={onUpdateBirthdayState}
        onRewardPlant={onRewardPlant}
      />

      {/* Watch Together (YouTube & Link Video) */}
      <WatchTogetherCard
        activePartner={activePartner}
        myName={myName}
        watchState={watchState}
        onUpdateWatchState={onUpdateWatchState}
      />

      {/* Distance Map */}
      <section className="rounded-3xl bg-[#FFFDF7] dark:bg-[#1D2721] border border-[#E5DCC8] dark:border-[#2E3D34] p-6 space-y-4 shadow-sm">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <p className="text-xs font-semibold text-[#2F6F4F] dark:text-[#8FC4A3] flex items-center gap-1.5">
              <MapPin className="h-4 w-4" />
              Jarak Terbentang Antara Kita
            </p>
            <h3 className="font-display text-xl font-semibold mt-0.5">
              {space.diraCity} ↔ {space.rakaCity} · {Math.round(distanceKm).toLocaleString('id-ID')} km
            </h3>
          </div>
          <button
            type="button"
            onClick={() => onUpdateSpace({ ...space, distanceConsent: !space.distanceConsent })}
            className="rounded-xl border border-[#DFD5BE] dark:border-[#34463B] px-3.5 py-2 text-xs font-medium cursor-pointer"
          >
            {space.distanceConsent ? 'Sembunyikan Peta' : 'Tampilkan Peta'}
          </button>
        </div>

        {space.distanceConsent ? (
          <div
            ref={mapRef}
            className="w-full h-64 rounded-2xl overflow-hidden border border-[#E5DCC8] dark:border-[#2E3D34] z-10"
          />
        ) : (
          <div className="rounded-2xl bg-[#FAF3E3] dark:bg-[#26332B] p-6 text-center text-xs text-[#5C7365] dark:text-[#A9BEB1]">
            Peta disembunyikan sementara atas izin privasi kalian berdua.
          </div>
        )}

        <div className="rounded-2xl bg-[#FAF3E3] dark:bg-[#26332B] p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs">
          <div className="space-y-1">
            <p className="font-semibold text-[#1E3328] dark:text-[#F2EDE4]">
              Lokasi Otomatis {myName}:{' '}
              {activePartner === 'dira'
                ? `${space.diraDistrict}, ${space.diraCity}`
                : `${space.rakaDistrict}, ${space.rakaCity}`}
            </p>
            <p className="text-[#5C7365] dark:text-[#A9BEB1]">
              {locationSyncStatus ||
                (autoLocationEnabled
                  ? 'Aktif · Otomatis menyesuaikan kota & koordinat saat kamu berpindah posisi.'
                  : 'Nonaktif · Lokasi hanya berubah saat kamu memperbarui manual.')}
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => onToggleAutoLocation(!autoLocationEnabled)}
              className={`rounded-xl px-3.5 py-2 text-xs font-semibold cursor-pointer ${
                autoLocationEnabled
                  ? 'bg-[#2F6F4F] text-white dark:bg-[#8FC4A3] dark:text-[#141C17]'
                  : 'border border-[#DFD5BE] dark:border-[#34463B] bg-[#FFFDF7] dark:bg-[#1D2721]'
              }`}
            >
              {autoLocationEnabled ? 'Otomatis: Aktif' : 'Otomatis: Mati'}
            </button>
            <button
              type="button"
              onClick={onSyncLocationNow}
              className="rounded-xl border border-[#DFD5BE] dark:border-[#34463B] bg-[#FFFDF7] dark:bg-[#1D2721] px-3.5 py-2 text-xs font-semibold cursor-pointer"
            >
              Perbarui Posisi Sekarang
            </button>
          </div>
        </div>
      </section>

      {/* Daily Question & Love Jar */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <section className="rounded-3xl bg-[#FFFDF7] dark:bg-[#1D2721] border border-[#E5DCC8] dark:border-[#2E3D34] p-6 space-y-4 shadow-sm">
          <h3 className="font-display text-lg font-semibold flex items-center gap-2">
            <MessageSquareHeart className="h-5 w-5 text-[#D97C8F]" />
            Pertanyaan Harian Berdua
          </h3>
          <p className="rounded-2xl bg-[#FAF3E3] dark:bg-[#26332B] p-4 text-sm font-medium">
            “{dailyQuestion.question}”
          </p>
          <div className="space-y-2 text-xs">
            <div className="rounded-xl border border-[#EFE6D2] dark:border-[#2E3D34] p-3">
              <span className="font-semibold">{space.diraName}: </span>
              <span>{dailyQuestion.diraAnswer || 'Belum menjawab hari ini'}</span>
            </div>
            <div className="rounded-xl border border-[#EFE6D2] dark:border-[#2E3D34] p-3">
              <span className="font-semibold">{space.rakaName}: </span>
              <span>{dailyQuestion.rakaAnswer || 'Belum menjawab hari ini'}</span>
            </div>
          </div>
          <div className="flex gap-2">
            <input
              value={questionAns}
              onChange={(e) => setQuestionAns(e.target.value)}
              placeholder={`Tulis jawaban ${myName}...`}
              className="flex-1 rounded-xl border border-[#DFD5BE] dark:border-[#34463B] bg-[#FFF8EC] dark:bg-[#141C17] px-3.5 py-2 text-xs"
            />
            <button
              type="button"
              onClick={() => {
                if (questionAns.trim()) {
                  onAnswerDailyQuestion(questionAns.trim());
                  setQuestionAns('');
                }
              }}
              className="rounded-xl bg-[#2F6F4F] dark:bg-[#8FC4A3] text-white dark:text-[#141C17] px-3.5 py-2 text-xs font-semibold cursor-pointer inline-flex items-center gap-1"
            >
              <Send className="h-3.5 w-3.5" />
              Kirim
            </button>
          </div>
        </section>

        <section className="rounded-3xl bg-[#FFFDF7] dark:bg-[#1D2721] border border-[#E5DCC8] dark:border-[#2E3D34] p-6 space-y-4 shadow-sm">
          <h3 className="font-display text-lg font-semibold flex items-center gap-2">
            <HeartHandshake className="h-5 w-5 text-[#2F6F4F] dark:text-[#8FC4A3]" />
            Toples Cinta ({loveJar.length})
          </h3>
          <div className="space-y-2.5 max-h-56 overflow-y-auto pr-1">
            {loveJar.map((note) => (
              <div
                key={note.id}
                className="rounded-2xl bg-[#FAF3E3] dark:bg-[#26332B] p-3.5 text-xs space-y-1"
              >
                <p className="font-semibold text-[#2F6F4F] dark:text-[#8FC4A3]">{note.authorName}</p>
                <p className="leading-relaxed">{note.message}</p>
              </div>
            ))}
          </div>
          <div className="flex gap-2">
            <input
              value={loveMsg}
              onChange={(e) => setLoveMsg(e.target.value)}
              placeholder={`Tulis pesan apresiasi untuk ${partnerName}...`}
              className="flex-1 rounded-xl border border-[#DFD5BE] dark:border-[#34463B] bg-[#FFF8EC] dark:bg-[#141C17] px-3.5 py-2 text-xs"
            />
            <button
              type="button"
              onClick={() => {
                if (loveMsg.trim()) {
                  onAddLoveNote(loveMsg.trim());
                  setLoveMsg('');
                }
              }}
              className="rounded-xl bg-[#D97C8F] text-white px-3.5 py-2 text-xs font-semibold cursor-pointer inline-flex items-center gap-1"
            >
              <Plus className="h-3.5 w-3.5" />
              Simpan
            </button>
          </div>
        </section>
      </div>

      {/* Time Capsules + Photo Gallery */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <section className="rounded-3xl bg-[#FFFDF7] dark:bg-[#1D2721] border border-[#E5DCC8] dark:border-[#2E3D34] p-6 space-y-4 shadow-sm">
          <h3 className="font-display text-lg font-semibold flex items-center gap-2">
            <Gift className="h-5 w-5 text-[#D97C8F]" />
            Kapsul Waktu ({capsules.length})
          </h3>
          <div className="space-y-2.5">
            {capsules.map((cap) => {
              const unlocked = new Date(cap.unlockDate).getTime() <= Date.now();
              return (
                <div
                  key={cap.id}
                  className="rounded-2xl bg-[#FAF3E3] dark:bg-[#26332B] p-4 space-y-1 text-xs"
                >
                  <div className="flex items-center justify-between">
                    <span className="font-semibold text-sm">{cap.title}</span>
                    <span className="font-mono-tabular opacity-75">Buka: {cap.unlockDate}</span>
                  </div>
                  <p className="opacity-80">Dari {cap.authorName}</p>
                  {unlocked ? (
                    <p className="pt-1 leading-relaxed">{cap.message}</p>
                  ) : (
                    <p className="pt-1 inline-flex items-center gap-1 text-[#B8576C]">
                      <Lock className="h-3 w-3" /> Terkunci sampai tanggal pertemuan tiba
                    </p>
                  )}
                </div>
              );
            })}
          </div>
          <div className="space-y-2 pt-2 border-t border-[#EFE6D2] dark:border-[#2E3D34]">
            <div className="flex gap-2">
              <input
                value={capTitle}
                onChange={(e) => setCapTitle(e.target.value)}
                placeholder="Judul kapsul waktu..."
                className="flex-1 rounded-xl border border-[#DFD5BE] dark:border-[#34463B] bg-[#FFF8EC] dark:bg-[#141C17] px-3 py-2 text-xs"
              />
              <input
                type="date"
                value={capDate}
                onChange={(e) => setCapDate(e.target.value)}
                className="rounded-xl border border-[#DFD5BE] dark:border-[#34463B] bg-[#FFF8EC] dark:bg-[#141C17] px-2.5 py-2 text-xs"
              />
            </div>
            <div className="flex gap-2">
              <input
                value={capMsg}
                onChange={(e) => setCapMsg(e.target.value)}
                placeholder="Pesan rahasia untuk dibuka nanti..."
                className="flex-1 rounded-xl border border-[#DFD5BE] dark:border-[#34463B] bg-[#FFF8EC] dark:bg-[#141C17] px-3 py-2 text-xs"
              />
              <button
                type="button"
                onClick={() => {
                  if (capTitle.trim() && capMsg.trim()) {
                    onAddCapsule(capTitle.trim(), capMsg.trim(), capDate);
                    setCapTitle('');
                    setCapMsg('');
                  }
                }}
                className="rounded-xl bg-[#2F6F4F] dark:bg-[#8FC4A3] text-white dark:text-[#141C17] px-4 py-2 text-xs font-semibold cursor-pointer"
              >
                Kunci
              </button>
            </div>
          </div>
        </section>

        <section className="rounded-3xl bg-[#FFFDF7] dark:bg-[#1D2721] border border-[#E5DCC8] dark:border-[#2E3D34] p-6 space-y-4 shadow-sm">
          <h3 className="font-display text-lg font-semibold">Galeri Kenangan ({photoEntries.length})</h3>
          <div className="grid grid-cols-2 gap-3">
            {photoEntries.map((ent) => (
              <div
                key={ent.id}
                className="rounded-2xl overflow-hidden border border-[#E5DCC8] dark:border-[#2E3D34] bg-[#FAF3E3] dark:bg-[#26332B]"
              >
                <img
                  src={ent.photoUrl}
                  alt={ent.title}
                  referrerPolicy="no-referrer"
                  className="w-full h-32 object-cover"
                />
                <div className="p-2.5">
                  <p className="text-xs font-semibold truncate">{ent.title}</p>
                  <p className="text-[11px] opacity-70 truncate">{ent.location}</p>
                </div>
              </div>
            ))}
          </div>
        </section>
      </div>

      {/* Offline Morning Wake-Up Alarm */}
      <section className="rounded-3xl bg-[#FFFDF7] dark:bg-[#1D2721] border border-[#E5DCC8] dark:border-[#2E3D34] p-6 space-y-4 shadow-sm">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h3 className="font-display text-lg font-semibold flex items-center gap-2">
              <AlarmClock className="h-5 w-5 text-[#2F6F4F] dark:text-[#8FC4A3]" />
              Alarm Bangun Pagi (Offline)
            </h3>
            <p className="text-xs text-[#5C7365] dark:text-[#A9BEB1]">
              Alarm lokal untuk membangunkan diri sendiri dengan nada lembut bertema kebun. Bekerja offline &amp; muncul di notifikasi luar aplikasi.
            </p>
          </div>
          <button
            type="button"
            onClick={() => {
              const nextEnabled = !alarm.enabled;
              if (nextEnabled) requestExternalNotifPermission();
              onUpdateAlarm((prev) => ({ ...prev, enabled: nextEnabled, lastFiredKey: undefined }));
            }}
            className={`rounded-xl px-4 py-2 text-xs font-semibold cursor-pointer inline-flex items-center gap-1.5 ${
              alarm.enabled
                ? 'bg-[#2F6F4F] text-white dark:bg-[#8FC4A3] dark:text-[#141C17]'
                : 'bg-[#FAF3E3] dark:bg-[#26332B] border border-[#DFD5BE] dark:border-[#34463B]'
            }`}
          >
            {alarm.enabled ? <BellRing className="h-4 w-4" /> : <BellOff className="h-4 w-4" />}
            {alarm.enabled
              ? `Aktif (${String(alarm.hour).padStart(2, '0')}:${String(alarm.minute).padStart(2, '0')})`
              : 'Nonaktif'}
          </button>
        </div>

        {alarmRinging && (
          <div className="rounded-2xl bg-[#D97C8F]/20 border border-[#D97C8F] p-4 flex flex-wrap items-center justify-between gap-3">
            <div>
              <p className="text-sm font-semibold text-[#B8576C]">⏰ Alarm Bangun Pagi Berbunyi!</p>
              <p className="text-xs mt-0.5">{alarm.label}</p>
            </div>
            <button
              type="button"
              onClick={onDismissAlarm}
              className="rounded-xl bg-[#D97C8F] text-white px-4 py-2 text-xs font-semibold cursor-pointer"
            >
              Matikan Alarm
            </button>
          </div>
        )}

        <div className="grid grid-cols-1 md:grid-cols-3 gap-3 items-end">
          <div className="space-y-1.5">
            <label className="text-xs font-medium text-[#5C7365] dark:text-[#A9BEB1]">Jam Bangun</label>
            <input
              type="time"
              value={`${String(alarm.hour).padStart(2, '0')}:${String(alarm.minute).padStart(2, '0')}`}
              onChange={(e) => {
                const [hh, mm] = e.target.value.split(':').map(Number);
                if (!Number.isNaN(hh) && !Number.isNaN(mm)) {
                  onUpdateAlarm((prev) => ({ ...prev, hour: hh, minute: mm, lastFiredKey: undefined }));
                }
              }}
              className="w-full rounded-xl border border-[#DFD5BE] dark:border-[#34463B] bg-[#FFF8EC] dark:bg-[#141C17] px-3.5 py-2 text-sm font-mono-tabular"
            />
          </div>

          <div className="space-y-1.5 md:col-span-2">
            <label className="text-xs font-medium text-[#5C7365] dark:text-[#A9BEB1]">Pesan Pengingat Pagi</label>
            <input
              value={alarm.label}
              onChange={(e) => onUpdateAlarm((prev) => ({ ...prev, label: e.target.value }))}
              placeholder="Contoh: Bangun yuk sayang, waktunya mulai hari..."
              className="w-full rounded-xl border border-[#DFD5BE] dark:border-[#34463B] bg-[#FFF8EC] dark:bg-[#141C17] px-3.5 py-2 text-xs"
            />
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
          <div className="flex flex-wrap gap-1.5">
            {[
              { h: 5, m: 0, label: '05:00' },
              { h: 5, m: 30, label: '05:30' },
              { h: 6, m: 0, label: '06:00' },
              { h: 6, m: 30, label: '06:30' },
            ].map((preset) => (
              <button
                key={preset.label}
                type="button"
                onClick={() =>
                  onUpdateAlarm((prev) => ({
                    ...prev,
                    hour: preset.h,
                    minute: preset.m,
                    enabled: true,
                    lastFiredKey: undefined,
                  }))
                }
                className="rounded-lg bg-[#FAF3E3] dark:bg-[#26332B] border border-[#DFD5BE] dark:border-[#34463B] px-2.5 py-1 text-xs font-mono-tabular cursor-pointer"
              >
                {preset.label}
              </button>
            ))}
          </div>

          <button
            type="button"
            onClick={onTestAlarm}
            className="rounded-xl border border-[#DFD5BE] dark:border-[#34463B] px-3.5 py-2 text-xs font-semibold cursor-pointer hover:bg-[#FAF3E3] dark:hover:bg-[#26332B]"
          >
            🔔 Tes Bunyi Alarm
          </button>
        </div>
      </section>
    </div>
  );
};
