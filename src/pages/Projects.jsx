import React, { useState, useEffect, useMemo } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  AlertTriangle,
  ArrowLeft,
  CheckCircle2,
  FolderKanban,
  MapPin,
  Package,
  Plus,
  Search,
  Square,
  CheckSquare,
  Trash2,
  Wallet,
  Wrench,
} from 'lucide-react';
import Navbar from '../components/Navbar';
import { supabase } from '../lib/supabase';

const STORAGE_KEY = 'firefly_projects_v1';

const PROJECT_TYPES = ['Project Utama', 'Servis Klien', 'Refurbish Laptop'];
const PROJECT_STATUSES = ['Rencana', 'Berjalan', 'Selesai'];

const formatRupiah = (amount) =>
  new Intl.NumberFormat('id-ID', {
    style: 'currency',
    currency: 'IDR',
    maximumFractionDigits: 0,
  }).format(Number(amount) || 0);

const Projects = () => {
  const navigate = useNavigate();
  const [projects, setProjects] = useState(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      return saved ? JSON.parse(saved) : [];
    } catch {
      return [];
    }
  });
  const [assets, setAssets] = useState([]);
  const [selectedId, setSelectedId] = useState(null);
  const [filterType, setFilterType] = useState('all');
  const [searchQuery, setSearchQuery] = useState('');

  // Form Project Baru
  const [showNewForm, setShowNewForm] = useState(false);
  const [newProject, setNewProject] = useState({
    title: '',
    type: 'Project Utama',
    status: 'Berjalan',
    notes: '',
  });

  // Form Tambah Kebutuhan Alat
  const [selectedAssetId, setSelectedAssetId] = useState('');
  const [customToolName, setCustomToolName] = useState('');
  const [toolQty, setToolQty] = useState(1);
  const [toolEstCost, setToolEstCost] = useState(0);

  // Form Tambah Langkah Kerja
  const [newTaskText, setNewTaskText] = useState('');

  useEffect(() => {
    const loadAssets = async () => {
      try {
        const { data } = await supabase
          .from('assets')
          .select('id, nama_barang, kode_unit, qty, lokasi_penyimpanan, kondisi, harga_modal, kategori_layer')
          .order('nama_barang');
        setAssets(data || []);
      } catch (err) {
        console.error('Gagal memuat data aset untuk project:', err);
      }
    };
    loadAssets();
  }, []);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(projects));
    } catch {
      // Abaikan jika storage penuh
    }
  }, [projects]);

  useEffect(() => {
    if (!selectedId && projects.length > 0) {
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

  const handleCreateProject = (e) => {
    e.preventDefault();
    if (!newProject.title.trim()) return;
    const created = {
      id: `proj-${Date.now()}`,
      title: newProject.title.trim(),
      type: newProject.type,
      status: newProject.status,
      notes: newProject.notes.trim(),
      createdAt: new Date().toISOString(),
      tools: [],
      tasks: [],
    };
    setProjects((prev) => [created, ...prev]);
    setSelectedId(created.id);
    setNewProject({ title: '', type: 'Project Utama', status: 'Berjalan', notes: '' });
    setShowNewForm(false);
  };

  const handleDeleteProject = (id) => {
    if (!window.confirm('Hapus project ini?')) return;
    setProjects((prev) => prev.filter((p) => p.id !== id));
    if (selectedId === id) setSelectedId(null);
  };

  const handleChangeProjectStatus = (id, nextStatus) => {
    setProjects((prev) =>
      prev.map((p) => (p.id === id ? { ...p, status: nextStatus } : p))
    );
  };

  const handleAddTool = (e) => {
    e.preventDefault();
    if (!activeProject) return;

    const pickedAsset = assets.find((a) => String(a.id) === String(selectedAssetId));
    const name = pickedAsset ? pickedAsset.nama_barang : customToolName.trim();
    if (!name) return;

    const toolItem = {
      id: `tool-${Date.now()}`,
      assetId: pickedAsset ? pickedAsset.id : null,
      name,
      qtyNeeded: Math.max(1, Number(toolQty) || 1),
      estCost: Number(toolEstCost) || (pickedAsset ? Number(pickedAsset.harga_modal) || 0 : 0),
    };

    setProjects((prev) =>
      prev.map((p) =>
        p.id === activeProject.id ? { ...p, tools: [...(p.tools || []), toolItem] } : p
      )
    );

    setSelectedAssetId('');
    setCustomToolName('');
    setToolQty(1);
    setToolEstCost(0);
  };

  const handleRemoveTool = (toolId) => {
    if (!activeProject) return;
    setProjects((prev) =>
      prev.map((p) =>
        p.id === activeProject.id
          ? { ...p, tools: (p.tools || []).filter((t) => t.id !== toolId) }
          : p
      )
    );
  };

  const handleAddTask = (e) => {
    e.preventDefault();
    if (!activeProject || !newTaskText.trim()) return;
    const task = {
      id: `task-${Date.now()}`,
      text: newTaskText.trim(),
      done: false,
    };
    setProjects((prev) =>
      prev.map((p) =>
        p.id === activeProject.id ? { ...p, tasks: [...(p.tasks || []), task] } : p
      )
    );
    setNewTaskText('');
  };

  const handleToggleTask = (taskId) => {
    if (!activeProject) return;
    setProjects((prev) =>
      prev.map((p) =>
        p.id === activeProject.id
          ? {
              ...p,
              tasks: (p.tasks || []).map((t) =>
                t.id === taskId ? { ...t, done: !t.done } : t
              ),
            }
          : p
      )
    );
  };

  const handleRemoveTask = (taskId) => {
    if (!activeProject) return;
    setProjects((prev) =>
      prev.map((p) =>
        p.id === activeProject.id
          ? { ...p, tasks: (p.tasks || []).filter((t) => t.id !== taskId) }
          : p
      )
    );
  };

  // Resolusi status alat terhadap Gudang Aset Supabase secara real-time
  const resolveToolStatus = (tool) => {
    const matched =
      (tool.assetId && assets.find((a) => String(a.id) === String(tool.assetId))) ||
      assets.find((a) =>
        (a.nama_barang || '').toLowerCase().includes((tool.name || '').toLowerCase())
      );

    if (!matched) {
      return {
        available: false,
        stockQty: 0,
        location: '-',
        condition: 'Belum ada di Gudang Aset',
      };
    }

    const stockQty = Number(matched.qty) || 0;
    return {
      available: stockQty >= (Number(tool.qtyNeeded) || 1),
      stockQty,
      location: matched.lokasi_penyimpanan || 'Belum ditempatkan',
      condition: matched.kondisi || 'Bagus',
    };
  };

  const missingToolsSummary = useMemo(() => {
    if (!activeProject) return { missingCount: 0, missingCost: 0 };
    return (activeProject.tools || []).reduce(
      (acc, tool) => {
        const status = resolveToolStatus(tool);
        if (!status.available) {
          const shortfall = Math.max(1, (Number(tool.qtyNeeded) || 1) - status.stockQty);
          acc.missingCount += 1;
          acc.missingCost += shortfall * (Number(tool.estCost) || 0);
        }
        return acc;
      },
      { missingCount: 0, missingCost: 0 }
    );
  }, [activeProject, assets]);

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 overflow-x-hidden">
      <Navbar />

      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-24 pb-20">
        {/* Header Bento */}
        <div className="flex flex-wrap items-center justify-between gap-4 mb-6 rounded-3xl border border-slate-800 bg-slate-900/80 p-5 backdrop-blur-xl">
          <div className="flex items-center gap-3.5">
            <button
              type="button"
              onClick={() => navigate('/')}
              className="flex h-10 w-10 items-center justify-center rounded-xl border border-slate-700 bg-slate-950/75 text-slate-300 hover:border-cyan-400 hover:text-cyan-300 transition-colors"
              aria-label="Kembali ke Hub"
            >
              <ArrowLeft size={18} />
            </button>
            <div>
              <h1 className="font-display text-xl sm:text-2xl font-bold text-slate-50 flex items-center gap-2">
                <FolderKanban size={22} className="text-amber-400" />
                Projects & Detail Kebutuhan Alat
              </h1>
              <p className="text-xs text-slate-400 mt-0.5">
                Terintegrasi langsung dengan stok Gudang Aset ({assets.length} item) & Keuangan
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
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

        {/* Form Buat Project Baru */}
        {showNewForm && (
          <form
            onSubmit={handleCreateProject}
            className="mb-6 rounded-3xl border border-cyan-500/30 bg-slate-900/85 p-5 backdrop-blur-xl space-y-4"
          >
            <h2 className="font-display text-base font-bold text-slate-50">
              Tambah Project Baru
            </h2>
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
              <input
                type="text"
                required
                value={newProject.title}
                onChange={(e) => setNewProject((p) => ({ ...p, title: e.target.value }))}
                placeholder="Nama project (misal: Servis ThinkPad / Project IoT)"
                className="sm:col-span-2 h-11 rounded-xl border border-slate-700 bg-slate-950 px-3.5 text-sm text-slate-100 focus:border-cyan-500 focus:outline-none"
              />
              <select
                value={newProject.type}
                onChange={(e) => setNewProject((p) => ({ ...p, type: e.target.value }))}
                className="h-11 rounded-xl border border-slate-700 bg-slate-950 px-3 text-sm text-slate-100 focus:border-cyan-500 focus:outline-none"
              >
                {PROJECT_TYPES.map((t) => (
                  <option key={t} value={t}>
                    {t}
                  </option>
                ))}
              </select>
            </div>
            <textarea
              rows={2}
              value={newProject.notes}
              onChange={(e) => setNewProject((p) => ({ ...p, notes: e.target.value }))}
              placeholder="Catatan singkat tujuan atau klien..."
              className="w-full rounded-xl border border-slate-700 bg-slate-950 p-3 text-sm text-slate-100 focus:border-cyan-500 focus:outline-none"
            />
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setShowNewForm(false)}
                className="rounded-xl border border-slate-700 px-4 py-2 text-xs font-semibold text-slate-300"
              >
                Batal
              </button>
              <button
                type="submit"
                className="rounded-xl bg-cyan-500 px-5 py-2 text-xs font-bold text-slate-950 hover:bg-cyan-400"
              >
                Simpan Project
              </button>
            </div>
          </form>
        )}

        {/* Layout 2 Kolom: Daftar Project + Detail Alat & Checklist */}
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
          {/* KOLOM KIRI: DAFTAR PROJECT */}
          <div className="lg:col-span-4 space-y-4">
            <div className="rounded-3xl border border-slate-800 bg-slate-900/80 p-4 backdrop-blur-xl space-y-3">
              <div className="relative">
                <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Cari project..."
                  className="h-10 w-full rounded-xl border border-slate-700 bg-slate-950 pl-9 pr-3 text-xs text-slate-100 focus:border-cyan-500 focus:outline-none"
                />
              </div>

              <div className="flex flex-wrap gap-1.5">
                {['all', ...PROJECT_TYPES].map((t) => (
                  <button
                    key={t}
                    type="button"
                    onClick={() => setFilterType(t)}
                    className={`rounded-lg px-2.5 py-1 text-[11px] font-bold transition-colors ${
                      filterType === t
                        ? 'bg-cyan-500 text-slate-950'
                        : 'border border-slate-700 bg-slate-950 text-slate-300'
                    }`}
                  >
                    {t === 'all' ? 'Semua' : t}
                  </button>
                ))}
              </div>
            </div>

            <div className="space-y-2.5">
              {filteredProjects.length === 0 ? (
                <div className="rounded-3xl border border-slate-800 bg-slate-900/80 p-6 text-center">
                  <FolderKanban className="mx-auto h-9 w-9 text-slate-500" />
                  <p className="mt-2 text-sm font-semibold text-slate-300">Belum ada project</p>
                  <p className="mt-1 text-xs text-slate-400">
                    Klik "Project Baru" untuk mulai mencatat alat & langkah kerja.
                  </p>
                </div>
              ) : (
                filteredProjects.map((proj) => {
                  const isSelected = activeProject?.id === proj.id;
                  const toolCount = (proj.tools || []).length;
                  const doneTasks = (proj.tasks || []).filter((t) => t.done).length;
                  const totalTasks = (proj.tasks || []).length;
                  return (
                    <button
                      key={proj.id}
                      type="button"
                      onClick={() => setSelectedId(proj.id)}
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

          {/* KOLOM KANAN: DETAIL PROJECT, CEK ALAT DI ASET & CHECKLIST */}
          <div className="lg:col-span-8">
            {!activeProject ? (
              <div className="rounded-3xl border border-slate-800 bg-slate-900/80 p-10 text-center backdrop-blur-xl">
                <Wrench className="mx-auto h-10 w-10 text-cyan-400" />
                <h2 className="font-display mt-3 text-xl font-bold text-slate-50">
                  Pilih atau Buat Project
                </h2>
                <p className="mt-1.5 text-sm text-slate-400">
                  Tambahkan daftar alat yang dibutuhkan untuk mengecek ketersediaannya secara
                  otomatis di Gudang Aset.
                </p>
              </div>
            ) : (
              <div className="space-y-5">
                {/* Header Detail Project */}
                <div className="rounded-3xl border border-slate-800 bg-slate-900/80 p-5 backdrop-blur-xl">
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div>
                      <span className="font-mono text-xs font-bold uppercase tracking-wider text-cyan-400">
                        {activeProject.type}
                      </span>
                      <h2 className="font-display mt-1 text-2xl font-bold text-slate-50">
                        {activeProject.title}
                      </h2>
                      {activeProject.notes && (
                        <p className="mt-1.5 text-sm text-slate-300">{activeProject.notes}</p>
                      )}
                    </div>

                    <div className="flex items-center gap-2">
                      <select
                        value={activeProject.status}
                        onChange={(e) =>
                          handleChangeProjectStatus(activeProject.id, e.target.value)
                        }
                        className="h-10 rounded-xl border border-slate-700 bg-slate-950 px-3 text-xs font-bold text-slate-100"
                      >
                        {PROJECT_STATUSES.map((s) => (
                          <option key={s} value={s}>
                            {s}
                          </option>
                        ))}
                      </select>
                      <button
                        type="button"
                        onClick={() => handleDeleteProject(activeProject.id)}
                        className="flex h-10 w-10 items-center justify-center rounded-xl border border-rose-500/40 bg-rose-500/10 text-rose-400 hover:bg-rose-500 hover:text-white"
                        aria-label="Hapus project"
                      >
                        <Trash2 size={16} />
                      </button>
                    </div>
                  </div>

                  {/* Ringkasan Kekurangan Alat & Estimasi Belanja */}
                  <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-3 border-t border-slate-800 pt-4">
                    <div className="rounded-2xl border border-slate-800 bg-slate-950/75 p-3.5">
                      <span className="text-xs text-slate-400">Total Kebutuhan Alat</span>
                      <div className="font-mono mt-1 text-lg font-bold text-cyan-400">
                        {(activeProject.tools || []).length} Item
                      </div>
                    </div>
                    <div className="rounded-2xl border border-slate-800 bg-slate-950/75 p-3.5">
                      <span className="text-xs text-slate-400">Alat Kurang / Belum Ada</span>
                      <div
                        className={`font-mono mt-1 text-lg font-bold ${
                          missingToolsSummary.missingCount > 0
                            ? 'text-amber-400'
                            : 'text-emerald-400'
                        }`}
                      >
                        {missingToolsSummary.missingCount} Item
                      </div>
                    </div>
                    <div className="rounded-2xl border border-slate-800 bg-slate-950/75 p-3.5 flex items-center justify-between gap-2">
                      <div>
                        <span className="text-xs text-slate-400">Estimasi Belanja Alat</span>
                        <div className="font-mono mt-1 text-base font-bold text-slate-100">
                          {formatRupiah(missingToolsSummary.missingCost)}
                        </div>
                      </div>
                      <Link
                        to="/finance"
                        title="Catat belanja di Keuangan"
                        className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-emerald-500/15 text-emerald-400 border border-emerald-500/30 hover:bg-emerald-500 hover:text-slate-950"
                      >
                        <Wallet size={16} />
                      </Link>
                    </div>
                  </div>
                </div>

                {/* BAGIAN 1: KEBUTUHAN ALAT & KOMPONEN (TERINTEGRASI ASET) */}
                <div className="rounded-3xl border border-slate-800 bg-slate-900/80 p-5 backdrop-blur-xl">
                  <h3 className="font-display text-base font-bold text-slate-50 flex items-center gap-2">
                    <Wrench size={18} className="text-cyan-400" />
                    Daftar Alat & Komponen Dibutuhkan (Cek Otomatis ke Gudang Aset)
                  </h3>

                  {/* Form Tambah Alat */}
                  <form
                    onSubmit={handleAddTool}
                    className="mt-4 grid grid-cols-1 gap-2.5 sm:grid-cols-12"
                  >
                    <select
                      value={selectedAssetId}
                      onChange={(e) => {
                        setSelectedAssetId(e.target.value);
                        if (e.target.value) setCustomToolName('');
                      }}
                      className="sm:col-span-4 h-10 rounded-xl border border-slate-700 bg-slate-950 px-3 text-xs text-slate-100"
                    >
                      <option value="">-- Pilih dari Gudang Aset --</option>
                      {assets.map((a) => (
                        <option key={a.id} value={a.id}>
                          {a.nama_barang} (Stok: {a.qty || 0})
                        </option>
                      ))}
                    </select>

                    <input
                      type="text"
                      value={customToolName}
                      disabled={Boolean(selectedAssetId)}
                      onChange={(e) => setCustomToolName(e.target.value)}
                      placeholder="Atau ketik nama alat baru..."
                      className="sm:col-span-4 h-10 rounded-xl border border-slate-700 bg-slate-950 px-3 text-xs text-slate-100 disabled:opacity-50"
                    />

                    <input
                      type="number"
                      min="1"
                      value={toolQty}
                      onChange={(e) => setToolQty(e.target.value)}
                      placeholder="Qty"
                      className="sm:col-span-1 h-10 rounded-xl border border-slate-700 bg-slate-950 px-2.5 text-xs text-slate-100 text-center"
                    />

                    <input
                      type="number"
                      min="0"
                      value={toolEstCost}
                      onChange={(e) => setToolEstCost(e.target.value)}
                      placeholder="Est. Harga"
                      className="sm:col-span-2 h-10 rounded-xl border border-slate-700 bg-slate-950 px-2.5 text-xs text-slate-100"
                    />

                    <button
                      type="submit"
                      className="sm:col-span-1 h-10 rounded-xl bg-cyan-500 text-slate-950 font-bold text-xs flex items-center justify-center hover:bg-cyan-400"
                      aria-label="Tambah alat"
                    >
                      <Plus size={16} />
                    </button>
                  </form>

                  {/* List Alat */}
                  <div className="mt-4 space-y-2.5">
                    {(activeProject.tools || []).length === 0 ? (
                      <p className="text-xs text-slate-400 py-3">
                        Belum ada daftar alat untuk project ini. Pilih dari Gudang Aset atau ketik
                        nama alat baru di atas.
                      </p>
                    ) : (
                      (activeProject.tools || []).map((tool) => {
                        const status = resolveToolStatus(tool);
                        return (
                          <div
                            key={tool.id}
                            className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-slate-800 bg-slate-950/75 px-4 py-3"
                          >
                            <div className="min-w-0 flex-1">
                              <div className="flex flex-wrap items-center gap-2">
                                {status.available ? (
                                  <span className="inline-flex items-center gap-1 rounded-lg border border-emerald-500/30 bg-emerald-500/10 px-2 py-0.5 font-mono text-[11px] font-bold text-emerald-400">
                                    <CheckCircle2 size={12} />
                                    ADA DI ASET ({status.stockQty})
                                  </span>
                                ) : (
                                  <span className="inline-flex items-center gap-1 rounded-lg border border-amber-500/30 bg-amber-500/10 px-2 py-0.5 font-mono text-[11px] font-bold text-amber-400">
                                    <AlertTriangle size={12} />
                                    PERLU BELI / KURANG
                                  </span>
                                )}
                                <span className="font-display text-sm font-bold text-slate-100">
                                  {tool.name}
                                </span>
                                <span className="font-mono text-xs text-slate-400">
                                  × {tool.qtyNeeded}
                                </span>
                              </div>

                              <div className="mt-1 flex flex-wrap items-center gap-3 text-xs text-slate-400">
                                <span className="inline-flex items-center gap-1">
                                  <MapPin size={12} className="text-cyan-400" />
                                  Lokasi: {status.location}
                                </span>
                                {tool.estCost > 0 && (
                                  <span className="font-mono">
                                    Est: {formatRupiah(tool.estCost)}
                                  </span>
                                )}
                              </div>
                            </div>

                            <button
                              type="button"
                              onClick={() => handleRemoveTool(tool.id)}
                              className="flex h-8 w-8 items-center justify-center rounded-lg text-slate-400 hover:bg-rose-500/15 hover:text-rose-400"
                              aria-label="Hapus alat dari project"
                            >
                              <Trash2 size={15} />
                            </button>
                          </div>
                        );
                      })
                    )}
                  </div>
                </div>

                {/* BAGIAN 2: CHECKLIST LANGKAH KERJA */}
                <div className="rounded-3xl border border-slate-800 bg-slate-900/80 p-5 backdrop-blur-xl">
                  <h3 className="font-display text-base font-bold text-slate-50">
                    Checklist Langkah Kerja
                  </h3>

                  <form onSubmit={handleAddTask} className="mt-3 flex gap-2">
                    <input
                      type="text"
                      value={newTaskText}
                      onChange={(e) => setNewTaskText(e.target.value)}
                      placeholder="Tambah langkah kerja baru..."
                      className="flex-1 h-10 rounded-xl border border-slate-700 bg-slate-950 px-3.5 text-xs text-slate-100 focus:border-cyan-500 focus:outline-none"
                    />
                    <button
                      type="submit"
                      className="h-10 rounded-xl bg-emerald-500 px-4 text-xs font-bold text-slate-950 hover:bg-emerald-400"
                    >
                      Tambah
                    </button>
                  </form>

                  <div className="mt-4 space-y-2">
                    {(activeProject.tasks || []).length === 0 ? (
                      <p className="text-xs text-slate-400 py-2">Belum ada langkah kerja.</p>
                    ) : (
                      (activeProject.tasks || []).map((task) => (
                        <div
                          key={task.id}
                          className="flex items-center justify-between gap-3 rounded-xl border border-slate-800 bg-slate-950/75 px-3.5 py-2.5"
                        >
                          <button
                            type="button"
                            onClick={() => handleToggleTask(task.id)}
                            className="flex flex-1 items-center gap-2.5 text-left"
                          >
                            {task.done ? (
                              <CheckSquare size={17} className="shrink-0 text-emerald-400" />
                            ) : (
                              <Square size={17} className="shrink-0 text-slate-400" />
                            )}
                            <span
                              className={`text-sm ${
                                task.done ? 'line-through text-slate-500' : 'text-slate-100'
                              }`}
                            >
                              {task.text}
                            </span>
                          </button>
                          <button
                            type="button"
                            onClick={() => handleRemoveTask(task.id)}
                            className="text-slate-400 hover:text-rose-400"
                            aria-label="Hapus langkah"
                          >
                            <Trash2 size={14} />
                          </button>
                        </div>
                      ))
                    )}
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>
      </main>
    </div>
  );
};

export default Projects;
