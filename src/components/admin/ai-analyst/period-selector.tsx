"use client";

import { useState, useRef, useEffect } from "react";
import { Calendar, ChevronDown, Check, Clock, Sparkles } from "lucide-react";

interface PeriodOption {
  days: number;
  label: string;
  hint: string;
  badge?: string;
}

const PERIOD_OPTIONS: PeriodOption[] = [
  { days: 7, label: "7 days", hint: "Past week", badge: "Short-term" },
  { days: 14, label: "14 days", hint: "Past 2 weeks" },
  { days: 30, label: "30 days", hint: "Past month", badge: "Default" },
  { days: 60, label: "60 days", hint: "Past 2 months" },
  { days: 90, label: "90 days", hint: "Full quarter", badge: "Quarterly" },
];

interface PeriodSelectorProps {
  value: number;
  onChange: (days: number) => void;
  disabled?: boolean;
  className?: string;
}

export function PeriodSelector({
  value,
  onChange,
  disabled = false,
  className = "",
}: PeriodSelectorProps) {
  const [isOpen, setIsOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);

  const selectedOption =
    PERIOD_OPTIONS.find((opt) => opt.days === value) || PERIOD_OPTIONS[2];

  // Close when clicking outside
  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (
        containerRef.current &&
        !containerRef.current.contains(event.target as Node)
      ) {
        setIsOpen(false);
      }
    }

    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") {
        setIsOpen(false);
      }
    }

    if (isOpen) {
      document.addEventListener("mousedown", handleClickOutside);
      document.addEventListener("keydown", handleKeyDown);
    }

    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [isOpen]);

  return (
    <div className={`relative inline-block ${className}`} ref={containerRef}>
      {/* Trigger Button */}
      <button
        type="button"
        disabled={disabled}
        onClick={() => setIsOpen((prev) => !prev)}
        aria-haspopup="listbox"
        aria-expanded={isOpen}
        className={`group h-9 px-3 w-full sm:w-auto rounded-xl border bg-white dark:bg-zinc-900 hover:bg-slate-50 dark:hover:bg-zinc-800/80 text-xs sm:text-sm font-medium text-slate-900 dark:text-zinc-100 transition-all duration-200 flex items-center justify-between sm:justify-start gap-2 select-none shadow-xs hover:shadow-sm focus:outline-none focus:ring-2 focus:ring-violet-500/25 disabled:opacity-50 disabled:pointer-events-none ${
          isOpen
            ? "border-violet-500/60 ring-2 ring-violet-500/25 bg-slate-50 dark:bg-zinc-800"
            : "border-slate-200 dark:border-zinc-800 hover:border-violet-500/40"
        }`}
      >
        <div className="flex items-center gap-1.5">
          <div className="p-0.5 rounded-md bg-violet-500/10 text-violet-600 dark:text-violet-400">
            <Calendar className="size-3.5" />
          </div>
          <span className="font-semibold tracking-tight">{selectedOption.label}</span>
        </div>

        <ChevronDown
          className={`size-3.5 text-slate-400 dark:text-zinc-500 transition-transform duration-200 ${
            isOpen ? "rotate-180 text-violet-600 dark:text-violet-400" : "group-hover:text-slate-700 dark:group-hover:text-zinc-300"
          }`}
        />
      </button>

      {/* Popover Dropdown Menu */}
      {isOpen && (
        <div
          role="listbox"
          className="absolute left-0 top-full mt-1.5 z-50 min-w-[210px] w-full sm:w-56 p-1.5 rounded-2xl bg-white dark:bg-zinc-900 border border-slate-200 dark:border-zinc-800 shadow-xl shadow-slate-900/10 dark:shadow-black/50 ring-1 ring-black/5 dark:ring-white/10 animate-in fade-in-0 zoom-in-95 slide-in-from-top-1 duration-150 origin-top overflow-hidden"
        >
          {/* Header */}
          <div className="flex items-center justify-between px-2.5 py-1.5 mb-1 border-b border-slate-100 dark:border-zinc-800">
            <div className="flex items-center gap-1.5">
              <Clock className="size-3 text-violet-500" />
              <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 dark:text-zinc-400">
                Time Window
              </span>
            </div>
            <span className="text-[9px] font-semibold text-violet-600 dark:text-violet-400 bg-violet-500/10 dark:bg-violet-500/20 px-1.5 py-0.5 rounded-full flex items-center gap-1">
              <Sparkles className="size-2.5" /> AI Scope
            </span>
          </div>

          {/* Options List */}
          <div className="space-y-0.5">
            {PERIOD_OPTIONS.map((opt) => {
              const isSelected = opt.days === value;
              return (
                <button
                  key={opt.days}
                  type="button"
                  role="option"
                  aria-selected={isSelected}
                  onClick={() => {
                    onChange(opt.days);
                    setIsOpen(false);
                  }}
                  className={`w-full flex items-center justify-between px-2.5 py-2 rounded-xl text-left transition-all duration-150 cursor-pointer ${
                    isSelected
                      ? "bg-violet-500/10 dark:bg-violet-500/20 text-violet-700 dark:text-violet-300 font-semibold ring-1 ring-violet-500/30"
                      : "text-slate-700 dark:text-zinc-300 hover:bg-slate-100 dark:hover:bg-zinc-800 hover:text-slate-900 dark:hover:text-white font-medium"
                  }`}
                >
                  <div className="space-y-0.5">
                    <div className="flex items-center gap-1.5">
                      <span className="text-xs sm:text-sm">{opt.label}</span>
                      {opt.badge && (
                        <span
                          className={`text-[9px] px-1.5 py-0.5 rounded-md font-medium tracking-tight ${
                            isSelected
                              ? "bg-violet-500/20 text-violet-700 dark:text-violet-300"
                              : "bg-slate-100 dark:bg-zinc-800 text-slate-500 dark:text-zinc-400"
                          }`}
                        >
                          {opt.badge}
                        </span>
                      )}
                    </div>
                    <span className="text-[10px] font-normal text-slate-400 dark:text-zinc-400 block">
                      {opt.hint}
                    </span>
                  </div>

                  {isSelected && (
                    <div className="size-5 rounded-full bg-violet-500/20 text-violet-600 dark:text-violet-400 flex items-center justify-center shrink-0 ml-2">
                      <Check className="size-3 stroke-[2.5]" />
                    </div>
                  )}
                </button>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}
