import React, { useState } from 'react';
import { CheckCircle2, Circle, ListChecks, Trash2 } from 'lucide-react';
import IconHint from '../IconHint';

const ProjectTasksSection = ({
  tasks = [],
  onAddTask,
  onToggleTask,
  onRemoveTask,
  inputRef,
}) => {
  const [newTaskText, setNewTaskText] = useState('');
  const [saving, setSaving] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!newTaskText.trim() || saving) return;
    setSaving(true);
    try {
      await onAddTask(newTaskText);
      setNewTaskText('');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="rounded-3xl border border-slate-800 bg-slate-900/80 p-4 sm:p-5 backdrop-blur-xl">
      <h3 className="font-display text-sm sm:text-base font-bold text-slate-50 flex items-center gap-2">
        <ListChecks size={17} className="text-emerald-400" />
        Langkah-Langkah ({tasks.filter((t) => t.done).length}/{tasks.length})
      </h3>

      <form onSubmit={handleSubmit} className="mt-3 flex gap-2">
        <input
          ref={inputRef}
          type="text"
          aria-label="Tambah langkah kerja baru"
          value={newTaskText}
          onChange={(e) => setNewTaskText(e.target.value)}
          placeholder="Tambah langkah kerja..."
          className="flex-1 min-w-0 h-10 rounded-xl border border-slate-700 bg-slate-950 px-3.5 text-xs text-slate-100 focus:border-cyan-500 focus:outline-none"
        />
        <button
          type="submit"
          disabled={saving}
          className="h-10 shrink-0 rounded-xl bg-emerald-500 px-4 text-xs font-bold text-slate-950 hover:bg-emerald-400 disabled:opacity-50"
        >
          {saving ? '...' : 'Tambah'}
        </button>
      </form>

      <div className="mt-3 space-y-2">
        {tasks.length === 0 ? (
          <p className="text-xs text-slate-400 py-2">Belum ada langkah kerja.</p>
        ) : (
          tasks.map((task) => (
            <div
              key={task.id}
              className="flex items-center justify-between gap-3 rounded-2xl border border-slate-800 bg-slate-950/80 px-3.5 py-3"
            >
              <button
                type="button"
                onClick={() => onToggleTask(task.id, task.done)}
                className="flex flex-1 min-w-0 items-center gap-3 text-left"
              >
                {task.done ? (
                  <CheckCircle2 size={20} className="shrink-0 text-emerald-400" />
                ) : (
                  <Circle size={20} className="shrink-0 text-slate-400" />
                )}
                <span
                  className={`text-sm break-words ${
                    task.done ? 'line-through text-slate-500' : 'text-slate-100'
                  }`}
                >
                  {task.text}
                </span>
              </button>

              <IconHint title="Hapus Langkah" description="Hapus langkah kerja ini" align="right">
                <button
                  type="button"
                  onClick={() => onRemoveTask(task.id)}
                  className="text-slate-400 hover:text-rose-400 p-1.5 shrink-0"
                  aria-label="Hapus langkah"
                >
                  <Trash2 size={14} />
                </button>
              </IconHint>
            </div>
          ))
        )}
      </div>
    </div>
  );
};

export default ProjectTasksSection;
