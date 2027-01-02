import React, { useMemo } from 'react';
import { Link } from 'react-router-dom';
import { Trash2, Wallet, Wrench } from 'lucide-react';
import IconHint from '../IconHint';
import ProjectToolsSection from './ProjectToolsSection';
import ProjectTasksSection from './ProjectTasksSection';
import { PROJECT_STATUSES, formatRupiah, resolveToolStatus } from './projectConstants';

const ProjectDetailPanel = ({
  project,
  assets,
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
      <div className="lg:col-span-8">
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
      </div>
    );
  }

  return (
    <div className="lg:col-span-8 space-y-5">
      {/* Header Detail Project */}
      <div className="rounded-3xl border border-slate-800 bg-slate-900/80 p-5 backdrop-blur-xl">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="min-w-0 flex-1">
            <span className="font-mono text-xs font-bold uppercase tracking-wider text-cyan-400">
              {project.type}
            </span>
            <h2 className="font-display mt-1 text-2xl font-bold text-slate-50 break-words">
              {project.title}
            </h2>
            {project.notes && <p className="mt-1.5 text-sm text-slate-300">{project.notes}</p>}
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <select
              aria-label="Status project"
              value={project.status}
              onChange={(e) => onChangeStatus(project.id, e.target.value)}
              className="h-10 rounded-xl border border-slate-700 bg-slate-950 px-3 text-xs font-bold text-slate-100"
            >
              {PROJECT_STATUSES.map((s) => (
                <option key={s} value={s}>
                  {s}
                </option>
              ))}
            </select>

            <IconHint title="Hapus Project" description="Hapus project beserta alat & tugas" align="right">
              <button
                type="button"
                onClick={() => onDeleteProject(project.id)}
                className="flex h-10 w-10 items-center justify-center rounded-xl border border-rose-500/40 bg-rose-500/10 text-rose-400 hover:bg-rose-500 hover:text-white"
                aria-label="Hapus project"
              >
                <Trash2 size={16} />
              </button>
            </IconHint>
          </div>
        </div>

        {/* Ringkasan Kekurangan Alat & Estimasi Belanja */}
        <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-3 border-t border-slate-800 pt-4">
          <div className="rounded-2xl border border-slate-800 bg-slate-950/75 p-3.5">
            <span className="text-xs text-slate-400">Total Kebutuhan Alat</span>
            <div className="font-mono mt-1 text-lg font-bold text-cyan-400">
              {(project.tools || []).length} Item
            </div>
          </div>

          <div className="rounded-2xl border border-slate-800 bg-slate-950/75 p-3.5">
            <span className="text-xs text-slate-400">Alat Kurang / Belum Ada</span>
            <div
              className={`font-mono mt-1 text-lg font-bold ${
                missingToolsSummary.missingCount > 0 ? 'text-amber-400' : 'text-emerald-400'
              }`}
            >
              {missingToolsSummary.missingCount} Item
            </div>
          </div>

          <div className="rounded-2xl border border-slate-800 bg-slate-950/75 p-3.5 flex items-center justify-between gap-2">
            <div className="min-w-0">
              <span className="text-xs text-slate-400">Estimasi Belanja Alat</span>
              <div className="font-mono mt-1 text-base font-bold text-slate-100 truncate">
                {formatRupiah(missingToolsSummary.missingCost)}
              </div>
            </div>
            <IconHint title="Keuangan" description="Catat belanja di Keuangan" align="right">
              <Link
                to="/finance"
                className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-emerald-500/15 text-emerald-400 border border-emerald-500/30 hover:bg-emerald-500 hover:text-slate-950"
                aria-label="Catat belanja di Keuangan"
              >
                <Wallet size={16} />
              </Link>
            </IconHint>
          </div>
        </div>
      </div>

      {/* Kebutuhan Alat & Komponen */}
      <ProjectToolsSection
        tools={project.tools || []}
        assets={assets}
        onAddTool={(tool) => onAddTool(project.id, tool)}
        onRemoveTool={(toolId) => onRemoveTool(project.id, toolId)}
      />

      {/* Checklist Langkah Kerja */}
      <ProjectTasksSection
        tasks={project.tasks || []}
        onAddTask={(text) => onAddTask(project.id, text)}
        onToggleTask={(taskId, done) => onToggleTask(project.id, taskId, done)}
        onRemoveTask={(taskId) => onRemoveTask(project.id, taskId)}
      />
    </div>
  );
};

export default ProjectDetailPanel;
