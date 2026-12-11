import React, { useState } from 'react';
import { motion } from 'framer-motion';
import { FileCode2, Sparkles, UploadCloud } from 'lucide-react';

interface FileUploadOverlayProps {
  onLoadSample: () => void;
  onFileAccepted: (fileName: string) => void;
}

export const FileUploadOverlay: React.FC<FileUploadOverlayProps> = ({
  onLoadSample,
  onFileAccepted,
}) => {
  const [isDragOver, setIsDragOver] = useState(false);

  const handleDrop = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setIsDragOver(false);
    const file = e.dataTransfer.files?.[0];
    if (file) onFileAccepted(file.name);
  };

  const handleFileInput = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) onFileAccepted(file.name);
  };

  return (
    <motion.div
      initial={{ opacity: 0, scale: 0.98 }}
      animate={{ opacity: 1, scale: 1 }}
      exit={{ opacity: 0, scale: 0.98 }}
      transition={{ duration: 0.22 }}
      onDragOver={(e) => {
        e.preventDefault();
        setIsDragOver(true);
      }}
      onDragLeave={() => setIsDragOver(false)}
      onDrop={handleDrop}
      className={`flex-1 flex flex-col items-center justify-center rounded-xl border border-dashed transition-colors p-8 ${
        isDragOver
          ? 'border-emerald-400 bg-emerald-500/5'
          : 'border-obsidian-border bg-obsidian-card'
      }`}
    >
      <div className="w-12 h-12 rounded-xl bg-obsidian-elevated border border-obsidian-border flex items-center justify-center mb-4">
        <UploadCloud className="w-6 h-6 text-emerald-400" />
      </div>

      <h3 className="text-base font-medium text-alabaster">
        Drop 12-Lead ECG Recording
      </h3>
      <p className="text-xs text-slate-400 mt-1.5 max-w-md text-center">
        Supports clinical exports including <span className="font-mono-tabular text-slate-300">.csv</span>,{' '}
        <span className="font-mono-tabular text-slate-300">.xml</span> (HL7 aECG),{' '}
        <span className="font-mono-tabular text-slate-300">.scp</span>, and{' '}
        <span className="font-mono-tabular text-slate-300">.edf</span>.
      </p>

      <div className="flex flex-wrap items-center justify-center gap-3 mt-6">
        <label className="cursor-pointer inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-obsidian-elevated hover:bg-[#1d2130] border border-obsidian-border text-xs font-medium text-alabaster transition-colors">
          <FileCode2 className="w-4 h-4 text-slate-300" />
          Browse Files
          <input
            type="file"
            accept=".csv,.xml,.scp,.edf,.json,.txt"
            onChange={handleFileInput}
            className="hidden"
          />
        </label>

        <button
          type="button"
          onClick={onLoadSample}
          className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-emerald-500/15 hover:bg-emerald-500/25 border border-emerald-500/40 text-xs font-medium text-emerald-300 transition-colors"
        >
          <Sparkles className="w-4 h-4" />
          Load Sample Sinus Rhythm
        </button>
      </div>
    </motion.div>
  );
};
