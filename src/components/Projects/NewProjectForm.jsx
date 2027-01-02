import React, { useState } from 'react';
import { Calendar, CheckSquare, User, Wrench, X } from 'lucide-react';
import ProjectAiSection from './ProjectAiSection';
import { PROJECT_STATUSES, PROJECT_TYPES, formatRupiah } from './projectConstants';

const INITIAL_FORM = {
  title: '',
  type: 'Project Utama',
  status: 'Mengerjakan',
  clientName: '',
  dueDate: '',
  notes: '',
};

const NewProjectForm = ({ assets = [], onSubmit, onCancel, submitting }) => {
  const [form, setForm] = useState(INITIAL_FORM);
  const [draftTools, setDraftTools] = useState([]);
  const [draftTasks, setDraftTasks] = useState([]);

  const handleApplyAiResult = (result) => {
    setForm({
      title: result.title || '',
      type: result.type || 'Project Utama',
      status: result.status || 'Mengerjakan',
      clientName: result.clientName || '',
      dueDate: result.dueDate || '',
      notes: result.notes || '',
    });
    setDraftTools(result.tools || []);
    setDraftTasks(result.tasks || []);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!form.title.trim() || submitting) return;
    await onSubmit({
      ...form,
      tools: draftTools,
      tasks: draftTasks,
    });
    setForm(INITIAL_FORM);
    setDraftTools([]);
    setDraftTasks([]);
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-3.5">
      <h2 className="font-display text-base font-bold text-slate-50 pr-8">Tambah Project Baru</h2>

      {/* Asisten Suara & AI */}
      <ProjectAiSection assets={assets} onApplyResult={handleApplyAiResult} />

      <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-4">
        <input
          type="text"
          required
          aria-label="Nama project"
          value={form.title}
          onChange={(e) => setForm((p) => ({ ...p, title: e.target.value }))}
          placeholder="Nama project (misal: Servis ThinkPad)"
          className="sm:col-span-2 h-10 rounded-xl border border-slate-700 bg-slate-950 px-3.5 text-sm text-slate-100 focus:border-cyan-500 focus:outline-none"
        />
        <select
          aria-label="Tipe project"
          value={form.type}
          onChange={(e) => setForm((p) => ({ ...p, type: e.target.value }))}
          className="h-10 rounded-xl border border-slate-700 bg-slate-950 px-3 text-xs sm:text-sm text-slate-100 focus:border-cyan-500 focus:outline-none"
        >
          {PROJECT_TYPES.map((t) => (
            <option key={t} value={t}>
              {t}
            </option>
          ))}
        </select>
        <select
          aria-label="Status project"
          value={form.status}
          onChange={(e) => setForm((p) => ({ ...p, status: e.target.value }))}
          className="h-10 rounded-xl border border-slate-700 bg-slate-950 px-3 text-xs sm:text-sm text-slate-100 focus:border-cyan-500 focus:outline-none"
        >
          {PROJECT_STATUSES.map((s) => (
            <option key={s} value={s}>
              {s}
            </option>
          ))}
        </select>
      </div>

      {/* Field Opsional: Klien & Deadline */}
      <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
        <div className="relative">
          <User className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <input
            type="text"
            aria-label="Nama klien (opsional)"
            value={form.clientName}
            onChange={(e) => setForm((p) => ({ ...p, clientName: e.target.value }))}
            placeholder="Klien / Pemberi Job (opsional)"
            className="h-10 w-full rounded-xl border border-slate-700 bg-slate-950 pl-9 pr-3 text-xs text-slate-100 focus:border-cyan-500 focus:outline-none"
          />
        </div>

        <div className="relative flex items-center rounded-xl border border-slate-700 bg-slate-950 px-3 h-10">
          <Calendar className="h-4 w-4 text-slate-400 mr-2 shrink-0" />
          <span className="text-[11px] text-slate-400 mr-2 shrink-0">Deadline:</span>
          <input
            type="date"
            aria-label="Deadline project (opsional)"
            value={form.dueDate}
            onChange={(e) => setForm((p) => ({ ...p, dueDate: e.target.value }))}
            className="flex-1 min-w-0 bg-transparent text-xs text-slate-100 focus:outline-none"
          />
        </div>
      </div>

      <textarea
        rows={2}
        aria-label="Catatan project"
        value={form.notes}
        onChange={(e) => setForm((p) => ({ ...p, notes: e.target.value }))}
        placeholder="Catatan singkat tujuan atau keluhan (opsional)..."
        className="w-full rounded-xl border border-slate-700 bg-slate-950 p-3 text-xs sm:text-sm text-slate-100 focus:border-cyan-500 focus:outline-none"
      />

      {/* Preview Draft Alat & Langkah Kerja dari AI */}
      {(draftTools.length > 0 || draftTasks.length > 0) && (
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 rounded-2xl border border-slate-800 bg-slate-950/60 p-3.5">
          <div>
            <div className="flex items-center gap-1.5 text-xs font-bold text-cyan-400 mb-2">
              <Wrench size={13} />
              <span>Draft Alat dari AI ({draftTools.length})</span>
            </div>
            {draftTools.length === 0 ? (
              <p className="text-[11px] text-slate-500">Tidak ada alat terdeteksi.</p>
            ) : (
              <div className="space-y-1.5">
                {draftTools.map((tool, idx) => (
                  <div
                    key={`${tool.name}-${idx}`}
                    className="flex items-center justify-between gap-2 rounded-lg border border-slate-800 bg-slate-900 px-2.5 py-1.5 text-xs"
                  >
                    <div className="min-w-0 truncate text-slate-200">
                      <span className="font-semibold">{tool.name}</span>{' '}
                      <span className="font-mono text-slate-400">×{tool.qtyNeeded}</span>
                      {tool.estCost > 0 && (
                        <span className="font-mono text-emerald-400 ml-1.5">
                          ({formatRupiah(tool.estCost)})
                        </span>
                      )}
                    </div>
                    <button
                      type="button"
                      onClick={() => setDraftTools((prev) => prev.filter((_, i) => i !== idx))}
                      className="text-slate-400 hover:text-rose-400 shrink-0"
                      aria-label="Hapus draft alat"
                    >
                      <X size={13} />
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>

          <div>
            <div className="flex items-center gap-1.5 text-xs font-bold text-emerald-400 mb-2">
              <CheckSquare size={13} />
              <span>Draft Langkah Kerja dari AI ({draftTasks.length})</span>
            </div>
            {draftTasks.length === 0 ? (
              <p className="text-[11px] text-slate-500">Tidak ada langkah kerja terdeteksi.</p>
            ) : (
              <div className="space-y-1.5">
                {draftTasks.map((task, idx) => (
                  <div
                    key={`${task}-${idx}`}
                    className="flex items-center justify-between gap-2 rounded-lg border border-slate-800 bg-slate-900 px-2.5 py-1.5 text-xs"
                  >
                    <span className="min-w-0 truncate text-slate-200">
                      {idx + 1}. {task}
                    </span>
                    <button
                      type="button"
                      onClick={() => setDraftTasks((prev) => prev.filter((_, i) => i !== idx))}
                      className="text-slate-400 hover:text-rose-400 shrink-0"
                      aria-label="Hapus draft langkah"
                    >
                      <X size={13} />
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      <div className="flex justify-end gap-2 pt-1">
        <button
          type="button"
          onClick={onCancel}
          className="rounded-xl border border-slate-700 px-4 py-2 text-xs font-semibold text-slate-300 hover:bg-slate-800"
        >
          Batal
        </button>
        <button
          type="submit"
          disabled={submitting}
          className="rounded-xl bg-cyan-500 px-5 py-2 text-xs font-bold text-slate-950 hover:bg-cyan-400 disabled:opacity-50"
        >
          {submitting ? 'Menyimpan...' : 'Simpan Project'}
        </button>
      </div>
    </form>
  );
};

export default NewProjectForm;
