import React, { useState } from 'react';
import {
  CheckCircle2,
  ChevronDown,
  ChevronRight,
  Circle,
  ListChecks,
  Trash2,
} from 'lucide-react';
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
  const [showCompleted, setShowCompleted] = useState(true);

  const activeTasks = tasks.filter((t) => !t.done);
  const completedTasks = tasks.filter((t) => t.done);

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

  const renderTaskRow = (task) => (
    <div
      key={task.id}
      className="flex items-center justify-between gap-3 rounded-2xl border border-slate-800/90 bg-slate-900/80 px-3.5 py-3 shadow-sm"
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
  );

  return (
    <div className="lg:rounded-3xl lg:border lg:border-slate-800 lg:bg-slate-900/80 lg:p-5 lg:backdrop-blur-xl">
      <div className="flex items-center justify-between gap-2">
        <h3 className="font-display text-sm sm:text-base font-bold text-slate-50 flex items-center gap-2">
          <ListChecks size={17} className="text-emerald-400" />
          <span>
            Langkah-Langkah ({completedTasks.length}/{tasks.length})
          </span>
        </h3>
      </div>

      <form onSubmit={handleSubmit} className="mt-2.5 flex gap-2">
        <input
          ref={inputRef}
          type="text"
          aria-label="Tambah langkah kerja baru"
          value={newTaskText}
          onChange={(e) => setNewTaskText(e.target.value)}
          placeholder="Tambah langkah kerja..."
          className="flex-1 min-w-0 h-10 rounded-xl border border-slate-700/80 bg-slate-900/80 px-3.5 text-xs text-slate-100 focus:border-cyan-500 focus:outline-none"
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
          <>
            {activeTasks.map(renderTaskRow)}

            {/* Langkah Selesai Ditaruh di Bawah (Ala Microsoft To Do) */}
            {completedTasks.length > 0 && (
              <div className="pt-2">
                <button
                  type="button"
                  onClick={() => setShowCompleted((prev) => !prev)}
                  className="inline-flex items-center gap-1.5 rounded-xl px-2 py-1.5 text-xs font-bold text-slate-400 hover:text-slate-200 transition-colors"
                >
                  {showCompleted ? <ChevronDown size={15} /> : <ChevronRight size={15} />}
                  <span>Selesai {completedTasks.length}</span>
                </button>

                {showCompleted && (
                  <div className="mt-1.5 space-y-2 opacity-85">
                    {completedTasks.map(renderTaskRow)}
                  </div>
                )}
              </div>
            )}
          </>
        )}
      </div>
    </div>
  );
};

export default ProjectTasksSection;
