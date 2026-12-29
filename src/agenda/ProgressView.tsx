import React, { useEffect, useMemo, useState } from 'react';
import { Check, Pencil, Plus, RefreshCw, Sparkles, Target, Trash2, TrendingDown, TrendingUp } from 'lucide-react';
import { AgendaData, ExamGrade, ExamItem, WeeklyReflection } from './types';
import {
  formatShortDate,
  getWeekStartIso,
  addDaysIso,
  isSubjectUrgentForTarget,
  todayIso,
} from './utils';
import { ConfirmModal, FieldLabel, ModalSheet, SectionTitle, subjectClayStyle } from './components';
import { MimiSvg } from './MimiMascot';
import { classifyTargetTier, getTargetFeedback, TargetTier } from './targetFeedback';

interface ProgressViewProps {
  data: AgendaData;
  onSaveReflection: (weekStartIso: string, learnedText: string, improveText: string) => void;
  onDeleteReflection: (id: number) => void;
  onSaveGrade: (payload: Omit<ExamGrade, 'id'>, existingId: number | null) => void;
  onDeleteGrade: (id: number) => void;
  onSaveTarget: (subjectId: number, targetScore: number) => void;
  onDeleteTarget: (subjectId: number) => void;
}

const GradeLineChart: React.FC<{
  grades: ExamGrade[];
  targetScore: number | null;
}> = ({ grades, targetScore }) => {
  const width = 320;
  const height = 136;
  const padL = 32;
  const padR = 16;
  const padT = 14;
  const padB = 26;
  const plotW = width - padL - padR;
  const plotH = height - padT - padB;

  const scores = grades.map((g) => g.score);
  const allVals = targetScore !== null ? [...scores, targetScore] : scores;
  const minVal = Math.max(0, Math.min(...allVals, 60) - 5);
  const maxVal = Math.min(100, Math.max(...allVals, 95) + 5);
  const range = Math.max(10, maxVal - minVal);

  const toX = (idx: number) =>
    grades.length <= 1 ? padL + plotW / 2 : padL + (idx / (grades.length - 1)) * plotW;
  const toY = (val: number) => padT + ((maxVal - val) / range) * plotH;

  const points = grades.map((g, idx) => ({
    x: toX(idx),
    y: toY(g.score),
    score: g.score,
    date: g.dateIso,
  }));
  const polyPoints = points.map((p) => `${p.x},${p.y}`).join(' ');
  const yTicks = [Math.round(maxVal), Math.round((maxVal + minVal) / 2), Math.round(minVal)];

  return (
    <div className="clay-inset p-3 rounded-[22px]">
      <svg
        viewBox={`0 0 ${width} ${height}`}
        className="w-full h-auto block"
        role="img"
        aria-label="Grafik riwayat nilai"
      >
        {yTicks.map((tick) => {
          const y = toY(tick);
          return (
            <g key={tick}>
              <line
                x1={padL}
                y1={y}
                x2={width - padR}
                y2={y}
                stroke="currentColor"
                strokeOpacity="0.12"
                strokeWidth="1"
              />
              <text
                x={padL - 6}
                y={y + 3.5}
                textAnchor="end"
                fontSize="9.5"
                fontWeight="700"
                fill="currentColor"
                fillOpacity="0.55"
              >
                {tick}
              </text>
            </g>
          );
        })}

        {targetScore !== null && (
          <g>
            <line
              x1={padL}
              y1={toY(targetScore)}
              x2={width - padR}
              y2={toY(targetScore)}
              className="stroke-[#C86040] dark:stroke-[#F4B9A8]"
              strokeWidth="1.5"
              strokeDasharray="4 4"
            />
            <text
              x={width - padR}
              y={Math.max(10, toY(targetScore) - 4)}
              textAnchor="end"
              fontSize="9"
              fontWeight="800"
              className="fill-[#C86040] dark:fill-[#F4B9A8]"
            >
              Target {targetScore}
            </text>
          </g>
        )}

        {points.length >= 2 && (
          <polyline
            fill="none"
            className="stroke-[#315F4A] dark:stroke-[#B9DFC2]"
            strokeWidth="2.8"
            strokeLinecap="round"
            strokeLinejoin="round"
            points={polyPoints}
          />
        )}

        {points.map((p, idx) => {
          const belowTarget = targetScore !== null && p.score < targetScore;
          const labelStep = points.length <= 5 ? 1 : Math.ceil(points.length / 4);
          const showDateLabel =
            idx === 0 || idx === points.length - 1 || idx % labelStep === 0;
          return (
            <g key={`${p.date}-${idx}`}>
              <circle
                cx={p.x}
                cy={p.y}
                r="4.8"
                fill={belowTarget ? '#F4B9A8' : '#B9DFC2'}
                className="stroke-[#315F4A] dark:stroke-[#151C2B]"
                strokeWidth="2"
              />
              {showDateLabel && (
                <text
                  x={p.x}
                  y={height - 7}
                  textAnchor="middle"
                  fontSize="8.5"
                  fontWeight="700"
                  fill="currentColor"
                  fillOpacity="0.6"
                >
                  {formatShortDate(p.date)}
                </text>
              )}
            </g>
          );
        })}
      </svg>
    </div>
  );
};

