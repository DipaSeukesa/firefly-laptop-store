import React, { useState } from 'react';
import {
  CheckCircle2,
  ChevronDown,
  ChevronRight,
  FolderKanban,
  ListTodo,
  Search,
  SlidersHorizontal,
} from 'lucide-react';
import IconHint from '../IconHint';
import { PROJECT_TYPES, formatDueDateInfo } from './projectConstants';

const ProjectListSidebar = ({
  projects,
  activeProjectId,
  onSelectProject,
  searchQuery,
  onSearchChange,
  filterType,
  onFilterTypeChange,
  loading,
}) => {
  const [showFilter, setShowFilter] = useState(false);
  const [showCompleted, setShowCompleted] = useState(false);

  const activeProjects = projects.filter((p) => p.status !== 'Selesai');
  const completedProjects = projects.filter((p) => p.status === 'Selesai');

  const renderProjectRow = (proj, isCompleted = false) => {
    const isSelected = activeProjectId === proj.id;
    const toolCount = (proj.tools || []).length;
    const tasks = proj.tasks || [];
    const pendingTasks = tasks.filter((t) => !t.done).length;
    const badgeCount = isCompleted
      ? tasks.length || toolCount
      : pendingTasks > 0
      ? pendingTasks
      : tasks.length || toolCount;
    const dueInfo = formatDueDateInfo(proj.due_date);

    return (
      <button
        key={proj.id}
        type="button"
        onClick={() => onSelectProject(proj.id)}
        className={`w-full text-left px-4 py-3.5 flex items-center justify-between gap-3 transition-colors ${
          isSelected
            ? 'bg-cyan-500/10 lg:border-l-2 lg:border-l-cyan-400'
            : 'hover:bg-slate-800/50 active:bg-slate-800/70'
        }`}
      >
        <div className="flex items-center gap-3 min-w-0 flex-1">
          {isCompleted ? (
            <CheckCircle2 size={18} className="shrink-0 text-emerald-400" />
          ) : (
            <ListTodo
              size={18}
              className={`shrink-0 ${isSelected ? 'text-cyan-400' : 'text-indigo-400'}`}
            />
          )}
          <div className="min-w-0 flex-1">
            <div
              className={`font-display text-sm font-semibold truncate ${
                isCompleted ? 'line-through text-slate-400' : 'text-slate-100'
              }`}
            >
              {proj.title}
            </div>
            <div className="mt-0.5 flex flex-wrap items-center gap-x-2 gap-y-0.5 text-[10px] font-mono text-slate-400">
              <span className="text-cyan-400/90 font-bold">{proj.type}</span>
              {proj.client_name && (
                <>
                  <span>•</span>
                  <span className="text-slate-300 truncate max-w-[120px]">{proj.client_name}</span>
                </>
              )}
              {dueInfo && !isCompleted && (
                <>
                  <span>•</span>
                  <span
                    className={
                      dueInfo.isOverdue
                        ? 'text-rose-400 font-bold'
                        : dueInfo.isToday
                        ? 'text-amber-400 font-bold'
                        : 'text-slate-400'
                    }
                  >
                    {dueInfo.label}
                  </span>
                </>
              )}
            </div>
          </div>
        </div>

        <span className="shrink-0 font-mono text-xs font-bold text-slate-400 min-w-[20px] text-right">
          {badgeCount}
        </span>
      </button>
    );
  };

  return (
    <div className="space-y-3">
      {/* Search + Icon Filter di Kanan */}
      <div className="rounded-2xl border border-slate-800 bg-slate-900/80 p-3 backdrop-blur-xl space-y-2.5">
        <div className="flex items-center gap-2">
          <div className="relative flex-1 min-w-0">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              aria-label="Cari project"
              value={searchQuery}
              onChange={(e) => onSearchChange(e.target.value)}
              placeholder="Cari project..."
              className="h-10 w-full rounded-xl border border-slate-700 bg-slate-950 pl-9 pr-3 text-xs text-slate-100 focus:border-cyan-500 focus:outline-none"
            />
          </div>

          <IconHint
            title="Filter Kategori"
            description="Tampilkan atau sembunyikan filter tipe project"
            align="right"
          >
            <button
              type="button"
              onClick={() => setShowFilter((prev) => !prev)}
              aria-label="Filter kategori project"
              aria-expanded={showFilter}
              className={`relative flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border transition-colors ${
                showFilter || filterType !== 'all'
                  ? 'border-cyan-500/60 bg-cyan-500/15 text-cyan-300'
                  : 'border-slate-700 bg-slate-950 text-slate-300 hover:border-cyan-400 hover:text-cyan-300'
              }`}
            >
              <SlidersHorizontal size={16} />
              {filterType !== 'all' && (
                <span className="absolute right-1.5 top-1.5 h-2 w-2 rounded-full bg-cyan-400" />
              )}
            </button>
          </IconHint>
        </div>

        {showFilter && (
          <div className="flex flex-wrap items-center gap-1.5 pt-1 border-t border-slate-800/70">
            {['all', ...PROJECT_TYPES].map((t) => (
              <button
                key={t}
                type="button"
                onClick={() => onFilterTypeChange(t)}
                className={`rounded-lg px-2.5 py-1 text-[11px] font-bold transition-colors ${
                  filterType === t
                    ? 'bg-cyan-500 text-slate-950'
                    : 'border border-slate-700 bg-slate-950 text-slate-300 hover:border-slate-500'
                }`}
              >
                {t === 'all' ? 'Semua' : t}
              </button>
            ))}
          </div>
        )}
      </div>

      {/* Daftar Project Aktif Ala Microsoft To Do */}
      <div className="rounded-2xl border border-slate-800 bg-slate-900/80 divide-y divide-slate-800/70 overflow-hidden">
        {loading ? (
          <div className="p-6 text-center text-xs text-slate-400">Memuat daftar project...</div>
        ) : projects.length === 0 ? (
          <div className="p-6 text-center">
            <FolderKanban className="mx-auto h-9 w-9 text-slate-500" />
            <p className="mt-2 text-sm font-semibold text-slate-300">Belum ada project</p>
            <p className="mt-1 text-xs text-slate-400">
              Tekan tombol + di kanan bawah untuk membuat project baru.
            </p>
          </div>
        ) : activeProjects.length === 0 ? (
          <div className="p-5 text-center text-xs text-slate-400">
            Semua project sudah selesai! 🎉
          </div>
        ) : (
          activeProjects.map((proj) => renderProjectRow(proj, false))
        )}
      </div>

      {/* Bagian Lipatan Project Selesai (Ala Microsoft To Do) */}
      {completedProjects.length > 0 && (
        <div className="rounded-2xl border border-slate-800/80 bg-slate-900/50 overflow-hidden">
          <button
            type="button"
            onClick={() => setShowCompleted((prev) => !prev)}
            className="w-full flex items-center justify-between px-4 py-2.5 text-xs font-bold text-slate-300 hover:bg-slate-800/40 transition-colors"
          >
            <span className="inline-flex items-center gap-2">
              {showCompleted ? <ChevronDown size={15} /> : <ChevronRight size={15} />}
              <span>Selesai ({completedProjects.length})</span>
            </span>
          </button>
          {showCompleted && (
            <div className="divide-y divide-slate-800/70 border-t border-slate-800/70">
              {completedProjects.map((proj) => renderProjectRow(proj, true))}
            </div>
          )}
        </div>
      )}
    </div>
  );
};

export default ProjectListSidebar;
