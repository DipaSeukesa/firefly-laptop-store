import React, { useState, useEffect, useMemo } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ArrowLeft, FolderKanban, Package, Plus, RefreshCw } from 'lucide-react';
import IconHint from '../components/IconHint';
import NewProjectForm from '../components/Projects/NewProjectForm';
import ProjectListSidebar from '../components/Projects/ProjectListSidebar';
import ProjectDetailPanel from '../components/Projects/ProjectDetailPanel';
import { useProjects } from '../hooks/Projects/useProjects';

const Projects = () => {
  const navigate = useNavigate();
  const {
    projects,
    assets,
    loading,
    error,
    refresh,
    createProject,
    updateProjectStatus,
    deleteProject,
    addTool,
    removeTool,
    addTask,
    toggleTask,
    removeTask,
  } = useProjects();

  const [selectedId, setSelectedId] = useState(null);
  const [filterType, setFilterType] = useState('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [showNewForm, setShowNewForm] = useState(false);
  const [creating, setCreating] = useState(false);
  const [actionError, setActionError] = useState('');

  useEffect(() => {
    if (!selectedId && projects.length > 0) {
      setSelectedId(projects[0].id);
    } else if (selectedId && projects.length > 0 && !projects.some((p) => p.id === selectedId)) {
      setSelectedId(projects[0].id);
    }
  }, [projects, selectedId]);

  const activeProject = useMemo(
    () => projects.find((p) => p.id === selectedId) || null,
    [projects, selectedId]
  );

  const filteredProjects = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return projects.filter((p) => {
      const matchType = filterType === 'all' || p.type === filterType;
      const matchQuery =
        !q ||
        p.title.toLowerCase().includes(q) ||
        (p.notes || '').toLowerCase().includes(q);
      return matchType && matchQuery;
    });
  }, [projects, filterType, searchQuery]);

  const runAction = async (fn) => {
    setActionError('');
    try {
      await fn();
    } catch (err) {
      console.error('Project action error:', err);
      setActionError(err?.message || 'Terjadi kesalahan saat menyimpan ke Supabase.');
    }
  };

  const handleCreateProject = async (form) => {
    setCreating(true);
    try {
      await runAction(async () => {
        const created = await createProject(form);
        setSelectedId(created.id);
        setShowNewForm(false);
      });
    } finally {
      setCreating(false);
    }
  };

  const handleDeleteProject = async (id) => {
    if (!window.confirm('Hapus project ini?')) return;
    await runAction(async () => {
      await deleteProject(id);
      if (selectedId === id) setSelectedId(null);
    });
  };

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 overflow-x-hidden">
      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-24 pb-20">
        {/* Header Bento */}
        <div className="flex flex-wrap items-center justify-between gap-4 mb-6 rounded-3xl border border-slate-800 bg-slate-900/80 p-5 backdrop-blur-xl">
          <div className="flex items-center gap-3.5">
            <IconHint title="Kembali" description="Kembali ke Command Hub" align="left">
              <button
                type="button"
                onClick={() => navigate('/')}
                className="flex h-10 w-10 items-center justify-center rounded-xl border border-slate-700 bg-slate-950/75 text-slate-300 hover:border-cyan-400 hover:text-cyan-300 transition-colors"
                aria-label="Kembali ke Hub"
              >
                <ArrowLeft size={18} />
              </button>
            </IconHint>
            <div>
              <h1 className="font-display text-xl sm:text-2xl font-bold text-slate-50 flex items-center gap-2">
                <FolderKanban size={22} className="text-amber-400" />
                Projects &amp; Detail Kebutuhan Alat
              </h1>
              <p className="text-xs text-slate-400 mt-0.5">
                Tersinkron ke Supabase • Terhubung Gudang Aset ({assets.length} item) &amp; Keuangan
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <IconHint title="Sinkronisasi" description="Muat ulang data dari Supabase" align="right">
              <button
                type="button"
                onClick={refresh}
                disabled={loading}
                className="inline-flex h-10 w-10 items-center justify-center rounded-xl border border-slate-700 bg-slate-950/75 text-slate-300 hover:border-cyan-400 hover:text-cyan-300 disabled:opacity-50"
                aria-label="Muat ulang projects"
              >
                <RefreshCw size={15} className={loading ? 'animate-spin' : ''} />
              </button>
            </IconHint>

            <Link
              to="/assets"
              className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl border border-slate-700 bg-slate-950/75 px-3.5 py-2 text-xs font-semibold text-slate-200 hover:border-cyan-400"
            >
              <Package size={15} className="text-cyan-400" />
              Gudang Aset
            </Link>

            <button
              type="button"
              onClick={() => setShowNewForm((prev) => !prev)}
              className="inline-flex min-h-[40px] items-center gap-2 rounded-xl bg-cyan-500 px-4 py-2 text-xs sm:text-sm font-bold text-slate-950 shadow-lg shadow-cyan-500/20 hover:bg-cyan-400"
            >
              <Plus size={16} />
              Project Baru
            </button>
          </div>
        </div>

        {(error || actionError) && (
          <div
            role="alert"
            className="mb-5 rounded-2xl border border-rose-500/40 bg-rose-500/10 px-4 py-3 text-xs font-medium text-rose-200"
          >
            {actionError || error}
          </div>
        )}

        {showNewForm && (
          <NewProjectForm
            assets={assets}
            submitting={creating}
            onSubmit={handleCreateProject}
            onCancel={() => setShowNewForm(false)}
          />
        )}

        {/* Layout 2 Kolom: Daftar Project + Detail Alat & Checklist */}
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
          <ProjectListSidebar
            projects={filteredProjects}
            activeProjectId={activeProject?.id || null}
            onSelectProject={setSelectedId}
            searchQuery={searchQuery}
            onSearchChange={setSearchQuery}
            filterType={filterType}
            onFilterTypeChange={setFilterType}
            loading={loading}
          />

          <ProjectDetailPanel
            project={activeProject}
            assets={assets}
            onChangeStatus={(id, status) => runAction(() => updateProjectStatus(id, status))}
            onDeleteProject={handleDeleteProject}
            onAddTool={(projId, tool) => runAction(() => addTool(projId, tool))}
            onRemoveTool={(projId, toolId) => runAction(() => removeTool(projId, toolId))}
            onAddTask={(projId, text) => runAction(() => addTask(projId, text))}
            onToggleTask={(projId, taskId, done) =>
              runAction(() => toggleTask(projId, taskId, done))
            }
            onRemoveTask={(projId, taskId) => runAction(() => removeTask(projId, taskId))}
          />
        </div>
      </main>
    </div>
  );
};

export default Projects;