export const ProgressView: React.FC<ProgressViewProps> = ({
  data,
  onSaveReflection,
  onDeleteReflection,
  onSaveGrade,
  onDeleteGrade,
  onSaveTarget,
  onDeleteTarget,
}) => {
  const [todayStr, setTodayStr] = useState<string>(() => todayIso());

  useEffect(() => {
    const syncDate = () => {
      const next = todayIso();
      setTodayStr((prev) => (prev !== next ? next : prev));
    };
    const timer = window.setInterval(syncDate, 30_000);
    const onVisibility = () => {
      if (document.visibilityState === 'visible') syncDate();
    };
    window.addEventListener('focus', syncDate);
    document.addEventListener('visibilitychange', onVisibility);
    return () => {
      window.clearInterval(timer);
      window.removeEventListener('focus', syncDate);
      document.removeEventListener('visibilitychange', onVisibility);
    };
  }, []);

  const currentWeekStart = getWeekStartIso(todayStr);
  const currentWeekEnd = addDaysIso(currentWeekStart, 6);

  const currentReflection: WeeklyReflection | undefined = data.reflections.find(
    (r) => r.weekStartIso === currentWeekStart
  );
  const pastReflections = [...data.reflections]
    .filter((r) => r.weekStartIso !== currentWeekStart)
    .sort((a, b) => b.weekStartIso.localeCompare(a.weekStartIso));

  const [learnedText, setLearnedText] = useState(currentReflection?.learnedText ?? '');
  const [improveText, setImproveText] = useState(currentReflection?.improveText ?? '');
  const [reflectionSavedMsg, setReflectionSavedMsg] = useState<string | null>(null);
  const [showPastReflections, setShowPastReflections] = useState(false);

  useEffect(() => {
    setLearnedText(currentReflection?.learnedText ?? '');
    setImproveText(currentReflection?.improveText ?? '');
  }, [currentWeekStart, currentReflection?.id, currentReflection?.updatedAt]);

  const subjectsById = useMemo(
    () => new Map(data.subjects.map((s) => [s.id, s])),
    [data.subjects]
  );

  const defaultSubjectId = useMemo(() => {
    const firstWithGrade = data.grades[0]?.subjectId;
    return firstWithGrade ?? data.subjects[0]?.id ?? 0;
  }, [data.grades, data.subjects]);

  const [selectedSubjectId, setSelectedSubjectId] = useState<number>(defaultSubjectId);
  const activeSubjectId = subjectsById.has(selectedSubjectId)
    ? selectedSubjectId
    : defaultSubjectId;

  const subjectGrades = useMemo(
    () =>
      data.grades
        .filter((g) => g.subjectId === activeSubjectId)
        .sort((a, b) => a.dateIso.localeCompare(b.dateIso) || a.id - b.id),
    [data.grades, activeSubjectId]
  );

  const activeTarget = useMemo(
    () => data.gradeTargets.find((t) => t.subjectId === activeSubjectId) ?? null,
    [data.gradeTargets, activeSubjectId]
  );

  const gradeStats = useMemo(() => {
    if (subjectGrades.length === 0) return null;
    const avg =
      Math.round(
        (subjectGrades.reduce((sum, g) => sum + g.score, 0) / subjectGrades.length) * 10
      ) / 10;
    const delta =
      subjectGrades.length >= 2
        ? Math.round(
            (subjectGrades[subjectGrades.length - 1].score -
              subjectGrades[subjectGrades.length - 2].score) *
              10
          ) / 10
        : null;
    return { avg, delta };
  }, [subjectGrades]);

  const ungradedCompletedExams = useMemo(() => {
    const gradedExamIds = new Set(
      data.grades.map((g) => g.examId).filter((id): id is number => id !== null)
    );
    return data.exams.filter((e) => e.isCompleted && !gradedExamIds.has(e.id));
  }, [data.exams, data.grades]);

  const [gradeModalOpen, setGradeModalOpen] = useState(false);
  const [editingGrade, setEditingGrade] = useState<ExamGrade | null>(null);
  const [prefillExam, setPrefillExam] = useState<ExamItem | null>(null);
  const [pendingDeleteGrade, setPendingDeleteGrade] = useState<ExamGrade | null>(null);

  const [targetModalOpen, setTargetModalOpen] = useState(false);
  const [editingTargetSubjectId, setEditingTargetSubjectId] = useState<number | null>(null);

  const [pendingDeleteReflection, setPendingDeleteReflection] = useState<WeeklyReflection | null>(
    null
  );

  const [feedbackState, setFeedbackState] = useState<{
    subjectId: number;
    score: number;
    targetScore: number;
    label: string;
    seed: number;
  } | null>(null);
  const [feedbackSeedCounter, setFeedbackSeedCounter] = useState(0);

  const openTargetFeedback = (
    subjectId: number,
    score: number,
    targetScore: number,
    label: string
  ) => {
    const nextSeed = feedbackSeedCounter + subjectId;
    setFeedbackSeedCounter((c) => c + 1);
    setFeedbackState({
      subjectId,
      score,
      targetScore,
      label,
      seed: nextSeed,
    });
  };

  const handleSaveReflection = () => {
    if (!learnedText.trim() && !improveText.trim()) {
      setReflectionSavedMsg('Isi minimal salah satu kolom refleksi minggu ini.');
      return;
    }
    onSaveReflection(currentWeekStart, learnedText.trim(), improveText.trim());
    setReflectionSavedMsg('Refleksi minggu ini tersimpan.');
  };

  return (
    <div className="min-h-full px-5 pt-6 pb-32 space-y-5">
      <header className="clay-card-green p-5">
        <p className="text-[12px] font-bold text-white/80">Refleksi, Nilai &amp; Target</p>
        <h1 className="mt-1 font-tab-title text-[28px] leading-tight font-semibold text-white">
          Progres Belajar
        </h1>
      </header>

      {/* 1. Catatan Refleksi Mingguan */}
      <section className="clay-card p-5 space-y-3">
        <div className="flex items-center justify-between gap-2">
          <SectionTitle>Refleksi Mingguan</SectionTitle>
          <span className="text-[11px] font-bold text-[var(--clay-muted)]">
            {formatShortDate(currentWeekStart)} – {formatShortDate(currentWeekEnd)}
          </span>
        </div>

        <div>
          <FieldLabel>Minggu ini belajar apa?</FieldLabel>
          <textarea
            rows={2}
            value={learnedText}
            onChange={(e) => {
              setLearnedText(e.target.value);
              setReflectionSavedMsg(null);
            }}
            placeholder="Contoh: Selesai latihan trigonometri dan ringkas Bab 4 Fisika."
            className="w-full px-3.5 py-2.5 clay-inset text-[13.5px] text-[var(--clay-text)] focus:outline-none focus:ring-2 focus:ring-[#315F4A]/35"
          />
        </div>

        <div>
          <FieldLabel>Yang perlu diperbaiki apa?</FieldLabel>
          <textarea
            rows={2}
            value={improveText}
            onChange={(e) => {
              setImproveText(e.target.value);
              setReflectionSavedMsg(null);
            }}
            placeholder="Contoh: Kurangi menunda PR dan perbanyak latihan soal cerita."
            className="w-full px-3.5 py-2.5 clay-inset text-[13.5px] text-[var(--clay-text)] focus:outline-none focus:ring-2 focus:ring-[#315F4A]/35"
          />
        </div>

        <div className="flex items-center justify-between gap-3 pt-1">
          <span className="text-[12px] font-semibold text-[var(--clay-muted)]">
            {reflectionSavedMsg ?? (currentReflection ? 'Sudah tersimpan minggu ini' : '1 kolom per minggu')}
          </span>
          <button
            type="button"
            onClick={handleSaveReflection}
            className="min-h-[44px] px-4 rounded-[18px] clay-card-green text-[12.5px] font-bold text-white flex items-center gap-1.5 cursor-pointer shrink-0"
          >
            <Check className="w-4 h-4" />
            Simpan
          </button>
        </div>

        {pastReflections.length > 0 && (
          <div className="pt-2 border-t border-[var(--clay-divider)]">
            <button
              type="button"
              onClick={() => setShowPastReflections((v) => !v)}
              className="text-[12px] font-extrabold text-[var(--clay-text)] cursor-pointer"
            >
              {showPastReflections
                ? 'Sembunyikan minggu sebelumnya'
                : `Lihat ${pastReflections.length} refleksi sebelumnya`}
            </button>
            {showPastReflections && (
              <div className="mt-3 space-y-2.5">
                {pastReflections.map((ref) => (
                  <div key={ref.id} className="clay-inset p-3.5 rounded-[18px] space-y-1.5">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-[11px] font-extrabold text-[var(--clay-muted)]">
                        Minggu {formatShortDate(ref.weekStartIso)} –{' '}
                        {formatShortDate(addDaysIso(ref.weekStartIso, 6))}
                      </span>
                      <button
                        type="button"
                        aria-label="Hapus refleksi"
                        onClick={() => setPendingDeleteReflection(ref)}
                        className="p-1 text-[var(--clay-muted)] hover:text-[#C86040] cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                    {ref.learnedText && (
                      <p className="text-[12.5px] text-[var(--clay-text)]">
                        <span className="font-bold">Belajar:</span> {ref.learnedText}
                      </p>
                    )}
                    {ref.improveText && (
                      <p className="text-[12.5px] text-[var(--clay-text)]">
                        <span className="font-bold">Perlu diperbaiki:</span> {ref.improveText}
                      </p>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>
        )}
      </section>

      {/* 2. Catatan Nilai & Grafik */}
      <section className="clay-card p-5 space-y-3.5">
        <div className="flex items-center justify-between gap-2">
          <SectionTitle>Catatan Nilai</SectionTitle>
          <button
            type="button"
            onClick={() => {
              setEditingGrade(null);
              setPrefillExam(null);
              setGradeModalOpen(true);
            }}
            className="min-h-[38px] px-3 rounded-[16px] clay-card-matcha text-[12px] font-extrabold text-[#21352A] flex items-center gap-1 cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" />
            Nilai
          </button>
        </div>

        {ungradedCompletedExams.length > 0 && (
          <div className="clay-card-yellow p-3.5 space-y-2">
            <p className="text-[12px] font-extrabold text-[#21352A]">
              Ulangan selesai belum ada nilainya:
            </p>
            <div className="space-y-1.5">
              {ungradedCompletedExams.slice(0, 3).map((exam) => {
                const sub = subjectsById.get(exam.subjectId);
                return (
                  <div key={exam.id} className="flex items-center justify-between gap-2">
                    <span className="text-[12.5px] font-bold text-[#21352A] truncate">
                      {sub ? `${sub.shortCode} · ` : ''}
                      {exam.title}
                    </span>
                    <button
                      type="button"
                      onClick={() => {
                        setEditingGrade(null);
                        setPrefillExam(exam);
                        setGradeModalOpen(true);
                      }}
                      className="min-h-[32px] px-3 rounded-full bg-white/80 text-[11.5px] font-extrabold text-[#21352A] shrink-0 cursor-pointer"
                    >
                      Isi Nilai
                    </button>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {data.subjects.length > 0 && (
          <div className="flex gap-2 overflow-x-auto agenda-scrollbar py-1 px-0.5">
            {data.subjects.map((sub) => {
              const selected = sub.id === activeSubjectId;
              return (
                <button
                  key={sub.id}
                  type="button"
                  onClick={() => setSelectedSubjectId(sub.id)}
                  className={`min-h-[36px] px-3 rounded-full text-[12px] font-bold whitespace-nowrap cursor-pointer ${
                    selected
                      ? 'clay-card-green text-white'
                      : 'clay-card-sm text-[var(--clay-muted)]'
                  }`}
                >
                  {sub.shortCode}
                </button>
              );
            })}
          </div>
        )}

        {subjectGrades.length > 0 ? (
          <>
            <div className="flex items-center justify-between gap-2">
              <div>
                <p className="text-[11.5px] font-bold text-[var(--clay-muted)]">
                  Rata-rata {subjectsById.get(activeSubjectId)?.name ?? ''}
                </p>
                <p className="font-display text-[26px] leading-tight font-bold text-[var(--clay-text)] tabular-nums">
                  {gradeStats?.avg}
                </p>
              </div>
              {gradeStats?.delta !== null && gradeStats?.delta !== undefined && (
                <span
                  className={`inline-flex items-center gap-1 px-3 py-1 rounded-full text-[12px] font-extrabold text-[#21352A] ${
                    gradeStats.delta >= 0 ? 'clay-card-matcha' : 'clay-card-peach'
                  }`}
                >
                  {gradeStats.delta >= 0 ? (
                    <TrendingUp className="w-3.5 h-3.5" />
                  ) : (
                    <TrendingDown className="w-3.5 h-3.5" />
                  )}
                  {gradeStats.delta > 0 ? `+${gradeStats.delta}` : gradeStats.delta}
                </span>
              )}
            </div>

            <GradeLineChart
              grades={subjectGrades}
              targetScore={activeTarget?.targetScore ?? null}
            />

            <div className="space-y-2">
              {[...subjectGrades].reverse().map((g) => (
                <div
                  key={g.id}
                  className="clay-card-sm p-3 flex items-center justify-between gap-2"
                >
                  <div className="min-w-0">
                    <p className="text-[13.5px] font-bold text-[var(--clay-text)] truncate">
                      {g.title}
                    </p>
                    <p className="text-[11.5px] font-semibold text-[var(--clay-muted)]">
                      {formatShortDate(g.dateIso)}
                    </p>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    <span
                      className={`min-w-[44px] text-center px-2.5 py-1 rounded-[12px] text-[13.5px] font-extrabold tabular-nums text-[#21352A] ${
                        activeTarget && g.score < activeTarget.targetScore
                          ? 'bg-[#F4B9A8]'
                          : 'bg-[#B9DFC2]'
                      }`}
                    >
                      {g.score}
                    </span>
                    <button
                      type="button"
                      aria-label="Ubah nilai"
                      onClick={() => {
                        setEditingGrade(g);
                        setPrefillExam(null);
                        setGradeModalOpen(true);
                      }}
                      className="w-9 h-9 rounded-[10px] flex items-center justify-center text-[var(--clay-muted)] cursor-pointer"
                    >
                      <Pencil className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      aria-label="Hapus nilai"
                      onClick={() => setPendingDeleteGrade(g)}
                      className="w-9 h-9 rounded-[10px] flex items-center justify-center text-[var(--clay-muted)] hover:text-[#C86040] cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </>
        ) : (
          <div className="clay-inset p-4 rounded-[20px] text-center">
            <p className="text-[13px] font-bold text-[var(--clay-muted)]">
              Belum ada nilai untuk {subjectsById.get(activeSubjectId)?.name ?? 'mapel ini'}.
            </p>
            <p className="mt-0.5 text-[12px] font-medium text-[var(--clay-muted)]">
              Catat hasil ulangan untuk melihat grafik naik/turun.
            </p>
          </div>
        )}
      </section>

      {/* 3. Target Nilai */}
      <section className="clay-card p-5 space-y-3">
        <div className="flex items-center justify-between gap-2">
          <SectionTitle>Target Nilai</SectionTitle>
          <button
            type="button"
            onClick={() => {
              setEditingTargetSubjectId(activeSubjectId || data.subjects[0]?.id || null);
              setTargetModalOpen(true);
            }}
            className="min-h-[38px] px-3 rounded-[16px] clay-card-peach text-[12px] font-extrabold text-[#21352A] flex items-center gap-1 cursor-pointer"
          >
            <Target className="w-3.5 h-3.5" />
            Atur Target
          </button>
        </div>

        {data.gradeTargets.length === 0 ? (
          <div className="clay-inset p-4 rounded-[20px] text-center">
            <p className="text-[13px] font-bold text-[var(--clay-muted)]">
              Belum ada target nilai yang diatur.
            </p>
            <p className="mt-0.5 text-[12px] font-medium text-[var(--clay-muted)]">
              Contoh: Matematika minimal 85.
            </p>
          </div>
        ) : (
          <div className="space-y-2.5">
            {data.gradeTargets.map((target) => {
              const sub = subjectsById.get(target.subjectId);
              if (!sub) return null;
              const status = isSubjectUrgentForTarget(
                target.subjectId,
                data.grades,
                data.gradeTargets
              );
              const upcomingExamCount = data.exams.filter(
                (e) => e.subjectId === target.subjectId && !e.isCompleted
              ).length;

              const avg = status?.average ?? null;
              const tier: TargetTier | null =
                avg !== null ? classifyTargetTier(avg, target.targetScore) : null;
              const diffPoints =
                avg !== null ? Math.round((avg - target.targetScore) * 10) / 10 : null;
              const inlineFeedback =
                avg !== null
                  ? getTargetFeedback({
                      subject: sub,
                      score: avg,
                      targetScore: target.targetScore,
                      variationSeed: target.subjectId + Math.round(avg),
                    })
                  : null;

              return (
                <div key={target.subjectId} className="clay-card-sm p-3.5 space-y-2">
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2 min-w-0">
                      <span
                        className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-[11px] font-bold tracking-[0.02em] leading-4 shrink-0 ${subjectClayStyle(sub.id).className}`}
                      >
                        {sub.shortCode}
                      </span>
                      <div className="min-w-0">
                        <p className="text-[13.5px] font-bold text-[var(--clay-text)] truncate">
                          {sub.name}
                        </p>
                        <p className="text-[11.5px] font-semibold text-[var(--clay-muted)]">
                          Minimal {target.targetScore}
                          {avg !== null ? ` · Rata-rata ${avg}` : ' · Belum ada nilai'}
                        </p>
                      </div>
                    </div>
                    <div className="flex items-center gap-1 shrink-0">
                      <button
                        type="button"
                        aria-label="Ubah target"
                        onClick={() => {
                          setEditingTargetSubjectId(target.subjectId);
                          setTargetModalOpen(true);
                        }}
                        className="w-9 h-9 rounded-[10px] flex items-center justify-center text-[var(--clay-muted)] cursor-pointer"
                      >
                        <Pencil className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        aria-label="Hapus target"
                        onClick={() => onDeleteTarget(target.subjectId)}
                        className="w-9 h-9 rounded-[10px] flex items-center justify-center text-[var(--clay-muted)] hover:text-[#C86040] cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                  {tier === 'EXCEEDED' && avg !== null && inlineFeedback ? (
                    <button
                      type="button"
                      onClick={() =>
                        openTargetFeedback(target.subjectId, avg, target.targetScore, `Rata-rata ${sub.name}`)
                      }
                      className="w-full text-left px-3 py-2.5 rounded-[14px] bg-[#F7E59D] border border-[#D4A017]/35 text-[#21352A] space-y-1 cursor-pointer"
                    >
                      <p className="flex items-center gap-1.5 text-[11.5px] font-extrabold">
                        <Sparkles className="w-3.5 h-3.5 text-[#A8780A] shrink-0" />
                        <span>Melampaui target! (+{diffPoints} poin)</span>
                      </p>
                      <p className="text-[11.5px] font-semibold leading-snug text-[#21352A]/90">
                        {inlineFeedback.message}
                      </p>
                    </button>
                  ) : tier === 'MET' && avg !== null && inlineFeedback ? (
                    <button
                      type="button"
                      onClick={() =>
                        openTargetFeedback(target.subjectId, avg, target.targetScore, `Rata-rata ${sub.name}`)
                      }
                      className="w-full text-left px-3 py-2.5 rounded-[14px] bg-[#B9DFC2] text-[#21352A] space-y-1 cursor-pointer"
                    >
                      <p className="flex items-center gap-1.5 text-[11.5px] font-extrabold">
                        <Sparkles className="w-3.5 h-3.5 text-[#2E593F] shrink-0" />
                        <span>Target tercapai!</span>
                      </p>
                      <p className="text-[11.5px] font-semibold leading-snug text-[#21352A]/90">
                        {inlineFeedback.message}
                      </p>
                    </button>
                  ) : avg !== null && inlineFeedback ? (
                    <button
                      type="button"
                      onClick={() =>
                        openTargetFeedback(target.subjectId, avg, target.targetScore, `Rata-rata ${sub.name}`)
                      }
                      className="w-full text-left px-3 py-2.5 rounded-[14px] bg-[#F4B9A8] text-[#21352A] space-y-1 cursor-pointer"
                    >
                      <p className="text-[11.5px] font-extrabold">
                        {upcomingExamCount > 0
                          ? `Penting! ${upcomingExamCount} ulangan berikutnya bantu capai target ${target.targetScore}`
                          : `Kurang ${Math.abs(diffPoints ?? 0)} poin dari target ${target.targetScore}`}
                      </p>
                      <p className="text-[11.5px] font-semibold leading-snug text-[#21352A]/90">
                        {inlineFeedback.message}
                      </p>
                    </button>
                  ) : (
                    <span className="inline-block px-2.5 py-1 rounded-[10px] bg-[#F4B9A8] text-[#21352A] text-[11px] font-extrabold">
                      {upcomingExamCount > 0
                        ? `Penting! ${upcomingExamCount} ulangan berikutnya bantu capai target ${target.targetScore}`
                        : `Belum ada nilai · target ${target.targetScore}`}
                    </span>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </section>

      {gradeModalOpen && (
        <GradeFormModal
          subjects={data.subjects}
          initialSubjectId={
            editingGrade?.subjectId ?? prefillExam?.subjectId ?? activeSubjectId
          }
          existing={editingGrade}
          prefillExam={prefillExam}
          onSave={(payload, existingId) => {
            onSaveGrade(payload, existingId);
            setSelectedSubjectId(payload.subjectId);
            setGradeModalOpen(false);
            const matchedTarget = data.gradeTargets.find((t) => t.subjectId === payload.subjectId);
            if (matchedTarget) {
              openTargetFeedback(
                payload.subjectId,
                payload.score,
                matchedTarget.targetScore,
                payload.title
              );
            }
          }}
          onClose={() => setGradeModalOpen(false)}
        />
      )}

      {targetModalOpen && (
        <TargetFormModal
          subjects={data.subjects}
          existingTargets={data.gradeTargets}
          initialSubjectId={editingTargetSubjectId ?? data.subjects[0]?.id ?? 0}
          onSave={(subjectId, score) => {
            onSaveTarget(subjectId, score);
            setTargetModalOpen(false);
            const gradesForSubject = data.grades.filter((g) => g.subjectId === subjectId);
            if (gradesForSubject.length > 0) {
              const avg =
                Math.round(
                  (gradesForSubject.reduce((sum, g) => sum + g.score, 0) / gradesForSubject.length) *
                    10
                ) / 10;
              const subName = subjectsById.get(subjectId)?.name ?? 'mapel ini';
              openTargetFeedback(subjectId, avg, score, `Rata-rata ${subName}`);
            }
          }}
          onClose={() => setTargetModalOpen(false)}
        />
      )}

      {feedbackState && (
        <TargetFeedbackModal
          subject={subjectsById.get(feedbackState.subjectId) ?? null}
          score={feedbackState.score}
          targetScore={feedbackState.targetScore}
          label={feedbackState.label}
          seed={feedbackState.seed}
          onShuffle={() =>
            setFeedbackState((prev) => (prev ? { ...prev, seed: prev.seed + 1 } : null))
          }
          onClose={() => setFeedbackState(null)}
        />
      )}

      {pendingDeleteGrade && (
        <ConfirmModal
          title="Hapus catatan nilai?"
          message={`Nilai "${pendingDeleteGrade.title}" (${pendingDeleteGrade.score}) akan dihapus.`}
          confirmLabel="Hapus"
          onConfirm={() => {
            onDeleteGrade(pendingDeleteGrade.id);
            setPendingDeleteGrade(null);
          }}
          onCancel={() => setPendingDeleteGrade(null)}
        />
      )}

      {pendingDeleteReflection && (
        <ConfirmModal
          title="Hapus refleksi?"
          message={`Catatan refleksi minggu ${formatShortDate(pendingDeleteReflection.weekStartIso)} akan dihapus.`}
          confirmLabel="Hapus"
          onConfirm={() => {
            onDeleteReflection(pendingDeleteReflection.id);
            setPendingDeleteReflection(null);
          }}
          onCancel={() => setPendingDeleteReflection(null)}
        />
      )}
    </div>
  );
};

const GradeFormModal: React.FC<{
  subjects: AgendaData['subjects'];
  initialSubjectId: number;
  existing: ExamGrade | null;
  prefillExam: ExamItem | null;
  onSave: (payload: Omit<ExamGrade, 'id'>, existingId: number | null) => void;
  onClose: () => void;
}> = ({ subjects, initialSubjectId, existing, prefillExam, onSave, onClose }) => {
  const [subjectId, setSubjectId] = useState(initialSubjectId || subjects[0]?.id || 0);
  const [title, setTitle] = useState(existing?.title ?? prefillExam?.title ?? '');
  const [scoreStr, setScoreStr] = useState(existing ? String(existing.score) : '');
  const [dateIso, setDateIso] = useState(
    existing?.dateIso ?? prefillExam?.examDate ?? todayIso()
  );
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const numeric = Number(scoreStr.replace(',', '.'));
    if (!subjectId) {
      setError('Pilih mata pelajaran terlebih dahulu.');
      return;
    }
    if (!title.trim()) {
      setError('Judul ulangan wajib diisi.');
      return;
    }
    if (Number.isNaN(numeric) || numeric < 0 || numeric > 100) {
      setError('Masukkan nilai antara 0 sampai 100.');
      return;
    }
    onSave(
      {
        subjectId,
        examId: existing?.examId ?? prefillExam?.id ?? null,
        title: title.trim(),
        score: Math.round(numeric * 10) / 10,
        dateIso,
      },
      existing?.id ?? null
    );
  };

  return (
    <ModalSheet title={existing ? 'Ubah Nilai' : 'Catat Nilai Ulangan'} onClose={onClose}>
      <form onSubmit={handleSubmit} className="space-y-3.5">
        <div>
          <FieldLabel>Mata Pelajaran</FieldLabel>
          <select
            value={subjectId}
            onChange={(e) => {
              setSubjectId(Number(e.target.value));
              setError(null);
            }}
            className="w-full min-h-[48px] px-4 clay-inset text-[14px] font-semibold text-[var(--clay-text)] focus:outline-none"
          >
            {subjects.length === 0 && (
              <option value="0" className="bg-[var(--clay-card)] text-[var(--clay-text)]">
                Belum ada mata pelajaran (tambahkan lewat Jadwal/PR)
              </option>
            )}
            {subjects.map((s) => (
              <option key={s.id} value={s.id} className="bg-[var(--clay-card)] text-[var(--clay-text)]">
                {s.name} ({s.shortCode})
              </option>
            ))}
          </select>
        </div>
        <div>
          <FieldLabel>Nama Ulangan</FieldLabel>
          <input
            value={title}
            onChange={(e) => {
              setTitle(e.target.value);
              setError(null);
            }}
            placeholder="Contoh: UH Trigonometri"
            className="w-full min-h-[48px] px-4 clay-inset text-[14px] text-[var(--clay-text)] focus:outline-none"
          />
        </div>
        <div className="grid grid-cols-2 gap-3">
          <div>
            <FieldLabel>Nilai (0–100)</FieldLabel>
            <input
              type="number"
              min="0"
              max="100"
              step="0.1"
              value={scoreStr}
              onChange={(e) => {
                setScoreStr(e.target.value);
                setError(null);
              }}
              placeholder="85"
              className="w-full min-h-[48px] px-4 clay-inset text-[14px] font-bold text-[var(--clay-text)] focus:outline-none"
            />
          </div>
          <div>
            <FieldLabel>Tanggal</FieldLabel>
            <input
              type="date"
              value={dateIso}
              onChange={(e) => setDateIso(e.target.value)}
              className="w-full min-h-[48px] px-3 clay-inset text-[13.5px] font-semibold text-[var(--clay-text)] dark:[color-scheme:dark] focus:outline-none"
            />
          </div>
        </div>
        {error && <p className="text-[12.5px] font-bold text-[#C86040] dark:text-[#FFC2A8]">{error}</p>}
        <div className="flex justify-end gap-2 pt-1">
          <button
            type="button"
            onClick={onClose}
            className="min-h-[44px] px-4 rounded-[18px] clay-card-sm text-[13px] font-bold text-[var(--clay-text)] cursor-pointer"
          >
            Batal
          </button>
          <button
            type="submit"
            className="min-h-[44px] px-5 rounded-[18px] clay-card-green text-[13px] font-bold text-white cursor-pointer"
          >
            Simpan
          </button>
        </div>
      </form>
    </ModalSheet>
  );
};

const TargetFormModal: React.FC<{
  subjects: AgendaData['subjects'];
  existingTargets: AgendaData['gradeTargets'];
  initialSubjectId: number;
  onSave: (subjectId: number, targetScore: number) => void;
  onClose: () => void;
}> = ({ subjects, existingTargets, initialSubjectId, onSave, onClose }) => {
  const [subjectId, setSubjectId] = useState(initialSubjectId || subjects[0]?.id || 0);
  const existing = existingTargets.find((t) => t.subjectId === subjectId);
  const [targetStr, setTargetStr] = useState(existing ? String(existing.targetScore) : '85');
  const [error, setError] = useState<string | null>(null);

  const handleSubjectChange = (nextId: number) => {
    setSubjectId(nextId);
    const match = existingTargets.find((t) => t.subjectId === nextId);
    setTargetStr(match ? String(match.targetScore) : '85');
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const numeric = Number(targetStr.replace(',', '.'));
    if (!subjectId) {
      setError('Pilih mata pelajaran terlebih dahulu.');
      return;
    }
    if (Number.isNaN(numeric) || numeric < 0 || numeric > 100) {
      setError('Masukkan target nilai antara 0 sampai 100.');
      return;
    }
    onSave(subjectId, Math.round(numeric * 10) / 10);
  };

  return (
    <ModalSheet title="Atur Target Nilai" onClose={onClose}>
      <form onSubmit={handleSubmit} className="space-y-3.5">
        <div>
          <FieldLabel>Mata Pelajaran</FieldLabel>
          <select
            value={subjectId}
            onChange={(e) => {
              handleSubjectChange(Number(e.target.value));
              setError(null);
            }}
            className="w-full min-h-[48px] px-4 clay-inset text-[14px] font-semibold text-[var(--clay-text)] focus:outline-none"
          >
            {subjects.length === 0 && (
              <option value="0" className="bg-[var(--clay-card)] text-[var(--clay-text)]">
                Belum ada mata pelajaran (tambahkan lewat Jadwal/PR)
              </option>
            )}
            {subjects.map((s) => (
              <option key={s.id} value={s.id} className="bg-[var(--clay-card)] text-[var(--clay-text)]">
                {s.name} ({s.shortCode})
              </option>
            ))}
          </select>
        </div>
        <div>
          <FieldLabel>Target Nilai Minimal (0–100)</FieldLabel>
          <input
            type="number"
            min="0"
            max="100"
            step="0.5"
            value={targetStr}
            onChange={(e) => {
              setTargetStr(e.target.value);
              setError(null);
            }}
            placeholder="85"
            className="w-full min-h-[48px] px-4 clay-inset text-[14px] font-bold text-[var(--clay-text)] focus:outline-none"
          />
        </div>
        {error && <p className="text-[12.5px] font-bold text-[#C86040] dark:text-[#FFC2A8]">{error}</p>}
        <div className="flex justify-end gap-2 pt-1">
          <button
            type="button"
            onClick={onClose}
            className="min-h-[44px] px-4 rounded-[18px] clay-card-sm text-[13px] font-bold text-[var(--clay-text)] cursor-pointer"
          >
            Batal
          </button>
          <button
            type="submit"
            className="min-h-[44px] px-5 rounded-[18px] clay-card-peach text-[13px] font-extrabold text-[#21352A] cursor-pointer"
          >
            Simpan
          </button>
        </div>
      </form>
    </ModalSheet>
  );
};

const CelebrationConfettiSvg: React.FC<{ tier: TargetTier }> = ({ tier }) => {
  if (tier === 'BELOW') {
    return (
      <svg
        viewBox="0 0 280 96"
        className="w-full h-24 pointer-events-none select-none"
        aria-hidden="true"
      >
        <circle cx="52" cy="30" r="4" fill="#F4B9A8" fillOpacity="0.85" />
        <circle cx="228" cy="28" r="4.5" fill="#D9E8AD" fillOpacity="0.9" />
        <circle cx="80" cy="70" r="3" fill="#B9DFC2" fillOpacity="0.9" />
        <circle cx="204" cy="72" r="3" fill="#F4B9A8" fillOpacity="0.8" />
        <path
          d="M66 44 Q67.5 48.5 72 50 Q67.5 51.5 66 56 Q64.5 51.5 60 50 Q64.5 48.5 66 44 Z"
          fill="#D4A017"
          fillOpacity="0.6"
        />
        <path
          d="M214 42 Q215.5 46.5 220 48 Q215.5 49.5 214 54 Q212.5 49.5 208 48 Q212.5 46.5 214 42 Z"
          fill="#91B99A"
          fillOpacity="0.7"
        />
      </svg>
    );
  }

  const isExceeded = tier === 'EXCEEDED';
  return (
    <svg
      viewBox="0 0 280 104"
      className="w-full h-[104px] pointer-events-none select-none"
      aria-hidden="true"
    >
      {/* Konfeti lembut kiri & kanan */}
      <rect x="26" y="18" width="12" height="5" rx="2.5" transform="rotate(-28 26 18)" fill="#D4A017" />
      <rect x="52" y="10" width="10" height="4.5" rx="2.2" transform="rotate(24 52 10)" fill="#F4B9A8" />
      <rect x="34" y="54" width="11" height="4.5" rx="2.2" transform="rotate(35 34 54)" fill="#B9DFC2" />
      <rect x="20" y="80" width="10" height="4.5" rx="2.2" transform="rotate(-18 20 80)" fill="#D9E8AD" />
      <rect x="236" y="14" width="12" height="5" rx="2.5" transform="rotate(28 236 14)" fill="#D4A017" />
      <rect x="212" y="8" width="10" height="4.5" rx="2.2" transform="rotate(-22 212 8)" fill="#F4B9A8" />
      <rect x="234" y="56" width="11" height="4.5" rx="2.2" transform="rotate(-32 234 56)" fill="#B9DFC2" />
      <rect x="248" y="82" width="10" height="4.5" rx="2.2" transform="rotate(18 248 82)" fill="#D9E8AD" />

      <circle cx="78" cy="24" r="4" fill="#D4A017" />
      <circle cx="202" cy="26" r="4" fill="#D4A017" />
      <circle cx="62" cy="78" r="3.5" fill="#F4B9A8" />
      <circle cx="218" cy="78" r="3.5" fill="#F4B9A8" />

      <path
        d="M72 44 Q74 50 80 52 Q74 54 72 60 Q70 54 64 52 Q70 50 72 44 Z"
        fill="#D4A017"
      />
      <path
        d="M208 42 Q210 48 216 50 Q210 52 208 58 Q206 52 200 50 Q206 48 208 42 Z"
        fill="#D4A017"
      />

      {isExceeded && (
        <>
          {/* Pita & bintang tambahan untuk perayaan ekstra meriah saat melampaui target */}
          <path d="M12 36 Q26 24 38 40 T64 34" fill="none" stroke="#D4A017" strokeWidth="2.5" strokeLinecap="round" />
          <path d="M268 36 Q254 24 242 40 T216 34" fill="none" stroke="#D4A017" strokeWidth="2.5" strokeLinecap="round" />
          <path d="M44 88 Q56 76 70 86" fill="none" stroke="#F4B9A8" strokeWidth="2.5" strokeLinecap="round" />
          <path d="M236 88 Q224 76 210 86" fill="none" stroke="#F4B9A8" strokeWidth="2.5" strokeLinecap="round" />

          <path
            d="M96 10 Q98.2 16 104 18 Q98.2 20 96 26 Q93.8 20 88 18 Q93.8 16 96 10 Z"
            fill="#F4B9A8"
          />
          <path
            d="M184 10 Q186.2 16 192 18 Q186.2 20 184 26 Q181.8 20 176 18 Q181.8 16 184 10 Z"
            fill="#F4B9A8"
          />
          <path
            d="M140 2 Q142 7.5 147.5 9.5 Q142 11.5 140 17 Q138 11.5 132.5 9.5 Q138 7.5 140 2 Z"
            fill="#D4A017"
          />
          <circle cx="94" cy="70" r="3.5" fill="#315F4A" fillOpacity="0.4" />
          <circle cx="186" cy="70" r="3.5" fill="#315F4A" fillOpacity="0.4" />
          <rect x="78" y="64" width="9" height="4" rx="2" transform="rotate(-40 78 64)" fill="#315F4A" fillOpacity="0.45" />
          <rect x="192" y="62" width="9" height="4" rx="2" transform="rotate(40 192 62)" fill="#315F4A" fillOpacity="0.45" />
          <circle cx="14" cy="64" r="3.5" fill="#F4B9A8" />
          <circle cx="266" cy="64" r="3.5" fill="#F4B9A8" />
        </>
      )}
    </svg>
  );
};

const TargetFeedbackModal: React.FC<{
  subject: AgendaData['subjects'][number] | null;
  score: number;
  targetScore: number;
  label: string;
  seed: number;
  onShuffle: () => void;
  onClose: () => void;
}> = ({ subject, score, targetScore, label, seed, onShuffle, onClose }) => {
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [onClose]);

  const feedback = getTargetFeedback({
    subject,
    score,
    targetScore,
    variationSeed: seed,
  });
  const diff = Math.round((score - targetScore) * 10) / 10;
  const isExceeded = feedback.tier === 'EXCEEDED';
  const isMet = feedback.tier === 'MET';

  const cardSurface = isExceeded
    ? 'bg-[#FBF0BD] border-2 border-[#D4A017]/50 text-[#21352A]'
    : isMet
    ? 'bg-[#D6ECDA] border-2 border-[#74A57F]/45 text-[#21352A]'
    : 'bg-[#FBE5DC] border-2 border-[#F4B9A8] text-[#21352A]';

  const badgeClass = isExceeded
    ? 'bg-[#D4A017] text-white'
    : isMet
    ? 'bg-[#315F4A] text-white'
    : 'bg-[#C86040] text-white';

  const badgeText = isExceeded
    ? `MELAMPAUI TARGET (+${diff} poin)`
    : isMet
    ? 'TARGET TERCAPAI!'
    : `Kurang ${Math.abs(diff)} poin lagi`;

  const closeLabel = isExceeded
    ? 'Yay, mantap!'
    : isMet
    ? 'Terima kasih!'
    : 'Siap, semangat!';

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-5 bg-[#151C2B]/55"
      role="dialog"
      aria-modal="true"
      aria-label={feedback.headline}
      onClick={onClose}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className={`w-full max-w-[360px] rounded-[30px] p-5 shadow-xl space-y-3 text-center ${cardSurface}`}
      >
        <div className="relative flex items-center justify-center pt-1">
          <CelebrationConfettiSvg tier={feedback.tier} />
          <div className="absolute inset-0 flex items-center justify-center">
            <MimiSvg
              size={isExceeded ? 80 : 72}
              pose={isMet || isExceeded ? 'happy' : 'default'}
              animateMode="none"
            />
          </div>
        </div>

        <span
          className={`inline-flex items-center gap-1 px-3 py-1 rounded-full text-[11px] font-extrabold tracking-[0.04em] ${badgeClass}`}
        >
          {(isExceeded || isMet) && <Sparkles className="w-3.5 h-3.5" />}
          {badgeText}
        </span>

        <div className="space-y-1">
          <h2 className="font-tab-title text-[22px] leading-snug font-semibold text-[#21352A]">
            {feedback.headline}
          </h2>
          <p className="text-[12px] font-bold text-[#21352A]/75">
            {subject ? `${subject.name} · ` : ''}
            {label} · Nilai {score} / Target {targetScore}
          </p>
        </div>

        <div className="rounded-[20px] bg-white/65 px-4 py-3.5">
          <p className="text-[13.5px] leading-relaxed font-semibold text-[#21352A]">
            {feedback.message}
          </p>
        </div>

        <div className="flex items-center justify-center gap-2 pt-1">
          <button
            type="button"
            onClick={onShuffle}
            className="min-h-[44px] px-3.5 rounded-[18px] bg-white/75 text-[12.5px] font-bold text-[#21352A] flex items-center gap-1.5 cursor-pointer"
          >
            <RefreshCw className="w-3.5 h-3.5" />
            Ucapan lain
          </button>
          <button
            type="button"
            onClick={onClose}
            className={`min-h-[44px] px-5 rounded-[18px] text-[13px] font-extrabold cursor-pointer ${
              isExceeded
                ? 'bg-[#D4A017] text-white'
                : isMet
                ? 'bg-[#315F4A] text-white'
                : 'bg-[#315F4A] text-white'
            }`}
          >
            {closeLabel}
          </button>
        </div>
      </div>
    </div>
  );
};
