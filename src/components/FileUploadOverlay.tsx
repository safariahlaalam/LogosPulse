import React, { useState } from 'react';
import { motion } from 'framer-motion';
import { AlertCircle, FileCode2, Loader2, Sparkles, UploadCloud } from 'lucide-react';
import { ParsedEcgRecording } from '../types/ecg';
import { parseEcgFile } from '../utils/ecgFileParser';

interface FileUploadOverlayProps {
  onLoadSample: () => void;
  onRecordingParsed: (recording: ParsedEcgRecording) => void;
}

export const FileUploadOverlay: React.FC<FileUploadOverlayProps> = ({
  onLoadSample,
  onRecordingParsed,
}) => {
  const [isDragOver, setIsDragOver] = useState(false);
  const [isParsing, setIsParsing] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const processFile = async (file: File) => {
    setError(null);
    setIsParsing(true);
    try {
      const recording = await parseEcgFile(file);
      onRecordingParsed(recording);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : 'Unable to parse ECG file. Please try an HL7 aECG, GE MUSE XML, or CSV export.'
      );
    } finally {
      setIsParsing(false);
    }
  };

  const handleDrop = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setIsDragOver(false);
    const file = e.dataTransfer.files?.[0];
    if (file) void processFile(file);
  };

  const handleFileInput = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) void processFile(file);
  };

  return (
    <motion.div
      initial={{ opacity: 0, scale: 0.99 }}
      animate={{ opacity: 1, scale: 1 }}
      exit={{ opacity: 0, scale: 0.99 }}
      transition={{ duration: 0.2 }}
      onDragOver={(e) => {
        e.preventDefault();
        setIsDragOver(true);
      }}
      onDragLeave={() => setIsDragOver(false)}
      onDrop={handleDrop}
      className={`flex-1 flex flex-col items-center justify-center rounded-2xl border-2 border-dashed transition-all p-10 ${
        isDragOver
          ? 'border-emerald-500 bg-emerald-500/5'
          : 'border-obsidian-border bg-obsidian-card'
      }`}
    >
      <div className="w-14 h-14 rounded-2xl bg-obsidian-elevated border border-obsidian-border flex items-center justify-center mb-5 shadow-sm">
        {isParsing ? (
          <Loader2 className="w-6 h-6 text-emerald-500 animate-spin" />
        ) : (
          <UploadCloud className="w-6 h-6 text-emerald-500" />
        )}
      </div>

      <h3 className="text-base font-semibold text-alabaster">
        {isParsing ? 'Analyzing ECG Waveform...' : 'Upload ECG Recording'}
      </h3>
      <p className="text-xs text-slate-500 dark:text-slate-400 mt-1.5 max-w-sm text-center">
        HL7 aECG / GE MUSE <span className="font-mono-tabular">.xml</span>,{' '}
        <span className="font-mono-tabular">.csv</span>, or{' '}
        <span className="font-mono-tabular">.json</span>
      </p>

      {error && (
        <div className="mt-4 max-w-md flex items-start gap-2 rounded-xl bg-rose-500/10 border border-rose-500/30 px-3.5 py-2.5 text-xs text-rose-600 dark:text-rose-300">
          <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
          <span>{error}</span>
        </div>
      )}

      <div className="flex flex-wrap items-center justify-center gap-3 mt-6">
        <label className="cursor-pointer inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-emerald-500 hover:bg-emerald-600 text-white text-xs font-semibold transition-colors shadow-sm">
          <FileCode2 className="w-4 h-4" />
          Choose ECG File
          <input
            type="file"
            accept=".xml,.csv,.json,.txt"
            onChange={handleFileInput}
            className="hidden"
          />
        </label>

        <button
          type="button"
          onClick={onLoadSample}
          className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-obsidian-elevated hover:bg-obsidian-border/60 border border-obsidian-border text-xs font-medium text-alabaster transition-colors"
        >
          <Sparkles className="w-4 h-4 text-emerald-500" />
          Sample Sinus
        </button>
      </div>
    </motion.div>
  );
};
