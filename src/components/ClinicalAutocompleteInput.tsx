import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Plus, Sparkles, Trash2 } from 'lucide-react';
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
  const [isAiSuggesting, setIsAiSuggesting] = useState(false);

  const containerRef = useRef<HTMLDivElement | null>(null);

  const localSuggestions = useMemo(
    () => searchClinicalOntology(query, domain, 8),
    [query, domain]
  );

  // Merge local ontology matches + AI-expanded medical suggestions (deduplicated)
  const combinedSuggestions = useMemo(() => {
    const seen = new Set(localSuggestions.map((s) => s.label.toLowerCase()));
    const extras = aiSuggestions.filter((s) => !seen.has(s.label.toLowerCase()));
    return [...localSuggestions, ...extras].slice(0, 10);
  }, [localSuggestions, aiSuggestions]);

  useEffect(() => {
    setActiveIndex(0);
  }, [query, domain]);

  // Close dropdown on outside click
  useEffect(() => {
    const handleOutside = (e: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setIsOpen(false);
      }
    };
    document.addEventListener('mousedown', handleOutside);
    return () => document.removeEventListener('mousedown', handleOutside);
  }, []);

  // Debounced AI autotype enhancement when user types >= 3 characters
  useEffect(() => {
    const trimmed = query.trim();
    if (trimmed.length < 3) {
      setAiSuggestions([]);
      return;
    }

    const timer = window.setTimeout(() => {
      setIsAiSuggesting(true);
      void fetchAiClinicalSuggestions(trimmed, domain)
        .then((res) => {
          setAiSuggestions(res);
        })
        .finally(() => {
          setIsAiSuggesting(false);
        });
    }, 450);

    return () => window.clearTimeout(timer);
  }, [query, domain]);

  const addEntry = (
    entryLabel: string,
    meta?: { category?: string; ecgEffect?: string; defaultDoseHint?: string }
  ) => {
    const clean = entryLabel.trim();
    if (!clean) return;

    const exists = items.some((i) => i.label.toLowerCase() === clean.toLowerCase());
    if (!exists) {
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

  const removeEntry = (id: string) => {
    onChange(items.filter((i) => i.id !== id));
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
    emerald: 'bg-emerald-500/12 border-emerald-500/35 text-emerald-200',
    amber: 'bg-amber-500/12 border-amber-500/35 text-amber-200',
    rose: 'bg-rose-500/12 border-rose-500/35 text-rose-200',
    sky: 'bg-sky-500/12 border-sky-500/35 text-sky-200',
  }[tone];

  return (
    <div ref={containerRef} className="relative space-y-2">
      <div className="flex items-center justify-between">
        <label className="text-[10px] font-medium uppercase tracking-wider text-slate-400">
          {label}
        </label>
        <span className="inline-flex items-center gap-1 text-[9px] font-mono-tabular text-emerald-400/80">
          <Sparkles className="w-2.5 h-2.5" />
          {isAiSuggesting ? 'AI indexing...' : 'AI Autotype'}
        </span>
      </div>

      {/* Autotyping Input Row */}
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
          className="flex-1 min-w-0 bg-obsidian-bg border border-obsidian-border rounded-lg px-2.5 py-1.5 text-xs text-alabaster placeholder:text-slate-600 focus:outline-none focus:border-emerald-500/60"
        />

        {qualifierPlaceholder && (
          <input
            type="text"
            value={qualifier}
            onChange={(e) => setQualifier(e.target.value)}
            onKeyDown={handleKeyDown}
            placeholder={qualifierPlaceholder}
            className="w-24 bg-obsidian-bg border border-obsidian-border rounded-lg px-2 py-1.5 text-[11px] font-mono-tabular text-alabaster placeholder:text-slate-600 focus:outline-none focus:border-emerald-500/60"
          />
        )}

        <button
          type="button"
          onClick={() => addEntry(query)}
          title="Add Factor"
          className="px-2.5 rounded-lg bg-emerald-500/15 hover:bg-emerald-500/25 border border-emerald-500/40 text-emerald-300 transition-colors"
        >
          <Plus className="w-3.5 h-3.5" />
        </button>
      </div>

      {/* Autocomplete Popup Menu */}
      {isOpen && combinedSuggestions.length > 0 && (
        <div className="absolute left-0 right-0 z-30 mt-1 max-h-56 overflow-y-auto rounded-xl bg-[#0D1017] border border-obsidian-border shadow-2xl divide-y divide-obsidian-border/60">
          {combinedSuggestions.map((sug, idx) => {
            const isHighlighted = idx === activeIndex;
            return (
              <button
                key={sug.id}
                type="button"
                onMouseEnter={() => setActiveIndex(idx)}
                onClick={() => addEntry(sug.label, sug)}
                className={`w-full text-left px-3 py-2 transition-colors ${
                  isHighlighted ? 'bg-obsidian-elevated' : 'hover:bg-obsidian-elevated/60'
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-medium text-alabaster leading-snug">
                    {sug.label}
                  </span>
                  <span className="shrink-0 text-[9px] font-mono-tabular px-1.5 py-0.5 rounded bg-obsidian-bg border border-obsidian-border text-slate-400">
                    {sug.category}
                  </span>
                </div>
                <p className="text-[10px] text-emerald-400/90 mt-0.5 leading-snug">
                  ECG impact: {sug.ecgEffect}
                </p>
              </button>
            );
          })}
        </div>
      )}

      {/* Selected Clinical Factors List */}
      {items.length > 0 && (
        <div className="space-y-1.5 pt-0.5">
          {items.map((entry) => (
            <div
              key={entry.id}
              className={`rounded-lg border px-2.5 py-1.5 flex items-start justify-between gap-2 ${badgeTone}`}
            >
              <div className="min-w-0">
                <div className="text-[11px] font-medium leading-snug">
                  {entry.label}
                  {entry.qualifier && (
                    <span className="ml-1.5 font-mono-tabular text-[10px] opacity-80">
                      [{entry.qualifier}]
                    </span>
                  )}
                </div>
                {entry.ecgEffect && (
                  <div className="text-[10px] opacity-75 leading-tight mt-0.5">
                    {entry.ecgEffect}
                  </div>
                )}
              </div>
              <button
                type="button"
                onClick={() => removeEntry(entry.id)}
                className="text-slate-400 hover:text-rose-300 shrink-0 mt-0.5"
                title="Remove factor"
              >
                <Trash2 className="w-3 h-3" />
              </button>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};
