import React from 'react';
import { FolderKanban, Search } from 'lucide-react';
import { PROJECT_TYPES } from './projectConstants';

const ProjectListSidebar = ({
  projects,
  activeProjectId,
  onSelectProject,
  searchQuery,
  onSearchChange,
  filterType,
  onFilterTypeChange,
  loading,
}) => (
  <div className="lg:col-span-4 space-y-4">
    <div className="rounded-3xl border border-slate-800 bg-slate-900/80 p-4 backdrop-blur-xl space-y-3">
      <div className="relative">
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

      <div className="flex flex-wrap gap-1.5">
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
    </div>

    <div className="space-y-2.5">
      {loading ? (
        <div className="rounded-3xl border border-slate-800 bg-slate-900/80 p-6 text-center text-xs text-slate-400">
          Memuat daftar project...
        </div>
      ) : projects.length === 0 ? (
        <div className="rounded-3xl border border-slate-800 bg-slate-900/80 p-6 text-center">
          <FolderKanban className="mx-auto h-9 w-9 text-slate-500" />
          <p className="mt-2 text-sm font-semibold text-slate-300">Belum ada project</p>
          <p className="mt-1 text-xs text-slate-400">
            Klik &quot;Project Baru&quot; untuk mulai mencatat alat &amp; langkah kerja.
          </p>
        </div>
      ) : (
        projects.map((proj) => {
          const isSelected = activeProjectId === proj.id;
          const toolCount = (proj.tools || []).length;
          const doneTasks = (proj.tasks || []).filter((t) => t.done).length;
          const totalTasks = (proj.tasks || []).length;

          return (
            <button
              key={proj.id}
              type="button"
              onClick={() => onSelectProject(proj.id)}
              className={`w-full text-left rounded-2xl border p-4 transition-all ${
                isSelected
                  ? 'border-cyan-500/60 bg-slate-900 shadow-lg shadow-cyan-500/10'
                  : 'border-slate-800 bg-slate-900/70 hover:border-slate-700'
              }`}
            >
              <div className="flex items-start justify-between gap-2">
                <span className="font-mono text-[10px] font-bold uppercase tracking-wider text-cyan-400">
                  {proj.type}
                </span>
                <span className="rounded-md border border-slate-700 bg-slate-950 px-2 py-0.5 font-mono text-[10px] font-bold text-slate-300">
                  {proj.status}
                </span>
              </div>
              <h3 className="font-display mt-1.5 text-base font-bold text-slate-50">
                {proj.title}
              </h3>
              <div className="mt-2.5 flex items-center gap-3 font-mono text-[11px] text-slate-400">
                <span>{toolCount} Alat</span>
                <span>•</span>
                <span>
                  {doneTasks}/{totalTasks} Tugas
                </span>
              </div>
            </button>
          );
        })
      )}
    </div>
  </div>
);

export default ProjectListSidebar;
