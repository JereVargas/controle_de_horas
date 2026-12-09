"use client";

import React, { useMemo, useState } from "react";
import { CalendarDays, Check, ChevronLeft, ChevronRight } from "lucide-react";
import { cn } from "@/lib/utils";
import {
  DatePickerPreset,
  DateRangePickerPopover,
  addDays,
  dateToISO,
  isoToDate,
} from "@/components/ui/date-picker-compact";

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

export interface BatchDateSelectorProps {
  startDate: string;
  endDate: string;
  onChangeRange: (startISO: string, endISO: string) => void;
  ignoreSaturdays: boolean;
  onChangeIgnoreSaturdays: (val: boolean) => void;
  ignoreSundays: boolean;
  onChangeIgnoreSundays: (val: boolean) => void;
  ignoreHolidays: boolean;
  onChangeIgnoreHolidays: (val: boolean) => void;
  selectedDatesSet: Set<string>;
  existingDatesSet: Set<string>;
  holidaysSet: Set<string>;
  onToggleDate: (iso: string, nextSelected: boolean) => void;
  onResetManual: () => void;
  onClearAllSelection: () => void;
  hasManualOverrides: boolean;
  presets?: DatePickerPreset[];
}

export function BatchDateSelector({
  startDate,
  endDate,
  onChangeRange,
  ignoreSaturdays,
  onChangeIgnoreSaturdays,
  ignoreSundays,
  onChangeIgnoreSundays,
  ignoreHolidays,
  onChangeIgnoreHolidays,
  selectedDatesSet,
  existingDatesSet,
  holidaysSet,
  onToggleDate,
  onResetManual,
  onClearAllSelection,
  hasManualOverrides,
  presets,
}: BatchDateSelectorProps) {
  const startDt = useMemo(() => isoToDate(startDate), [startDate]);
  const endDt = useMemo(() => isoToDate(endDate), [endDate]);

  const orderedRange = useMemo(() => {
    if (!startDt || !endDt) return null;
    return endDt < startDt
      ? { start: endDt, end: startDt }
      : { start: startDt, end: endDt };
  }, [startDt, endDt]);

  // Lista todos os meses abrangidos pelo período selecionado
  const spannedMonths = useMemo(() => {
    if (!orderedRange) return [];
    const list: Date[] = [];
    let cur = new Date(
      orderedRange.start.getFullYear(),
      orderedRange.start.getMonth(),
      1
    );
    const last = new Date(
      orderedRange.end.getFullYear(),
      orderedRange.end.getMonth(),
      1
    );
    let safety = 0;
    while (cur <= last && safety < 24) {
      list.push(cur);
      cur = new Date(cur.getFullYear(), cur.getMonth() + 1, 1);
      safety += 1;
    }
    return list;
  }, [orderedRange]);

  const [monthPageOffset, setMonthPageOffset] = useState(0);

  const visibleMonths = useMemo(() => {
    if (spannedMonths.length <= 2) return spannedMonths;
    const maxOffset = Math.max(0, spannedMonths.length - 2);
    const safeOffset = Math.min(monthPageOffset, maxOffset);
    return spannedMonths.slice(safeOffset, safeOffset + 2);
  }, [spannedMonths, monthPageOffset]);

  // Conta quantos dias dentro do período já possuem lançamento para este funcionário
  const ignoradosPorExistenciaNoPeriodo = useMemo(() => {
    if (!orderedRange) return 0;
    let count = 0;
    let cur = orderedRange.start;
    let guard = 0;
    while (cur <= orderedRange.end && guard < 370) {
      if (existingDatesSet.has(dateToISO(cur))) count += 1;
      cur = addDays(cur, 1);
      guard += 1;
    }
    return count;
  }, [orderedRange, existingDatesSet]);

  const renderMonthCard = (monthFirstDay: Date) => {
    const offset = monthFirstDay.getDay();
    const firstGridDay = addDays(monthFirstDay, -offset);
    const gridDays = Array.from({ length: 42 }, (_, i) =>
      addDays(firstGridDay, i)
    );

    return (
      <div
        key={`${monthFirstDay.getFullYear()}-${monthFirstDay.getMonth()}`}
        className="rounded-2xl border border-zinc-200 bg-white p-4 shadow-sm"
      >
        <div className="mb-2 flex items-center justify-between">
          <h4 className="text-sm font-semibold text-zinc-800">
            {MONTHS[monthFirstDay.getMonth()]}{" "}
            <span className="font-normal text-zinc-400">
              {monthFirstDay.getFullYear()}
            </span>
          </h4>
        </div>

        <div className="grid grid-cols-7 mb-1">
          {WEEKDAYS.map((w) => (
            <span
              key={w}
              className="py-1 text-center text-[11px] font-medium text-zinc-400"
            >
              {w}
            </span>
          ))}
        </div>

        <div className="grid grid-cols-7 gap-1">
          {gridDays.map((d) => {
            const inMonth = d.getMonth() === monthFirstDay.getMonth();
            if (!inMonth) {
              return <div key={d.getTime()} className="h-8" />;
            }

            const iso = dateToISO(d);
            const inRange =
              !!orderedRange &&
              d >= orderedRange.start &&
              d <= orderedRange.end;
            const isExisting = existingDatesSet.has(iso);
            const isSelected = selectedDatesSet.has(iso);
            const isHoliday = holidaysSet.has(iso);
            const isWeekend = d.getDay() === 0 || d.getDay() === 6;

            let titleText = "Clique para marcar ou desmarcar este dia";
            if (isExisting) {
              titleText =
                "Já existe lançamento para este funcionário nesta data (ignorado automaticamente)";
            } else if (isHoliday) {
              titleText = isSelected
                ? "Feriado (marcado para lançar — clique para retirar)"
                : "Feriado (desmarcado — clique se trabalhou neste dia)";
            } else if (isWeekend) {
              titleText = isSelected
                ? "Fim de semana (marcado para lançar — clique para retirar)"
                : "Fim de semana (desmarcado — clique se trabalhou neste dia)";
            }

            return (
              <button
                key={iso}
                type="button"
                disabled={isExisting}
                title={titleText}
                onClick={() => onToggleDate(iso, !isSelected)}
                className={cn(
                  "relative mx-auto flex h-8 w-8 items-center justify-center rounded-xl text-xs tabular-nums transition-all",
                  "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-violet-400/70",
                  isExisting
                    ? "cursor-not-allowed border border-amber-300 bg-amber-50 font-medium text-amber-700"
                    : isSelected
                    ? "bg-violet-600 font-semibold text-white shadow-[0_3px_10px_-3px_rgba(124,58,237,0.65)] hover:bg-violet-700"
                    : inRange
                    ? isHoliday || isWeekend
                      ? "border border-dashed border-rose-200 bg-rose-50/50 font-medium text-rose-600 hover:bg-rose-100/70"
                      : "border border-dashed border-zinc-300 bg-zinc-50 text-zinc-600 hover:bg-zinc-100"
                    : "text-zinc-400 opacity-55 hover:bg-zinc-100 hover:opacity-100"
                )}
              >
                {d.getDate()}
                {isHoliday && !isExisting && (
                  <span
                    aria-hidden
                    className={cn(
                      "absolute bottom-1 left-1/2 h-1 w-1 -translate-x-1/2 rounded-full",
                      isSelected ? "bg-white" : "bg-rose-500"
                    )}
                  />
                )}
              </button>
            );
          })}
        </div>
      </div>
    );
  };

  return (
    <div className="mb-6 rounded-2xl border border-violet-200/80 bg-violet-50/30 p-4">
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-end">
        <div className="lg:col-span-5">
          <label className="block text-sm font-medium text-gray-700 mb-1">
            Período da Remessa (De – Até)
          </label>
          <DateRangePickerPopover
            startDate={startDate}
            endDate={endDate}
            onChangeRange={(ini, fim) => {
              setMonthPageOffset(0);
              onChangeRange(ini, fim);
            }}
            presets={presets}
            holidays={holidaysSet}
            allowClear
          />
        </div>

        <div className="lg:col-span-7 flex flex-wrap items-center gap-2">
          {[
            {
              label: "Desmarcar Domingos",
              checked: ignoreSundays,
              onChange: onChangeIgnoreSundays,
            },
            {
              label: "Desmarcar Sábados",
              checked: ignoreSaturdays,
              onChange: onChangeIgnoreSaturdays,
            },
            {
              label: "Desmarcar Feriados",
              checked: ignoreHolidays,
              onChange: onChangeIgnoreHolidays,
            },
          ].map((opt) => (
            <button
              key={opt.label}
              type="button"
              onClick={() => opt.onChange(!opt.checked)}
              className={cn(
                "inline-flex items-center gap-1.5 rounded-xl border px-3 py-2 text-xs font-medium transition-colors",
                opt.checked
                  ? "border-violet-600 bg-violet-600 text-white shadow-xs"
                  : "border-zinc-300 bg-white text-zinc-700 hover:bg-zinc-50"
              )}
            >
              <span
                className={cn(
                  "grid h-3.5 w-3.5 place-items-center rounded border",
                  opt.checked
                    ? "border-white/80 bg-white/20 text-white"
                    : "border-zinc-300 bg-white"
                )}
              >
                {opt.checked && <Check className="h-2.5 w-2.5" strokeWidth={3} />}
              </span>
              {opt.label}
            </button>
          ))}
        </div>
      </div>

      {orderedRange ? (
        <div className="mt-4">
          <div className="mb-2.5 flex flex-wrap items-center justify-between gap-2">
            <p className="text-xs text-zinc-600">
              Clique em qualquer dia abaixo para <strong>retirar faltas/folgas</strong>{" "}
              ou <strong>incluir sábados/feriados trabalhados</strong>:
            </p>
            <div className="flex items-center gap-3 text-xs">
              {hasManualOverrides && (
                <button
                  type="button"
                  onClick={onResetManual}
                  className="font-medium text-violet-700 hover:underline"
                >
                  Restaurar padrão do período
                </button>
              )}
              {selectedDatesSet.size > 0 && (
                <button
                  type="button"
                  onClick={onClearAllSelection}
                  className="text-zinc-500 hover:text-red-600 hover:underline"
                >
                  Desmarcar todos
                </button>
              )}
              {spannedMonths.length > 2 && (
                <div className="flex items-center gap-1">
                  <button
                    type="button"
                    disabled={monthPageOffset === 0}
                    onClick={() =>
                      setMonthPageOffset((p) => Math.max(0, p - 1))
                    }
                    className="grid h-7 w-7 place-items-center rounded-lg border border-zinc-200 bg-white text-zinc-600 hover:bg-zinc-50 disabled:opacity-40"
                  >
                    <ChevronLeft className="h-3.5 w-3.5" />
                  </button>
                  <button
                    type="button"
                    disabled={monthPageOffset >= spannedMonths.length - 2}
                    onClick={() =>
                      setMonthPageOffset((p) =>
                        Math.min(spannedMonths.length - 2, p + 1)
                      )
                    }
                    className="grid h-7 w-7 place-items-center rounded-lg border border-zinc-200 bg-white text-zinc-600 hover:bg-zinc-50 disabled:opacity-40"
                  >
                    <ChevronRight className="h-3.5 w-3.5" />
                  </button>
                </div>
              )}
            </div>
          </div>

          <div
            className={cn(
              "grid gap-4",
              visibleMonths.length > 1
                ? "grid-cols-1 md:grid-cols-2"
                : "grid-cols-1 max-w-sm"
            )}
          >
            {visibleMonths.map((m) => renderMonthCard(m))}
          </div>

          <div className="mt-3 flex flex-wrap items-center gap-4 text-xs text-zinc-600">
            <span className="inline-flex items-center gap-1.5 font-medium text-violet-800">
              <span className="h-2.5 w-2.5 rounded-sm bg-violet-600" />
              Selecionados para lançar: <strong>{selectedDatesSet.size}</strong>
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="h-2.5 w-2.5 rounded-sm border border-dashed border-rose-300 bg-rose-50" />
              FDS / Feriado / Folga (desmarcado)
            </span>
            {ignoradosPorExistenciaNoPeriodo > 0 && (
              <span className="inline-flex items-center gap-1.5 text-amber-800">
                <span className="h-2.5 w-2.5 rounded-sm border border-amber-400 bg-amber-100" />
                Já lançados (ignorados):{" "}
                <strong>{ignoradosPorExistenciaNoPeriodo}</strong>
              </span>
            )}
          </div>
        </div>
      ) : (
        <div className="mt-3 flex items-center gap-2 rounded-xl border border-dashed border-violet-200 bg-white/70 px-3 py-2.5 text-xs text-zinc-500">
          <CalendarDays className="h-4 w-4 text-violet-500 shrink-0" />
          <span>
            Informe o período <strong>De – Até</strong> acima (digitando ou
            escolhendo no calendário) para visualizar e ajustar os dias da
            remessa.
          </span>
        </div>
      )}
    </div>
  );
}
