"use client";

import React, {
  forwardRef,
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import { AnimatePresence, motion } from "framer-motion";
import {
  CalendarDays,
  Check,
  ChevronLeft,
  ChevronRight,
  X,
} from "lucide-react";
import { cn } from "@/lib/utils";

export interface DateRange {
  start: Date | null;
  end: Date | null;
}

export interface DatePickerPreset {
  id: string;
  label: string;
  getRange: (today: Date) => { start: Date; end: Date };
}

export interface DatePickerCompactProps {
  /** Initial selected range. Defaults to the last 5 days. */
  defaultRange?: DateRange;
  /** Controlled range sync when parent inputs change. */
  controlledRange?: DateRange;
  /** First day of the week: 0 = Sunday, 1 = Monday. */
  weekStartsOn?: 0 | 1;
  /** Custom quick-range presets. */
  presets?: DatePickerPreset[];
  /** Optional set of holiday ISO strings (YYYY-MM-DD) to highlight. */
  holidays?: Set<string>;
  /** Called when the user presses Apply. */
  onApply?: (range: { start: Date; end: Date }) => void;
  /** Called when the user presses Clear. */
  onClear?: () => void;
  className?: string;
}

const MONTHS = [
  "Janeiro",
  "Fevereiro",
  "Março",
  "Abril",
  "Maio",
  "Junho",
  "Julho",
  "Agosto",
  "Setembro",
  "Outubro",
  "Novembro",
  "Dezembro",
];

const WEEKDAYS = ["Dom", "Seg", "Ter", "Qua", "Qui", "Sex", "Sáb"];

export const startOfDay = (d: Date) =>
  new Date(d.getFullYear(), d.getMonth(), d.getDate());

export const addDays = (d: Date, n: number) =>
  new Date(d.getFullYear(), d.getMonth(), d.getDate() + n);

export const sameDay = (a: Date | null, b: Date | null) =>
  !!a && !!b && a.getTime() === b.getTime();

export const dateToISO = (d: Date) => {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${y}-${m}-${day}`;
};

export const isoToDate = (iso?: string | null): Date | null => {
  if (!iso || !/^\d{4}-\d{2}-\d{2}$/.test(iso.trim())) return null;
  const [y, m, d] = iso.trim().split("-").map(Number);
  const dt = new Date(y, m - 1, d);
  if (
    Number.isNaN(dt.getTime()) ||
    dt.getFullYear() !== y ||
    dt.getMonth() !== m - 1 ||
    dt.getDate() !== d
  ) {
    return null;
  }
  return dt;
};

export const formatISOToBR = (iso?: string | null) => {
  if (!iso || !/^\d{4}-\d{2}-\d{2}$/.test(iso.trim())) return "";
  const [y, m, d] = iso.trim().split("-");
  return `${d}/${m}/${y}`;
};

export const formatDateToBR = (d: Date | null) => {
  if (!d) return "";
  return formatISOToBR(dateToISO(d));
};

/** Aplica máscara DD/MM/AAAA conforme o usuário digita os números */
export const maskDateBR = (raw: string) => {
  const digits = raw.replace(/\D/g, "").slice(0, 8);
  if (digits.length <= 2) return digits;
  if (digits.length <= 4) return `${digits.slice(0, 2)}/${digits.slice(2)}`;
  return `${digits.slice(0, 2)}/${digits.slice(2, 4)}/${digits.slice(4)}`;
};

/**
 * Converte texto digitado (DD/MM/AAAA ou DD/MM quando allowShortYear=true)
 * em um objeto Date válido (rejeitando datas inexistentes como 31/02).
 */
export const parseBRInputToDate = (
  text: string,
  allowShortYear = false
): Date | null => {
  const digits = text.replace(/\D/g, "");
  let day: number;
  let month: number;
  let year: number;

  if (digits.length === 8) {
    day = Number(digits.slice(0, 2));
    month = Number(digits.slice(2, 4));
    year = Number(digits.slice(4, 8));
  } else if (allowShortYear && digits.length === 4) {
    day = Number(digits.slice(0, 2));
    month = Number(digits.slice(2, 4));
    year = new Date().getFullYear();
  } else {
    return null;
  }

  if (
    year < 1900 ||
    year > 2100 ||
    month < 1 ||
    month > 12 ||
    day < 1 ||
    day > 31
  ) {
    return null;
  }

  const dt = new Date(year, month - 1, day);
  if (
    dt.getFullYear() !== year ||
    dt.getMonth() !== month - 1 ||
    dt.getDate() !== day
  ) {
    return null;
  }
  return dt;
};

const fmt = (d: Date, withYear = false) =>
  d.toLocaleDateString("pt-BR", {
    day: "2-digit",
    month: "short",
    ...(withYear ? { year: "numeric" } : {}),
  });

const diffDays = (a: Date, b: Date) =>
  Math.round((b.getTime() - a.getTime()) / 86_400_000);

const DEFAULT_PRESETS: DatePickerPreset[] = [
  {
    id: "today",
    label: "Hoje",
    getRange: (today) => ({ start: today, end: today }),
  },
  {
    id: "last7",
    label: "Últimos 7 dias",
    getRange: (today) => ({ start: addDays(today, -6), end: today }),
  },
  {
    id: "month",
    label: "Este mês",
    getRange: (today) => ({
      start: new Date(today.getFullYear(), today.getMonth(), 1),
      end: new Date(today.getFullYear(), today.getMonth() + 1, 0),
    }),
  },
];

export function DatePickerCompact({
  defaultRange,
  weekStartsOn = 0,
  presets = DEFAULT_PRESETS,
  holidays,
  onApply,
  onClear,
  className,
}: DatePickerCompactProps) {
  const today = useMemo(() => startOfDay(new Date()), []);
  const [range, setRange] = useState<DateRange>(
    () => defaultRange ?? { start: addDays(today, -4), end: today }
  );
  const [view, setView] = useState(() => {
    const base = defaultRange?.start ?? defaultRange?.end ?? today;
    return new Date(base.getFullYear(), base.getMonth(), 1);
  });
  const [direction, setDirection] = useState(0);
  const [hover, setHover] = useState<Date | null>(null);
  const [focused, setFocused] = useState<Date>(
    () => range.end ?? range.start ?? today
  );
  const [applied, setApplied] = useState(false);
  const gridRef = useRef<HTMLDivElement>(null);
  const shouldFocus = useRef(false);
  const timer = useRef<number | undefined>(undefined);

  useEffect(() => () => window.clearTimeout(timer.current), []);

  const weekdays = useMemo(
    () => [
      ...WEEKDAYS.slice(weekStartsOn),
      ...WEEKDAYS.slice(0, weekStartsOn),
    ],
    [weekStartsOn]
  );

  const days = useMemo(() => {
    const offset = (view.getDay() - weekStartsOn + 7) % 7;
    const first = addDays(view, -offset);
    return Array.from({ length: 42 }, (_, i) => addDays(first, i));
  }, [view, weekStartsOn]);

  useEffect(() => {
    if (!shouldFocus.current) return;
    shouldFocus.current = false;
    const el = gridRef.current?.querySelector<HTMLButtonElement>(
      `[data-view="${view.getFullYear()}-${view.getMonth()}"] [data-day="${focused.getTime()}"]`
    );
    el?.focus();
  }, [focused, view]);

  const goMonth = (delta: number) => {
    setDirection(delta);
    setView((v) => new Date(v.getFullYear(), v.getMonth() + delta, 1));
  };

  const showDate = (d: Date) => {
    if (
      d.getMonth() !== view.getMonth() ||
      d.getFullYear() !== view.getFullYear()
    ) {
      const delta =
        (d.getFullYear() - view.getFullYear()) * 12 +
        d.getMonth() -
        view.getMonth();
      setDirection(Math.sign(delta));
      setView(new Date(d.getFullYear(), d.getMonth(), 1));
    }
  };

  const select = (d: Date) => {
    setApplied(false);
    setFocused(d);
    if (!range.start || range.end) {
      setRange({ start: d, end: null });
    } else if (d < range.start) {
      setRange({ start: d, end: range.start });
    } else {
      setRange({ start: range.start, end: d });
    }
    showDate(d);
  };

  const applyPreset = (preset: DatePickerPreset) => {
    const r = preset.getRange(today);
    setRange(r);
    setApplied(false);
    setFocused(r.end);
    showDate(r.start);
  };

  const triggerApply = (r: DateRange = range) => {
    if (!r.start || !r.end) return;
    const ordered =
      r.end < r.start
        ? { start: r.end, end: r.start }
        : { start: r.start, end: r.end };
    setRange(ordered);
    onApply?.(ordered);
    setApplied(true);
    window.clearTimeout(timer.current);
    timer.current = window.setTimeout(() => setApplied(false), 1400);
  };

  const activePresetId = presets.find((p) => {
    const r = p.getRange(today);
    return sameDay(r.start, range.start) && sameDay(r.end, range.end);
  })?.id;

  const previewEnd = range.start && !range.end && hover ? hover : range.end;
  const lo =
    range.start && previewEnd
      ? previewEnd < range.start
        ? previewEnd
        : range.start
      : range.start;
  const hi =
    range.start && previewEnd
      ? previewEnd < range.start
        ? range.start
        : previewEnd
      : range.start;
  const isPreview = !!(range.start && !range.end && hover);

  const onKeyDown = (e: React.KeyboardEvent) => {
    const moves: Record<string, number> = {
      ArrowLeft: -1,
      ArrowRight: 1,
      ArrowUp: -7,
      ArrowDown: 7,
    };
    let next: Date | null = null;
    if (e.key in moves) next = addDays(focused, moves[e.key]);
    else if (e.key === "PageUp")
      next = new Date(
        focused.getFullYear(),
        focused.getMonth() - 1,
        focused.getDate()
      );
    else if (e.key === "PageDown")
      next = new Date(
        focused.getFullYear(),
        focused.getMonth() + 1,
        focused.getDate()
      );
    else if (e.key === "Home")
      next = addDays(focused, -((focused.getDay() - weekStartsOn + 7) % 7));
    else if (e.key === "End")
      next = addDays(
        focused,
        6 - ((focused.getDay() - weekStartsOn + 7) % 7)
      );
    if (!next) return;
    e.preventDefault();
    shouldFocus.current = true;
    setFocused(next);
    if (range.start && !range.end) setHover(next);
    showDate(next);
  };

  const count =
    range.start && range.end
      ? Math.abs(diffDays(range.start, range.end)) + 1
      : range.start
      ? 1
      : 0;
  const focusInView = days.some(
    (d) => sameDay(d, focused) && d.getMonth() === view.getMonth()
  );

  return (
    <div
      className={cn(
        "w-full max-w-sm rounded-3xl border border-zinc-200/80 bg-white p-5 shadow-[0_1px_2px_rgba(0,0,0,0.04),0_12px_32px_-12px_rgba(0,0,0,0.16)]",
        className
      )}
    >
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2.5">
          <div className="grid h-9 w-9 place-items-center rounded-xl border border-zinc-200 bg-zinc-50">
            <CalendarDays className="h-4 w-4 text-zinc-700" />
          </div>
          <div className="relative h-6 w-44 overflow-hidden">
            <AnimatePresence mode="popLayout" initial={false} custom={direction}>
              <motion.h3
                key={`${view.getFullYear()}-${view.getMonth()}`}
                custom={direction}
                variants={{
                  enter: (d: number) => ({ y: d >= 0 ? 14 : -14, opacity: 0 }),
                  center: { y: 0, opacity: 1 },
                  exit: (d: number) => ({ y: d >= 0 ? -14 : 14, opacity: 0 }),
                }}
                initial="enter"
                animate="center"
                exit="exit"
                transition={{ type: "spring", stiffness: 420, damping: 34 }}
                className="absolute inset-0 text-base font-semibold tracking-tight text-zinc-900"
                aria-live="polite"
              >
                {MONTHS[view.getMonth()]}{" "}
                <span className="font-normal text-zinc-400">
                  {view.getFullYear()}
                </span>
              </motion.h3>
            </AnimatePresence>
          </div>
        </div>
        <div className="flex items-center gap-1">
          <button
            type="button"
            aria-label="Mês anterior"
            onMouseDown={(e) => e.preventDefault()}
            onClick={() => goMonth(-1)}
            className="grid h-8 w-8 place-items-center rounded-lg border border-zinc-200 text-zinc-500 transition-colors hover:bg-zinc-50 hover:text-zinc-800 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-zinc-400/60"
          >
            <ChevronLeft className="h-4 w-4" />
          </button>
          <button
            type="button"
            aria-label="Próximo mês"
            onMouseDown={(e) => e.preventDefault()}
            onClick={() => goMonth(1)}
            className="grid h-8 w-8 place-items-center rounded-lg border border-zinc-200 text-zinc-500 transition-colors hover:bg-zinc-50 hover:text-zinc-800 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-zinc-400/60"
          >
            <ChevronRight className="h-4 w-4" />
          </button>
        </div>
      </div>

      <div
        className="mt-3 flex flex-wrap gap-1.5"
        role="group"
        aria-label="Atalhos de período"
      >
        {presets.map((preset) => (
          <button
            key={preset.id}
            type="button"
            aria-pressed={activePresetId === preset.id}
            onMouseDown={(e) => e.preventDefault()}
            onClick={() => applyPreset(preset)}
            className={cn(
              "rounded-full border px-2.5 py-1 text-xs font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-zinc-400/60",
              activePresetId === preset.id
                ? "border-zinc-900 bg-zinc-900 text-white"
                : "border-zinc-200 text-zinc-600 hover:bg-zinc-50"
            )}
          >
            {preset.label}
          </button>
        ))}
      </div>

      <div className="mt-3 grid grid-cols-7" aria-hidden>
        {weekdays.map((w) => (
          <span
            key={w}
            className="py-1 text-center text-[11px] font-medium text-zinc-400"
          >
            {w}
          </span>
        ))}
      </div>

      <div
        ref={gridRef}
        className="relative overflow-hidden"
        onMouseLeave={() => setHover(null)}
      >
        <AnimatePresence mode="popLayout" initial={false} custom={direction}>
          <motion.div
            key={`${view.getFullYear()}-${view.getMonth()}`}
            data-view={`${view.getFullYear()}-${view.getMonth()}`}
            role="grid"
            aria-label={`${MONTHS[view.getMonth()]} ${view.getFullYear()}`}
            custom={direction}
            variants={{
              enter: (d: number) => ({ x: d >= 0 ? 40 : -40, opacity: 0 }),
              center: { x: 0, opacity: 1 },
              exit: (d: number) => ({ x: d >= 0 ? -40 : 40, opacity: 0 }),
            }}
            initial="enter"
            animate="center"
            exit="exit"
            transition={{ type: "spring", stiffness: 380, damping: 36 }}
            onKeyDown={onKeyDown}
            className="grid grid-cols-7 gap-y-0.5"
          >
            {days.map((d, i) => {
              const inMonth = d.getMonth() === view.getMonth();
              const isStart = sameDay(d, lo);
              const isEnd = sameDay(d, hi);
              const inRange = !!lo && !!hi && d >= lo && d <= hi;
              const isEdge = isStart || isEnd;
              const col = i % 7;
              const isToday = sameDay(d, today);
              const iso = dateToISO(d);
              const isHoliday = holidays?.has(iso) ?? false;
              const tabbable = focusInView
                ? sameDay(d, focused)
                : inMonth && d.getDate() === 1;

              return (
                <div
                  key={d.getTime()}
                  role="gridcell"
                  aria-selected={inRange}
                  className="relative h-9"
                >
                  {inRange && lo && hi && !sameDay(lo, hi) && (
                    <span
                      aria-hidden
                      className={cn(
                        "absolute inset-y-0.5",
                        isPreview ? "bg-violet-50/70" : "bg-violet-50",
                        isStart ? "left-1/2" : "left-0",
                        isEnd ? "right-1/2" : "right-0",
                        !isStart && col === 0 && "rounded-l-xl",
                        !isEnd && col === 6 && "rounded-r-xl"
                      )}
                    />
                  )}
                  <button
                    type="button"
                    data-day={d.getTime()}
                    tabIndex={tabbable ? 0 : -1}
                    title={isHoliday ? "Feriado cadastrado" : undefined}
                    aria-label={`${d.toLocaleDateString("pt-BR", {
                      weekday: "long",
                      day: "numeric",
                      month: "long",
                      year: "numeric",
                    })}${isToday ? ", hoje" : ""}${
                      isHoliday ? ", feriado" : ""
                    }`}
                    aria-current={isToday ? "date" : undefined}
                    onMouseDown={(e) => e.preventDefault()}
                    onClick={() => select(d)}
                    onMouseEnter={() => setHover(d)}
                    onFocus={() => setFocused(d)}
                    className={cn(
                      "relative mx-auto grid h-8 w-8 place-items-center rounded-xl text-[13px] tabular-nums transition-colors duration-150",
                      "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-violet-400/70",
                      isEdge
                        ? isPreview &&
                          sameDay(d, hover) &&
                          !sameDay(d, range.start)
                          ? "bg-violet-200 font-semibold text-violet-900"
                          : "bg-violet-600 font-semibold text-white shadow-[0_4px_12px_-4px_rgba(124,58,237,0.6)]"
                        : inRange
                        ? "text-violet-700 hover:bg-violet-100"
                        : inMonth
                        ? isHoliday
                          ? "font-medium text-rose-600 hover:bg-rose-50"
                          : "text-zinc-700 hover:bg-zinc-100"
                        : "text-zinc-300 hover:bg-zinc-50",
                      isToday && !isEdge && "ring-1 ring-inset ring-zinc-900/70"
                    )}
                  >
                    {d.getDate()}
                    {(isToday || isHoliday) && (
                      <span
                        aria-hidden
                        className={cn(
                          "absolute bottom-1 left-1/2 h-1 w-1 -translate-x-1/2 rounded-full",
                          isEdge
                            ? "bg-white"
                            : isHoliday
                            ? "bg-rose-500"
                            : "bg-violet-500"
                        )}
                      />
                    )}
                  </button>
                </div>
              );
            })}
          </motion.div>
        </AnimatePresence>
      </div>

      <div className="mt-3 flex items-center justify-between gap-3 border-t border-zinc-100 pt-3">
        <div className="min-w-0">
          <p className="text-[11px] font-medium uppercase tracking-wide text-zinc-400">
            Selecionado
          </p>
          <p
            className="truncate text-sm font-medium text-zinc-800"
            aria-live="polite"
          >
            {range.start ? (
              <>
                {fmt(range.start)}
                {range.end && !sameDay(range.start, range.end) && (
                  <> – {fmt(range.end, true)}</>
                )}
                {(!range.end || sameDay(range.start, range.end)) && (
                  <>, {range.start.getFullYear()}</>
                )}
                <span className="ml-1.5 text-xs font-normal text-zinc-400">
                  {range.end
                    ? `${count} ${count === 1 ? "dia" : "dias"}`
                    : "escolha o fim"}
                </span>
              </>
            ) : (
              <span className="text-zinc-400">Nenhuma data</span>
            )}
          </p>
        </div>
        <div className="flex shrink-0 items-center gap-1.5">
          <button
            type="button"
            onMouseDown={(e) => e.preventDefault()}
            onClick={() => {
              setRange({ start: null, end: null });
              setApplied(false);
              onClear?.();
            }}
            disabled={!range.start}
            className="h-8 rounded-lg px-2.5 text-xs font-medium text-zinc-500 transition-colors hover:bg-zinc-100 hover:text-zinc-800 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-zinc-400/60 disabled:pointer-events-none disabled:opacity-40"
          >
            Limpar
          </button>
          <motion.button
            type="button"
            layout
            whileTap={{ scale: 0.97 }}
            disabled={!range.start || !range.end}
            onMouseDown={(e) => e.preventDefault()}
            onClick={() => triggerApply(range)}
            className={cn(
              "flex h-8 items-center gap-1.5 rounded-lg px-3 text-xs font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:ring-offset-white",
              applied
                ? "bg-emerald-500 text-white focus-visible:ring-emerald-400"
                : "bg-zinc-900 text-white hover:bg-zinc-800 focus-visible:ring-zinc-400 disabled:cursor-not-allowed disabled:bg-zinc-100 disabled:text-zinc-400"
            )}
          >
            {applied && <Check className="h-3.5 w-3.5" strokeWidth={3} />}
            {applied ? "Aplicado" : "Aplicar"}
          </motion.button>
        </div>
      </div>
    </div>
  );
}

// --- Barra Editável + Popover de Período (permite DIGITAR direto na barra ou CLICAR no calendário) ---
export interface DateRangePickerPopoverProps {
  startDate: string;
  endDate: string;
  onChangeRange: (startISO: string, endISO: string) => void;
  presets?: DatePickerPreset[];
  holidays?: Set<string>;
  placeholder?: string;
  allowClear?: boolean;
  align?: "left" | "right";
  className?: string;
}

export function DateRangePickerPopover({
  startDate,
  endDate,
  onChangeRange,
  presets,
  holidays,
  allowClear = true,
  align = "left",
  className,
}: DateRangePickerPopoverProps) {
  const [open, setOpen] = useState(false);
  const [startDraft, setStartDraft] = useState<string | null>(null);
  const [endDraft, setEndDraft] = useState<string | null>(null);
  const containerRef = useRef<HTMLDivElement>(null);
  const startInputRef = useRef<HTMLInputElement>(null);
  const endInputRef = useRef<HTMLInputElement>(null);
  const startJustFocused = useRef(false);
  const endJustFocused = useRef(false);
  const closeTimerRef = useRef<number | undefined>(undefined);

  useEffect(() => {
    const handleOutside = (e: MouseEvent) => {
      if (
        containerRef.current &&
        !containerRef.current.contains(e.target as Node)
      ) {
        setOpen(false);
      }
    };
    const handleEsc = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpen(false);
    };
    document.addEventListener("mousedown", handleOutside);
    document.addEventListener("keydown", handleEsc);
    return () => {
      document.removeEventListener("mousedown", handleOutside);
      document.removeEventListener("keydown", handleEsc);
      window.clearTimeout(closeTimerRef.current);
    };
  }, []);

  const parsedRange = useMemo<DateRange>(() => {
    return {
      start: isoToDate(startDate),
      end: isoToDate(endDate),
    };
  }, [startDate, endDate]);

  const hasSelection = Boolean(startDate || endDate);

  const startDisplay =
    startDraft !== null ? startDraft : formatISOToBR(startDate);
  const endDisplay = endDraft !== null ? endDraft : formatISOToBR(endDate);

  return (
    <div ref={containerRef} className={cn("relative", className)}>
      <div
        className={cn(
          "flex w-full items-center gap-1.5 rounded-xl border bg-white px-2.5 py-1.5 text-sm transition-all",
          open
            ? "border-violet-500 ring-2 ring-violet-500/20"
            : "border-zinc-300 hover:border-zinc-400 focus-within:border-violet-500 focus-within:ring-2 focus-within:ring-violet-500/20"
        )}
      >
        <button
          type="button"
          tabIndex={-1}
          title="Abrir calendário"
          onMouseDown={(e) => {
            e.preventDefault();
            setOpen((prev) => !prev);
          }}
          className="grid h-6 w-6 shrink-0 place-items-center rounded-md text-violet-600 transition-colors hover:bg-violet-50"
        >
          <CalendarDays className="h-4 w-4" />
        </button>

        <input
          ref={startInputRef}
          type="text"
          inputMode="numeric"
          autoComplete="off"
          placeholder="Início (DD/MM/AAAA)"
          value={startDisplay}
          onFocus={(e) => {
            startJustFocused.current = true;
            e.currentTarget.select();
          }}
          onMouseUp={(e) => {
            if (startJustFocused.current) {
              startJustFocused.current = false;
              e.currentTarget.select();
            }
          }}
          onClick={() => setOpen(true)}
          onChange={(e) => {
            const masked = maskDateBR(e.target.value);
            setStartDraft(masked);
            if (!masked) {
              onChangeRange("", endDate);
              return;
            }
            const parsed = parseBRInputToDate(masked, false);
            if (parsed) {
              onChangeRange(dateToISO(parsed), endDate);
              if (masked.replace(/\D/g, "").length === 8) {
                endInputRef.current?.focus();
              }
            }
          }}
          onBlur={() => {
            if (startDraft !== null) {
              const parsed = parseBRInputToDate(startDraft, true);
              if (parsed) {
                onChangeRange(dateToISO(parsed), endDate);
              } else if (!startDraft.trim()) {
                onChangeRange("", endDate);
              }
              setStartDraft(null);
            }
          }}
          onKeyDown={(e) => {
            if (e.key === "Enter") {
              e.preventDefault();
              if (startDraft !== null) {
                const parsed = parseBRInputToDate(startDraft, true);
                if (parsed) onChangeRange(dateToISO(parsed), endDate);
                setStartDraft(null);
              }
              endInputRef.current?.focus();
            }
          }}
          className="min-w-0 flex-1 bg-transparent py-0.5 text-center text-sm font-medium text-zinc-800 placeholder:font-normal placeholder:text-zinc-400 focus:outline-none"
        />

        <span className="shrink-0 text-xs text-zinc-400">–</span>

        <input
          ref={endInputRef}
          type="text"
          inputMode="numeric"
          autoComplete="off"
          placeholder="Fim (DD/MM/AAAA)"
          value={endDisplay}
          onFocus={(e) => {
            endJustFocused.current = true;
            e.currentTarget.select();
          }}
          onMouseUp={(e) => {
            if (endJustFocused.current) {
              endJustFocused.current = false;
              e.currentTarget.select();
            }
          }}
          onClick={() => setOpen(true)}
          onChange={(e) => {
            const masked = maskDateBR(e.target.value);
            setEndDraft(masked);
            if (!masked) {
              onChangeRange(startDate, "");
              return;
            }
            const parsed = parseBRInputToDate(masked, false);
            if (parsed) {
              onChangeRange(startDate, dateToISO(parsed));
            }
          }}
          onBlur={() => {
            if (endDraft !== null) {
              const parsed = parseBRInputToDate(endDraft, true);
              if (parsed) {
                onChangeRange(startDate, dateToISO(parsed));
              } else if (!endDraft.trim()) {
                onChangeRange(startDate, "");
              }
              setEndDraft(null);
            }
          }}
          onKeyDown={(e) => {
            if (e.key === "Enter") {
              e.preventDefault();
              if (endDraft !== null) {
                const parsed = parseBRInputToDate(endDraft, true);
                if (parsed) onChangeRange(startDate, dateToISO(parsed));
                setEndDraft(null);
              }
              setOpen(false);
            }
          }}
          className="min-w-0 flex-1 bg-transparent py-0.5 text-center text-sm font-medium text-zinc-800 placeholder:font-normal placeholder:text-zinc-400 focus:outline-none"
        />

        {allowClear && hasSelection && (
          <button
            type="button"
            tabIndex={-1}
            title="Limpar período"
            onMouseDown={(e) => {
              e.preventDefault();
              setStartDraft(null);
              setEndDraft(null);
              onChangeRange("", "");
            }}
            className="grid h-5 w-5 shrink-0 place-items-center rounded-md text-zinc-400 transition-colors hover:bg-zinc-100 hover:text-zinc-700"
          >
            <X className="h-3.5 w-3.5" />
          </button>
        )}
      </div>

      <AnimatePresence>
        {open && (
          <motion.div
            initial={{ opacity: 0, y: 6, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 4, scale: 0.98 }}
            transition={{ duration: 0.16, ease: "easeOut" }}
            className={cn(
              "absolute z-40 mt-2 w-[340px] sm:w-[360px]",
              align === "right" ? "right-0" : "left-0"
            )}
          >
            <DatePickerCompact
              key={`${startDate}-${endDate}`}
              defaultRange={parsedRange}
              presets={presets}
              holidays={holidays}
              onClear={
                allowClear
                  ? () => {
                      setStartDraft(null);
                      setEndDraft(null);
                      onChangeRange("", "");
                    }
                  : undefined
              }
              onApply={({ start, end }) => {
                setStartDraft(null);
                setEndDraft(null);
                onChangeRange(dateToISO(start), dateToISO(end));
                window.clearTimeout(closeTimerRef.current);
                closeTimerRef.current = window.setTimeout(
                  () => setOpen(false),
                  220
                );
              }}
            />
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

// --- Input + Popover de Data Única (permite DIGITAR DD/MM/AAAA direto ou CLICAR no calendário) ---
export interface SingleDatePickerPopoverProps {
  id?: string;
  value: string;
  onChange: (isoDate: string) => void;
  holidays?: Set<string>;
  isWarning?: boolean;
  placeholder?: string;
  nextRef?: React.RefObject<HTMLElement | null>;
  className?: string;
}

export const SingleDatePickerPopover = forwardRef<
  HTMLInputElement,
  SingleDatePickerPopoverProps
>(function SingleDatePickerPopover(
  {
    id,
    value,
    onChange,
    holidays,
    isWarning = false,
    placeholder = "DD/MM/AAAA",
    nextRef,
    className,
  },
  ref
) {
  const today = useMemo(() => startOfDay(new Date()), []);
  const selectedDate = useMemo(() => isoToDate(value), [value]);

  const [open, setOpen] = useState(false);
  const [draftText, setDraftText] = useState<string | null>(null);
  const [invalidDraft, setInvalidDraft] = useState(false);
  const [direction, setDirection] = useState(0);
  const [view, setView] = useState(() => {
    const base = selectedDate ?? today;
    return new Date(base.getFullYear(), base.getMonth(), 1);
  });

  const containerRef = useRef<HTMLDivElement>(null);
  const innerInputRef = useRef<HTMLInputElement | null>(null);
  const justFocusedRef = useRef(false);

  const setInputRefs = useCallback(
    (el: HTMLInputElement | null) => {
      innerInputRef.current = el;
      if (typeof ref === "function") ref(el);
      else if (ref) ref.current = el;
    },
    [ref]
  );

  const openPicker = () => {
    const base = selectedDate ?? today;
    setView(new Date(base.getFullYear(), base.getMonth(), 1));
    setDirection(0);
    setOpen(true);
  };

  useEffect(() => {
    const handleOutside = (e: MouseEvent) => {
      if (
        containerRef.current &&
        !containerRef.current.contains(e.target as Node)
      ) {
        setOpen(false);
      }
    };
    const handleEsc = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpen(false);
    };
    document.addEventListener("mousedown", handleOutside);
    document.addEventListener("keydown", handleEsc);
    return () => {
      document.removeEventListener("mousedown", handleOutside);
      document.removeEventListener("keydown", handleEsc);
    };
  }, []);

  const days = useMemo(() => {
    const offset = view.getDay();
    const first = addDays(view, -offset);
    return Array.from({ length: 42 }, (_, i) => addDays(first, i));
  }, [view]);

  const goMonth = (delta: number) => {
    setDirection(delta);
    setView((v) => new Date(v.getFullYear(), v.getMonth() + delta, 1));
  };

  const pickDate = (d: Date) => {
    onChange(dateToISO(d));
    setDraftText(null);
    setInvalidDraft(false);
    setOpen(false);
    if (nextRef?.current) {
      window.setTimeout(() => nextRef.current?.focus(), 0);
    }
  };

  const displayText = draftText !== null ? draftText : formatISOToBR(value);

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const masked = maskDateBR(e.target.value);
    setDraftText(masked);

    if (!masked) {
      setInvalidDraft(false);
      onChange("");
      return;
    }

    const digits = masked.replace(/\D/g, "");
    if (digits.length === 8) {
      const parsed = parseBRInputToDate(masked, false);
      if (parsed) {
        setInvalidDraft(false);
        onChange(dateToISO(parsed));
        setView(new Date(parsed.getFullYear(), parsed.getMonth(), 1));
      } else {
        setInvalidDraft(true);
      }
    } else {
      setInvalidDraft(false);
    }
  };

  const commitDraft = (): boolean => {
    if (draftText === null) return true;
    if (!draftText.trim()) {
      onChange("");
      setDraftText(null);
      setInvalidDraft(false);
      return true;
    }
    const parsed = parseBRInputToDate(draftText, true);
    if (parsed) {
      onChange(dateToISO(parsed));
      setDraftText(null);
      setInvalidDraft(false);
      setView(new Date(parsed.getFullYear(), parsed.getMonth(), 1));
      return true;
    }
    setInvalidDraft(true);
    return false;
  };

  const handleInputKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === "Enter") {
      e.preventDefault();
      const ok = commitDraft();
      if (!ok) return;
      setOpen(false);
      if (nextRef?.current) {
        nextRef.current.focus();
      }
      return;
    }
    if (e.key === "ArrowDown" && e.altKey) {
      e.preventDefault();
      openPicker();
      return;
    }
    if (e.key === "ArrowUp" || e.key === "ArrowDown") {
      if (!draftText) {
        e.preventDefault();
        const base = selectedDate ?? today;
        const next = addDays(base, e.key === "ArrowUp" ? 1 : -1);
        onChange(dateToISO(next));
        setView(new Date(next.getFullYear(), next.getMonth(), 1));
      }
    }
  };

  return (
    <div ref={containerRef} className={cn("relative", className)}>
      <div className="relative flex items-center">
        <button
          type="button"
          tabIndex={-1}
          title="Abrir calendário"
          onMouseDown={(e) => {
            e.preventDefault();
            if (open) {
              setOpen(false);
            } else {
              openPicker();
              innerInputRef.current?.focus();
            }
          }}
          className={cn(
            "absolute left-2.5 grid h-6 w-6 place-items-center rounded-md transition-colors",
            isWarning
              ? "text-red-600 hover:bg-red-100"
              : "text-violet-600 hover:bg-violet-50"
          )}
        >
          <CalendarDays className="h-4 w-4" />
        </button>

        <input
          id={id}
          ref={setInputRefs}
          type="text"
          inputMode="numeric"
          autoComplete="off"
          placeholder={
            placeholder === "Selecionar data..." ||
            placeholder === "Selecionar data do feriado..."
              ? "DD/MM/AAAA"
              : placeholder
          }
          value={displayText}
          onFocus={(e) => {
            justFocusedRef.current = true;
            e.currentTarget.select();
          }}
          onMouseUp={(e) => {
            if (justFocusedRef.current) {
              justFocusedRef.current = false;
              e.currentTarget.select();
            }
          }}
          onClick={() => {
            if (!open) openPicker();
          }}
          onChange={handleInputChange}
          onBlur={() => {
            if (draftText !== null) {
              const ok = commitDraft();
              if (!ok) {
                setDraftText(null);
                setInvalidDraft(false);
              }
            }
          }}
          onKeyDown={handleInputKeyDown}
          className={cn(
            "w-full rounded-xl border py-2 pl-9 pr-8 text-sm transition-all focus:outline-none focus:ring-2",
            invalidDraft
              ? "border-red-500 bg-red-50 font-medium text-red-700 focus:ring-red-500/40"
              : isWarning
              ? "border-red-500 bg-red-50 font-medium text-red-700 focus:ring-red-500/40"
              : open
              ? "border-violet-500 bg-white font-medium text-zinc-800 ring-2 ring-violet-500/20 focus:ring-violet-500/40"
              : "border-zinc-300 bg-white font-medium text-zinc-800 placeholder:font-normal placeholder:text-zinc-400 hover:border-zinc-400 focus:ring-violet-500/40"
          )}
        />

        {displayText && (
          <button
            type="button"
            tabIndex={-1}
            title="Limpar data"
            onMouseDown={(e) => {
              e.preventDefault();
              setDraftText(null);
              setInvalidDraft(false);
              onChange("");
              innerInputRef.current?.focus();
            }}
            className={cn(
              "absolute right-2 grid h-5 w-5 place-items-center rounded-md transition-colors",
              isWarning
                ? "text-red-400 hover:bg-red-100 hover:text-red-700"
                : "text-zinc-400 hover:bg-zinc-100 hover:text-zinc-700"
            )}
          >
            <X className="h-3.5 w-3.5" />
          </button>
        )}
      </div>

      <AnimatePresence>
        {open && (
          <motion.div
            initial={{ opacity: 0, y: 6, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 4, scale: 0.98 }}
            transition={{ duration: 0.16, ease: "easeOut" }}
            className="absolute left-0 z-40 mt-2 w-[330px] sm:w-[350px]"
          >
            <div className="w-full rounded-3xl border border-zinc-200/80 bg-white p-5 shadow-[0_1px_2px_rgba(0,0,0,0.04),0_12px_32px_-12px_rgba(0,0,0,0.16)]">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2.5">
                  <div className="grid h-9 w-9 place-items-center rounded-xl border border-zinc-200 bg-zinc-50">
                    <CalendarDays className="h-4 w-4 text-zinc-700" />
                  </div>
                  <div className="relative h-6 w-40 overflow-hidden">
                    <AnimatePresence
                      mode="popLayout"
                      initial={false}
                      custom={direction}
                    >
                      <motion.h3
                        key={`${view.getFullYear()}-${view.getMonth()}`}
                        custom={direction}
                        variants={{
                          enter: (d: number) => ({
                            y: d >= 0 ? 14 : -14,
                            opacity: 0,
                          }),
                          center: { y: 0, opacity: 1 },
                          exit: (d: number) => ({
                            y: d >= 0 ? -14 : 14,
                            opacity: 0,
                          }),
                        }}
                        initial="enter"
                        animate="center"
                        exit="exit"
                        transition={{
                          type: "spring",
                          stiffness: 420,
                          damping: 34,
                        }}
                        className="absolute inset-0 text-base font-semibold tracking-tight text-zinc-900"
                      >
                        {MONTHS[view.getMonth()]}{" "}
                        <span className="font-normal text-zinc-400">
                          {view.getFullYear()}
                        </span>
                      </motion.h3>
                    </AnimatePresence>
                  </div>
                </div>
                <div className="flex items-center gap-1">
                  <button
                    type="button"
                    aria-label="Mês anterior"
                    onMouseDown={(e) => e.preventDefault()}
                    onClick={() => goMonth(-1)}
                    className="grid h-8 w-8 place-items-center rounded-lg border border-zinc-200 text-zinc-500 transition-colors hover:bg-zinc-50 hover:text-zinc-800"
                  >
                    <ChevronLeft className="h-4 w-4" />
                  </button>
                  <button
                    type="button"
                    aria-label="Próximo mês"
                    onMouseDown={(e) => e.preventDefault()}
                    onClick={() => goMonth(1)}
                    className="grid h-8 w-8 place-items-center rounded-lg border border-zinc-200 text-zinc-500 transition-colors hover:bg-zinc-50 hover:text-zinc-800"
                  >
                    <ChevronRight className="h-4 w-4" />
                  </button>
                </div>
              </div>

              <div className="mt-3 flex gap-1.5">
                {(
                  [
                    ["Ontem", addDays(today, -1)],
                    ["Hoje", today],
                    ["Amanhã", addDays(today, 1)],
                  ] as [string, Date][]
                ).map(([label, target]) => {
                  const active = sameDay(selectedDate, target);
                  return (
                    <button
                      key={label}
                      type="button"
                      onMouseDown={(e) => e.preventDefault()}
                      onClick={() => pickDate(target)}
                      className={cn(
                        "rounded-full border px-2.5 py-1 text-xs font-medium transition-colors",
                        active
                          ? "border-zinc-900 bg-zinc-900 text-white"
                          : "border-zinc-200 text-zinc-600 hover:bg-zinc-50"
                      )}
                    >
                      {label}
                    </button>
                  );
                })}
              </div>

              <div className="mt-3 grid grid-cols-7" aria-hidden>
                {WEEKDAYS.map((w) => (
                  <span
                    key={w}
                    className="py-1 text-center text-[11px] font-medium text-zinc-400"
                  >
                    {w}
                  </span>
                ))}
              </div>

              <div className="relative overflow-hidden">
                <AnimatePresence
                  mode="popLayout"
                  initial={false}
                  custom={direction}
                >
                  <motion.div
                    key={`${view.getFullYear()}-${view.getMonth()}`}
                    custom={direction}
                    variants={{
                      enter: (d: number) => ({
                        x: d >= 0 ? 40 : -40,
                        opacity: 0,
                      }),
                      center: { x: 0, opacity: 1 },
                      exit: (d: number) => ({
                        x: d >= 0 ? -40 : 40,
                        opacity: 0,
                      }),
                    }}
                    initial="enter"
                    animate="center"
                    exit="exit"
                    transition={{ type: "spring", stiffness: 380, damping: 36 }}
                    className="grid grid-cols-7 gap-y-0.5"
                  >
                    {days.map((d) => {
                      const inMonth = d.getMonth() === view.getMonth();
                      const isSelected = sameDay(d, selectedDate);
                      const isToday = sameDay(d, today);
                      const iso = dateToISO(d);
                      const isHoliday = holidays?.has(iso) ?? false;
                      const isWeekend = d.getDay() === 0 || d.getDay() === 6;

                      return (
                        <div key={d.getTime()} className="relative h-9">
                          <button
                            type="button"
                            title={
                              isHoliday
                                ? "Feriado cadastrado"
                                : isWeekend
                                ? "Fim de semana"
                                : undefined
                            }
                            onMouseDown={(e) => e.preventDefault()}
                            onClick={() => pickDate(d)}
                            className={cn(
                              "relative mx-auto grid h-8 w-8 place-items-center rounded-xl text-[13px] tabular-nums transition-colors duration-150",
                              "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-violet-400/70",
                              isSelected
                                ? "bg-violet-600 font-semibold text-white shadow-[0_4px_12px_-4px_rgba(124,58,237,0.6)]"
                                : inMonth
                                ? isHoliday || isWeekend
                                  ? "font-medium text-rose-600 hover:bg-rose-50"
                                  : "text-zinc-700 hover:bg-zinc-100"
                                : "text-zinc-300 hover:bg-zinc-50",
                              isToday &&
                                !isSelected &&
                                "ring-1 ring-inset ring-zinc-900/70"
                            )}
                          >
                            {d.getDate()}
                            {(isToday || isHoliday) && (
                              <span
                                aria-hidden
                                className={cn(
                                  "absolute bottom-1 left-1/2 h-1 w-1 -translate-x-1/2 rounded-full",
                                  isSelected
                                    ? "bg-white"
                                    : isHoliday
                                    ? "bg-rose-500"
                                    : "bg-violet-500"
                                )}
                              />
                            )}
                          </button>
                        </div>
                      );
                    })}
                  </motion.div>
                </AnimatePresence>
              </div>

              <div className="mt-3 flex items-center justify-between gap-2 border-t border-zinc-100 pt-3">
                <div className="min-w-0">
                  <p className="text-[11px] font-medium uppercase tracking-wide text-zinc-400">
                    Selecionado
                  </p>
                  <p className="truncate text-sm font-medium text-zinc-800">
                    {selectedDate ? (
                      fmt(selectedDate, true)
                    ) : (
                      <span className="text-zinc-400">Digite ou clique</span>
                    )}
                  </p>
                </div>
                <button
                  type="button"
                  disabled={!selectedDate && !displayText}
                  onMouseDown={(e) => e.preventDefault()}
                  onClick={() => {
                    setDraftText(null);
                    setInvalidDraft(false);
                    onChange("");
                    setOpen(false);
                  }}
                  className="h-8 rounded-lg px-2.5 text-xs font-medium text-zinc-500 transition-colors hover:bg-zinc-100 hover:text-zinc-800 disabled:pointer-events-none disabled:opacity-40"
                >
                  Limpar
                </button>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
});

export default DatePickerCompact;
