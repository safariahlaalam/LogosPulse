import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Plus, Trash2 } from 'lucide-react';
import {
  ClinicalOntologyItem,
  ContextEntryItem,
  OntologyDomain,
} from '../types/ecg';
import { searchClinicalOntology } from '../utils/clinicalOntology';
import { fetchAiClinicalSuggestions } from '../lib/ecgAgent';

interface ClinicalAutocompleteInputProps {
  label: string;
  placeholder: string;
  qualifierPlaceholder?: string;
  domain: OntologyDomain;
  items: ContextEntryItem[];
  onChange: (next: ContextEntryItem[]) => void;
  tone?: 'emerald' | 'amber' | 'rose' | 'sky';
}

export const ClinicalAutocompleteInput: React.FC<ClinicalAutocompleteInputProps> = ({
  label,
  placeholder,
  qualifierPlaceholder,
  domain,
  items,
  onChange,
  tone = 'emerald',
}) => {
  const [query, setQuery] = useState('');
  const [qualifier, setQualifier] = useState('');
  const [isOpen, setIsOpen] = useState(false);
  const [activeIndex, setActiveIndex] = useState(0);
  const [aiSuggestions, setAiSuggestions] = useState<ClinicalOntologyItem[]>([]);
  const containerRef = useRef<HTMLDivElement | null>(null);

  const localSuggestions = useMemo(
    () => searchClinicalOntology(query, domain, 6),
    [query, domain]
  );

  const combinedSuggestions = useMemo(() => {
    const seen = new Set(localSuggestions.map((s) => s.label.toLowerCase()));
    const extras = aiSuggestions.filter((s) => !seen.has(s.label.toLowerCase()));
    return [...localSuggestions, ...extras].slice(0, 8);
  }, [localSuggestions, aiSuggestions]);

  useEffect(() => {
    setActiveIndex(0);
  }, [query, domain]);

  useEffect(() => {
    const handleOutside = (e: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setIsOpen(false);
      }
    };
    document.addEventListener('mousedown', handleOutside);
    return () => document.removeEventListener('mousedown', handleOutside);
  }, []);

  useEffect(() => {
    const trimmed = query.trim();
    if (trimmed.length < 3) {
      setAiSuggestions([]);
      return;
    }
    const timer = window.setTimeout(() => {
      void fetchAiClinicalSuggestions(trimmed, domain).then(setAiSuggestions);
    }, 450);
    return () => window.clearTimeout(timer);
  }, [query, domain]);

  const addEntry = (
    entryLabel: string,
    meta?: { category?: string; ecgEffect?: string; defaultDoseHint?: string }
  ) => {
    const clean = entryLabel.trim();
    if (!clean) return;
    if (!items.some((i) => i.label.toLowerCase() === clean.toLowerCase())) {
      const finalQualifier = qualifier.trim() || meta?.defaultDoseHint || '';
      onChange([
        ...items,
        {
          id: `${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
          label: clean,
          category: meta?.category,
          ecgEffect: meta?.ecgEffect,
          qualifier: finalQualifier || undefined,
        },
      ]);
    }
    setQuery('');
    setQualifier('');
    setAiSuggestions([]);
    setIsOpen(false);
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      setIsOpen(true);
      setActiveIndex((prev) =>
        combinedSuggestions.length > 0 ? (prev + 1) % combinedSuggestions.length : 0
      );
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      setActiveIndex((prev) =>
        combinedSuggestions.length > 0
          ? (prev - 1 + combinedSuggestions.length) % combinedSuggestions.length
          : 0
      );
    } else if (e.key === 'Enter') {
      e.preventDefault();
      if (isOpen && combinedSuggestions[activeIndex]) {
        const picked = combinedSuggestions[activeIndex];
        addEntry(picked.label, picked);
      } else if (query.trim()) {
        addEntry(query);
      }
    } else if (e.key === 'Escape') {
      setIsOpen(false);
    }
  };

  const badgeTone = {
    emerald: 'bg-emerald-500/10 border-emerald-500/30 text-emerald-700 dark:text-emerald-200',
    amber: 'bg-amber-500/10 border-amber-500/30 text-amber-800 dark:text-amber-200',
    rose: 'bg-rose-500/10 border-rose-500/30 text-rose-700 dark:text-rose-200',
    sky: 'bg-sky-500/10 border-sky-500/30 text-sky-700 dark:text-sky-200',
  }[tone];

  return (
    <div ref={containerRef} className="relative space-y-2">
      <label className="block text-[11px] font-medium text-slate-500 dark:text-slate-400">
        {label}
      </label>

      <div className="flex gap-1.5">
        <input
          type="text"
          value={query}
          onFocus={() => setIsOpen(true)}
          onChange={(e) => {
            setQuery(e.target.value);
            setIsOpen(true);
          }}
          onKeyDown={handleKeyDown}
          placeholder={placeholder}
          className="flex-1 min-w-0 bg-obsidian-bg border border-obsidian-border rounded-lg px-2.5 py-1.5 text-xs text-alabaster placeholder:text-slate-400 dark:placeholder:text-slate-600 focus:outline-none focus:border-emerald-500"
        />

        {qualifierPlaceholder && (
          <input
            type="text"
            value={qualifier}
            onChange={(e) => setQualifier(e.target.value)}
            onKeyDown={handleKeyDown}
            placeholder={qualifierPlaceholder}
            className="w-20 bg-obsidian-bg border border-obsidian-border rounded-lg px-2 py-1.5 text-[11px] font-mono-tabular text-alabaster placeholder:text-slate-400 dark:placeholder:text-slate-600 focus:outline-none focus:border-emerald-500"
          />
        )}

        <button
          type="button"
          onClick={() => addEntry(query)}
          className="px-2 rounded-lg bg-emerald-500/15 hover:bg-emerald-500/25 border border-emerald-500/35 text-emerald-600 dark:text-emerald-300 transition-colors"
        >
          <Plus className="w-3.5 h-3.5" />
        </button>
      </div>

      {isOpen && combinedSuggestions.length > 0 && (
        <div className="absolute left-0 right-0 z-30 mt-1 max-h-48 overflow-y-auto rounded-xl bg-obsidian-card border border-obsidian-border shadow-xl divide-y divide-obsidian-border/60">
          {combinedSuggestions.map((sug, idx) => (
            <button
              key={sug.id}
              type="button"
              onMouseEnter={() => setActiveIndex(idx)}
              onClick={() => addEntry(sug.label, sug)}
              className={`w-full text-left px-3 py-2 transition-colors ${
                idx === activeIndex ? 'bg-obsidian-elevated' : 'hover:bg-obsidian-elevated/60'
              }`}
            >
              <div className="text-xs font-medium text-alabaster truncate">
                {sug.label}
              </div>
              <div className="text-[10px] text-slate-500 dark:text-slate-400 truncate mt-0.5">
                {sug.ecgEffect}
              </div>
            </button>
          ))}
        </div>
      )}

      {items.length > 0 && (
        <div className="flex flex-wrap gap-1.5 pt-0.5">
          {items.map((entry) => (
            <span
              key={entry.id}
              className={`inline-flex items-center gap-1.5 rounded-lg border px-2 py-1 text-[11px] font-medium ${badgeTone}`}
            >
              <span className="truncate max-w-[200px]">{entry.label}</span>
              {entry.qualifier && (
                <span className="font-mono-tabular text-[10px] opacity-75">
                  {entry.qualifier}
                </span>
              )}
              <button
                type="button"
                onClick={() => onChange(items.filter((i) => i.id !== entry.id))}
                className="opacity-60 hover:opacity-100"
              >
                <Trash2 className="w-3 h-3" />
              </button>
            </span>
          ))}
        </div>
      )}
    </div>
  );
};
