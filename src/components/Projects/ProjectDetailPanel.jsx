import React, { useMemo } from 'react';
import { Link } from 'react-router-dom';
import { ArrowLeft, Calendar, Trash2, User, Wallet, Wrench } from 'lucide-react';
import IconHint from '../IconHint';
import ProjectToolsSection from './ProjectToolsSection';
import ProjectTasksSection from './ProjectTasksSection';
import {
  PROJECT_STATUSES,
  formatDueDateInfo,
  formatRupiah,
  resolveToolStatus,
} from './projectConstants';

const ProjectDetailPanel = ({
  project,
  assets,
  onBackMobile,
  taskInputRef,
  onChangeStatus,
  onDeleteProject,
  onAddTool,
  onRemoveTool,
  onAddTask,
  onToggleTask,
  onRemoveTask,
}) => {
  const missingToolsSummary = useMemo(() => {
    if (!project) return { missingCount: 0, missingCost: 0 };
    return (project.tools || []).reduce(
      (acc, tool) => {
        const status = resolveToolStatus(tool, assets);
        if (!status.available) {
          const shortfall = Math.max(1, (Number(tool.qty_needed) || 1) - status.stockQty);
          acc.missingCount += 1;
          acc.missingCost += shortfall * (Number(tool.est_cost) || 0);
        }
        return acc;
      },
      { missingCount: 0, missingCost: 0 }
    );
  }, [project, assets]);

  if (!project) {
    return (
      <div className="rounded-3xl border border-slate-800 bg-slate-900/80 p-10 text-center backdrop-blur-xl">
        <Wrench className="mx-auto h-10 w-10 text-cyan-400" />
        <h2 className="font-display mt-3 text-xl font-bold text-slate-50">
          Pilih atau Buat Project
        </h2>
        <p className="mt-1.5 text-sm text-slate-400">
          Tambahkan daftar alat yang dibutuhkan untuk mengecek ketersediaannya secara otomatis di
          Gudang Aset.
        </p>
      </div>
    );
  }

  const dueInfo = formatDueDateInfo(project.due_date);
  const totalTools = (project.tools || []).length;

  return (
    <div className="space-y-4">
      {/* Header Detail Project Ringkas (Judul + Klien + Deadline + Meta Chip Alat) */}
      <div className="rounded-3xl border border-slate-800 bg-slate-900/80 p-4 sm:p-5 backdrop-blur-xl">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2.5 min-w-0">
            {onBackMobile && (
              <button
                type="button"
                onClick={onBackMobile}
                aria-label="Kembali ke daftar project"
                className="lg:hidden flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-slate-700 bg-slate-950/80 text-slate-200 hover:border-cyan-400"
              >
                <ArrowLeft size={17} />
              </button>
            )}
            <span className="font-mono text-[11px] sm:text-xs font-bold uppercase tracking-wider text-cyan-400 truncate">
              {project.type}
            </span>
          </div>

          <div className="flex items-center gap-1.5 shrink-0">
            <select
              aria-label="Status project"
              value={project.status}
              onChange={(e) => onChangeStatus(project.id, e.target.value)}
              className="h-9 sm:h-10 rounded-xl border border-slate-700 bg-slate-950 px-2.5 sm:px-3 text-xs font-bold text-slate-100"
            >
              {PROJECT_STATUSES.map((s) => (
                <option key={s} value={s}>
                  {s}
                </option>
              ))}
            </select>

            <IconHint
              title="Hapus Project"
              description="Hapus project beserta alat & tugas"
              align="right"
            >
              <button
                type="button"
                onClick={() => onDeleteProject(project.id)}
                className="flex h-9 w-9 sm:h-10 sm:w-10 items-center justify-center rounded-xl border border-rose-500/40 bg-rose-500/10 text-rose-400 hover:bg-rose-500 hover:text-white"
                aria-label="Hapus project"
              >
                <Trash2 size={15} />
              </button>
            </IconHint>
          </div>
        </div>

        <div className="mt-3 w-full">
          <h2 className="font-display text-xl sm:text-2xl font-bold text-slate-50 break-words">
            {project.title}
          </h2>
          {project.notes && (
            <p className="mt-1 text-xs sm:text-sm text-slate-300 leading-relaxed break-words">
              {project.notes}
            </p>
          )}
        </div>

        {/* Meta Chip Ringkas (Hemat Tempat di Mobile: Klien, Deadline, Info Alat & Belanja) */}
        <div className="mt-3 flex flex-wrap items-center gap-2 pt-3 border-t border-slate-800/80 text-[11px]">
          {project.client_name && (
            <span className="inline-flex items-center gap-1.5 rounded-lg border border-slate-700/80 bg-slate-950/80 px-2.5 py-1 font-medium text-slate-200">
              <User size={12} className="text-cyan-400 shrink-0" />
              <span>{project.client_name}</span>
            </span>
          )}

          {dueInfo && (
            <span
              className={`inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1 font-mono font-bold ${
                dueInfo.isOverdue && project.status !== 'Selesai'
                  ? 'border-rose-500/40 bg-rose-500/10 text-rose-300'
                  : dueInfo.isToday && project.status !== 'Selesai'
                  ? 'border-amber-500/40 bg-amber-500/10 text-amber-300'
                  : 'border-slate-700/80 bg-slate-950/80 text-slate-300'
              }`}
            >
              <Calendar size={12} className="shrink-0" />
              <span>{dueInfo.label}</span>
            </span>
          )}

          <span className="inline-flex items-center gap-1.5 rounded-lg border border-slate-700/80 bg-slate-950/80 px-2.5 py-1 font-mono text-slate-300">
            <Wrench size={12} className="text-cyan-400 shrink-0" />
            <span>{totalTools} alat</span>
            {missingToolsSummary.missingCount > 0 && (
              <span className="text-amber-400 font-bold">
                • {missingToolsSummary.missingCount} kurang (
                {formatRupiah(missingToolsSummary.missingCost)})
              </span>
            )}
          </span>

          {missingToolsSummary.missingCost > 0 && (
            <IconHint title="Keuangan" description="Catat belanja alat di Keuangan" align="right">
              <Link
                to="/finance"
                className="inline-flex items-center gap-1 rounded-lg border border-emerald-500/35 bg-emerald-500/10 px-2.5 py-1 font-semibold text-emerald-300 hover:bg-emerald-500 hover:text-slate-950 transition-colors"
                aria-label="Catat belanja di Keuangan"
              >
                <Wallet size={12} />
                <span>Catat</span>
              </Link>
            </IconHint>
          )}
        </div>
      </div>

      {/* Checklist Langkah Kerja (Utama) */}
      <ProjectTasksSection
        tasks={project.tasks || []}
        inputRef={taskInputRef}
        onAddTask={(text) => onAddTask(project.id, text)}
        onToggleTask={(taskId, done) => onToggleTask(project.id, taskId, done)}
        onRemoveTask={(taskId) => onRemoveTask(project.id, taskId)}
      />

      {/* Kebutuhan Alat & Bahan */}
      <ProjectToolsSection
        tools={project.tools || []}
        assets={assets}
        onAddTool={(tool) => onAddTool(project.id, tool)}
        onRemoveTool={(toolId) => onRemoveTool(project.id, toolId)}
      />
    </div>
  );
};

export default ProjectDetailPanel;
