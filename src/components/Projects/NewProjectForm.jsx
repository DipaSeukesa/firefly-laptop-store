import React, { useState } from 'react';
import { PROJECT_TYPES } from './projectConstants';

const NewProjectForm = ({ onSubmit, onCancel, submitting }) => {
  const [form, setForm] = useState({
    title: '',
    type: 'Project Utama',
    status: 'Berjalan',
    notes: '',
  });

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!form.title.trim() || submitting) return;
    await onSubmit(form);
    setForm({ title: '', type: 'Project Utama', status: 'Berjalan', notes: '' });
  };

  return (
    <form
      onSubmit={handleSubmit}
      className="mb-6 rounded-3xl border border-cyan-500/30 bg-slate-900/85 p-5 backdrop-blur-xl space-y-4"
    >
      <h2 className="font-display text-base font-bold text-slate-50">Tambah Project Baru</h2>

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
        <input
          type="text"
          required
          aria-label="Nama project"
          value={form.title}
          onChange={(e) => setForm((p) => ({ ...p, title: e.target.value }))}
          placeholder="Nama project (misal: Servis ThinkPad / Project IoT)"
          className="sm:col-span-2 h-11 rounded-xl border border-slate-700 bg-slate-950 px-3.5 text-sm text-slate-100 focus:border-cyan-500 focus:outline-none"
        />
        <select
          aria-label="Tipe project"
          value={form.type}
          onChange={(e) => setForm((p) => ({ ...p, type: e.target.value }))}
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
        aria-label="Catatan project"
        value={form.notes}
        onChange={(e) => setForm((p) => ({ ...p, notes: e.target.value }))}
        placeholder="Catatan singkat tujuan atau klien..."
        className="w-full rounded-xl border border-slate-700 bg-slate-950 p-3 text-sm text-slate-100 focus:border-cyan-500 focus:outline-none"
      />

      <div className="flex justify-end gap-2">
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
