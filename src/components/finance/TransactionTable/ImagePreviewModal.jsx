import React from 'react';
import { X } from 'lucide-react';

const ImagePreviewModal = ({ previewImage, onClose }) => {
  if (!previewImage) return null;

  return (
    <div
      onClick={onClose}
      className="fixed inset-0 z-[95] flex items-center justify-center bg-black/90 p-4 backdrop-blur-md"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="relative max-w-4xl w-full flex flex-col items-center gap-3"
      >
        <button
          type="button"
          onClick={onClose}
          aria-label="Tutup foto"
          className="self-end flex h-10 w-10 items-center justify-center rounded-full bg-slate-900 border border-slate-700 text-slate-200 hover:border-cyan-400"
        >
          <X size={18} />
        </button>
        <img
          src={previewImage.url}
          alt={previewImage.title}
          className="max-h-[80vh] w-auto max-w-full rounded-2xl border border-slate-700 object-contain shadow-2xl"
        />
        <div className="text-center">
          <p className="font-display text-sm font-bold text-slate-100">{previewImage.title}</p>
          {previewImage.timeLabel && (
            <p className="font-mono text-xs text-slate-400 mt-0.5">{previewImage.timeLabel}</p>
          )}
        </div>
      </div>
    </div>
  );
};

export default ImagePreviewModal;
