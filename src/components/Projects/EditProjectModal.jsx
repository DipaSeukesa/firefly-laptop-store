import React, { useState, useEffect } from 'react';
import { createPortal } from 'react-dom';
import { Calendar, User, X } from 'lucide-react';
import { PROJECT_STATUSES, PROJECT_TYPES } from './projectConstants';

const EditProjectModal = ({ isOpen, project, onSave, onClose }) => {
  const [form, setForm] = useState({
    title: '',
    type: 'Project Utama',
    status: 'Mengerjakan',
    clientName: '',
    dueDate: '',
    notes: '',
  });
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (isOpen && project) {
      setForm({
        title: project.title || '',
        type: project.type || 'Project Utama',
        status: project.status || 'Mengerjakan',
        clientName: project.client_name || '',
        dueDate: project.due_date || '',
        notes: project.notes || '',
      });
    }
  }, [isOpen, project]);

  if (!isOpen || !project || typeof document === 'undefined') return null;

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!form.title.trim() || saving) return;
    setSaving(true);
    try {
      await onSave(project.id, form);
      onClose();
    } finally {
      setSaving(false);
    }
  };

  return createPortal(
    <div
      onClick={onClose}
      className="fixed inset-0 z-[100] flex items-end sm:items-center justify-center bg-black/80 p-0 sm:p-4 backdrop-blur-md"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        role="dialog"
        aria-modal="true"
        aria-label="Edit Project"
        className="w-full max-w-xl rounded-t-3xl sm:rounded-3xl border border-slate-800 bg-slate-900 p-4 sm:p-6 shadow-2xl max-h-[92vh] overflow-y-auto relative"
      >
        <button
          type="button"
          onClick={onClose}
          aria-label="Tutup"
          className="absolute right-4 top-4 rounded-full bg-slate-800 p-2 text-slate-300 hover:bg-slate-700"
        >
          <X size={16} />
        </button>

        <form onSubmit={handleSubmit} className="space-y-3.5">
          <h2 className="font-display text-base font-bold text-slate-50 pr-8">Edit Project</h2>

          <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
            <input
              type="text"
              required
              aria-label="Nama project"
              value={form.title}
              onChange={(e) => setForm((p) => ({ ...p, title: e.target.value }))}
              placeholder="Nama project..."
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
            rows={3}
            aria-label="Catatan project"
            value={form.notes}
            onChange={(e) => setForm((p) => ({ ...p, notes: e.target.value }))}
            placeholder="Catatan singkat tujuan atau keluhan (opsional)..."
            className="w-full rounded-xl border border-slate-700 bg-slate-950 p-3 text-xs sm:text-sm text-slate-100 focus:border-cyan-500 focus:outline-none"
          />

          <div className="flex justify-end gap-2 pt-1">
            <button
              type="button"
              onClick={onClose}
              className="rounded-xl border border-slate-700 px-4 py-2 text-xs font-semibold text-slate-300 hover:bg-slate-800"
            >
              Batal
            </button>
            <button
              type="submit"
              disabled={saving}
              className="rounded-xl bg-cyan-500 px-5 py-2 text-xs font-bold text-slate-950 hover:bg-cyan-400 disabled:opacity-50"
            >
              {saving ? 'Menyimpan...' : 'Simpan Perubahan'}
            </button>
          </div>
        </form>
      </div>
    </div>,
    document.body
  );
};

export default EditProjectModal;
