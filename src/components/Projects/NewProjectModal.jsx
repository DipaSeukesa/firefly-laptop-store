import React from 'react';
import { createPortal } from 'react-dom';
import { X } from 'lucide-react';
import NewProjectForm from './NewProjectForm';

const NewProjectModal = ({ isOpen, assets, submitting, onSubmit, onClose }) => {
  if (!isOpen || typeof document === 'undefined') return null;

  return createPortal(
    <div
      onClick={onClose}
      className="fixed inset-0 z-[100] flex items-end sm:items-center justify-center bg-black/80 p-0 sm:p-4 backdrop-blur-md"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        role="dialog"
        aria-modal="true"
        aria-label="Buat Project Baru"
        className="w-full max-w-2xl rounded-t-3xl sm:rounded-3xl border border-slate-800 bg-slate-900 p-4 sm:p-6 shadow-2xl max-h-[92vh] overflow-y-auto relative"
      >
        <button
          type="button"
          onClick={onClose}
          aria-label="Tutup"
          className="absolute right-4 top-4 rounded-full bg-slate-800 p-2 text-slate-300 hover:bg-slate-700"
        >
          <X size={16} />
        </button>

        <NewProjectForm
          assets={assets}
          submitting={submitting}
          onSubmit={onSubmit}
          onCancel={onClose}
        />
      </div>
    </div>,
    document.body
  );
};

export default NewProjectModal;
