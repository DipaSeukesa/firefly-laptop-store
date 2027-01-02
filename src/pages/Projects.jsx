import React, { useState, useEffect, useMemo, useRef } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ArrowLeft, FolderKanban, Package, Plus, RefreshCw } from 'lucide-react';
import IconHint from '../components/IconHint';
import NewProjectModal from '../components/Projects/NewProjectModal';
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
    updateProject,
    deleteProject,
    addTool,
    removeTool,
    addTask,
    toggleTask,
    removeTask,
  } = useProjects();

  const [selectedId, setSelectedId] = useState(null);
  const [mobileView, setMobileView] = useState('list'); // 'list' | 'detail'
  const [filterType, setFilterType] = useState('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [showNewModal, setShowNewModal] = useState(false);
  const [creating, setCreating] = useState(false);
  const [actionError, setActionError] = useState('');
  const taskInputRef = useRef(null);

  useEffect(() => {
    document.body.classList.toggle('project-detail-mobile', mobileView === 'detail');
    return () => {
      document.body.classList.remove('project-detail-mobile');
    };
  }, [mobileView]);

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

  const handleSelectProject = (id) => {
    setSelectedId(id);
    setMobileView('detail');
  };

  const handleCreateProject = async (form) => {
    setCreating(true);
    try {
      await runAction(async () => {
        const created = await createProject(form);
        setSelectedId(created.id);
        setShowNewModal(false);
        setMobileView('detail');
      });
    } finally {
      setCreating(false);
    }
  };

  const handleDeleteProject = async (id) => {
    if (!window.confirm('Hapus project ini?')) return;
    await runAction(async () => {
      await deleteProject(id);
      if (selectedId === id) {
        setSelectedId(null);
        setMobileView('list');
      }
    });
  };

  const handleMobileFabClick = () => {
    if (mobileView === 'detail' && activeProject) {
      if (taskInputRef.current) {
        taskInputRef.current.scrollIntoView({ behavior: 'smooth', block: 'center' });
        taskInputRef.current.focus();
      }
      return;
    }
    setShowNewModal(true);
  };

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 overflow-x-hidden">
      <main
        className={`max-w-7xl mx-auto px-3.5 sm:px-6 lg:px-8 pb-24 lg:pt-24 lg:pb-20 ${
          mobileView === 'detail' ? 'pt-3' : 'pt-16 sm:pt-20'
        }`}
      >
        {/* Header Desktop (Disembunyikan di Mobile agar langsung tampil daftar ala Microsoft To Do) */}
        <div className="hidden lg:flex flex-wrap items-center justify-between gap-4 mb-6 rounded-3xl border border-slate-800 bg-slate-900/80 p-5 backdrop-blur-xl">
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
              <h1 className="font-display text-2xl font-bold text-slate-50 flex items-center gap-2">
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
              onClick={() => setShowNewModal(true)}
              className="inline-flex min-h-[40px] items-center gap-2 rounded-xl bg-cyan-500 px-4 py-2 text-sm font-bold text-slate-950 shadow-lg shadow-cyan-500/20 hover:bg-cyan-400"
            >
              <Plus size={16} />
              Project Baru
            </button>
          </div>
        </div>

        {(error || actionError) && (
          <div
            role="alert"
            className="mb-4 rounded-2xl border border-rose-500/40 bg-rose-500/10 px-4 py-3 text-xs font-medium text-rose-200"
          >
            {actionError || error}
          </div>
        )}

        {/* Layout Master-Detail: Mobile (1 layar per tampilan), Desktop (2 kolom) */}
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
          <div className={`lg:col-span-4 ${mobileView === 'detail' ? 'hidden lg:block' : 'block'}`}>
            <ProjectListSidebar
              projects={filteredProjects}
              activeProjectId={activeProject?.id || null}
              onSelectProject={handleSelectProject}
              searchQuery={searchQuery}
              onSearchChange={setSearchQuery}
              filterType={filterType}
              onFilterTypeChange={setFilterType}
              loading={loading}
            />
          </div>

          <div className={`lg:col-span-8 ${mobileView === 'list' ? 'hidden lg:block' : 'block'}`}>
            <ProjectDetailPanel
              project={activeProject}
              assets={assets}
              onBackMobile={() => setMobileView('list')}
              taskInputRef={taskInputRef}
              onChangeStatus={(id, status) => runAction(() => updateProjectStatus(id, status))}
              onUpdateProject={(id, payload) => runAction(() => updateProject(id, payload))}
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
        </div>
      </main>

      {/* Floating Action Button (+) Khusus Mobile */}
      <button
        type="button"
        onClick={handleMobileFabClick}
        aria-label={mobileView === 'detail' ? 'Tambah langkah kerja' : 'Buat project baru'}
        className={`lg:hidden fixed right-4 z-40 flex h-14 w-14 items-center justify-center rounded-full bg-cyan-500 text-slate-950 shadow-xl shadow-cyan-500/35 hover:bg-cyan-400 active:scale-95 transition-all ${
          mobileView === 'detail' ? 'bottom-5' : 'bottom-16'
        }`}
      >
        <Plus size={24} strokeWidth={2.5} />
      </button>

      {/* Modal Tambah Project Baru + AI & Mic */}
      <NewProjectModal
        isOpen={showNewModal}
        assets={assets}
        submitting={creating}
        onSubmit={handleCreateProject}
        onClose={() => setShowNewModal(false)}
      />
    </div>
  );
};

export default Projects;
