import React, { useState } from 'react';
import { CalendarCheck2, CheckCircle2, Circle } from 'lucide-react';
import { ROUTINE_DEFINITIONS, RoutineCategory } from '../data/initialData';
import { CoupleSpace, PartnerId, RoutineId, RoutineRecord } from '../types/appTypes';

interface RoutinesSectionProps {
  space: CoupleSpace;
  activePartner: PartnerId;
  routines: RoutineRecord[];
  onReportMyRoutine: (routineId: RoutineId, dateIso: string) => void;
  onTogglePartnerRoutine: (partnerId: PartnerId, routineId: RoutineId, dateIso: string) => void;
}

export const RoutinesSection: React.FC<RoutinesSectionProps> = ({
  space,
  activePartner,
  routines,
  onReportMyRoutine,
  onTogglePartnerRoutine,
}) => {
  const [activeCategory, setActiveCategory] = useState<RoutineCategory>('harian');
  const todayIso = new Date().toISOString().slice(0, 10);
  const partnerId: PartnerId = activePartner === 'dira' ? 'raka' : 'dira';
  const myName = activePartner === 'dira' ? space.diraName : space.rakaName;
  const partnerName = partnerId === 'dira' ? space.diraName : space.rakaName;
  const visibleDefinitions = ROUTINE_DEFINITIONS.filter((def) => def.category === activeCategory);

  return (
    <div className="space-y-6">
      <div>
        <h2 className="font-display text-2xl font-semibold flex items-center gap-2">
          <CalendarCheck2 className="h-6 w-6 text-[#2F6F4F] dark:text-[#8FC4A3]" />
          Rutinitas Harian Berdua
        </h2>
        <p className="text-sm text-[#5C7365] dark:text-[#A9BEB1]">
          Laporkan rutinitasmu hari ini dan saling centang checklist pasangan untuk menambah poin tanaman.
        </p>
      </div>

      {/* Category Switcher (dipisah seperti tab Game) */}
      <div className="flex flex-wrap gap-2">
        {(
          [
            { id: 'harian', label: '🌿 Rutinitas Harian (Makan, Air & Aktivitas)' },
            { id: 'ibadah', label: '🕌 Sholat, Ngaji & Olahraga' },
          ] as Array<{ id: RoutineCategory; label: string }>
        ).map((cat) => (
          <button
            key={cat.id}
            type="button"
            onClick={() => setActiveCategory(cat.id)}
            className={`rounded-xl px-4 py-2 text-xs font-semibold cursor-pointer ${
              activeCategory === cat.id
                ? 'bg-[#2F6F4F] text-white dark:bg-[#8FC4A3] dark:text-[#141C17]'
                : 'bg-[#FFFDF7] dark:bg-[#1D2721] border border-[#DFD5BE] dark:border-[#34463B]'
            }`}
          >
            {cat.label}
          </button>
        ))}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* My routines */}
        <section className="rounded-3xl bg-[#FFFDF7] dark:bg-[#1D2721] border border-[#E5DCC8] dark:border-[#2E3D34] p-6 space-y-4 shadow-sm">
          <h3 className="font-display text-lg font-semibold">
            {activeCategory === 'harian' ? 'Rutinitas Harian' : 'Sholat, Ngaji & Olahraga'} · {myName}
          </h3>
          <div className="space-y-3">
            {visibleDefinitions.map((def) => {
              const rec = routines.find((r) => r.id === `${activePartner}-${def.id}-${todayIso}`);
              const reported = Boolean(rec?.reportedAt);
              const checkedByPartner = Boolean(rec?.checkedAt);
              return (
                <div
                  key={def.id}
                  className="flex items-center justify-between gap-3 rounded-2xl bg-[#FAF3E3] dark:bg-[#26332B] p-4"
                >
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-semibold">
                      {def.emoji} {def.label}
                    </p>
                    <p className="text-xs text-[#5C7365] dark:text-[#A9BEB1] mt-0.5">
                      {checkedByPartner
                        ? `Sudah dicentang ${partnerName} 💚`
                        : reported
                        ? 'Sudah dilaporkan hari ini'
                        : def.hint}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => onReportMyRoutine(def.id, todayIso)}
                    disabled={reported}
                    className={`shrink-0 whitespace-nowrap min-h-[38px] rounded-xl px-3.5 py-1.5 text-xs font-semibold cursor-pointer ${
                      reported
                        ? 'bg-[#2F6F4F]/15 text-[#2F6F4F] dark:text-[#8FC4A3]'
                        : 'bg-[#2F6F4F] dark:bg-[#8FC4A3] text-white dark:text-[#141C17]'
                    }`}
                  >
                    {reported ? 'Sudah Lapor ✓' : 'Lapor Sudah'}
                  </button>
                </div>
              );
            })}
          </div>
        </section>

        {/* Partner routines */}
        <section className="rounded-3xl bg-[#FFFDF7] dark:bg-[#1D2721] border border-[#E5DCC8] dark:border-[#2E3D34] p-6 space-y-4 shadow-sm">
          <h3 className="font-display text-lg font-semibold">Pantau &amp; Centang {partnerName}</h3>
          <div className="space-y-3">
            {visibleDefinitions.map((def) => {
              const rec = routines.find((r) => r.id === `${partnerId}-${def.id}-${todayIso}`);
              const reported = Boolean(rec?.reportedAt);
              const checked = Boolean(rec?.checkedAt);
              return (
                <div
                  key={def.id}
                  className="flex items-center justify-between gap-3 rounded-2xl bg-[#FAF3E3] dark:bg-[#26332B] p-4"
                >
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-semibold">
                      {def.emoji} {def.label}
                    </p>
                    <p className="text-xs text-[#5C7365] dark:text-[#A9BEB1] mt-0.5">
                      {reported ? `${partnerName} sudah melapor selesai` : 'Menunggu laporan pasangan'}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => onTogglePartnerRoutine(partnerId, def.id, todayIso)}
                    className={`shrink-0 whitespace-nowrap min-h-[38px] inline-flex items-center gap-1.5 rounded-xl px-3.5 py-1.5 text-xs font-semibold cursor-pointer ${
                      checked
                        ? 'bg-[#D97C8F] text-white'
                        : 'border border-[#DFD5BE] dark:border-[#34463B] bg-[#FFFDF7] dark:bg-[#1D2721]'
                    }`}
                  >
                    {checked ? (
                      <>
                        <CheckCircle2 className="h-4 w-4" />
                        Dicentang
                      </>
                    ) : (
                      <>
                        <Circle className="h-4 w-4" />
                        Centang (+2)
                      </>
                    )}
                  </button>
                </div>
              );
            })}
          </div>
        </section>
      </div>
    </div>
  );
};
