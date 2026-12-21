import { useEffect, useRef, useState } from "react";
import { getCalendarMonthDays, parseIsoDate } from "../../domain/time";
import { useModalFocus } from "../modal/useModalFocus";
import styles from "./DayHeader.module.css";

const WEEKDAY_LABELS = ["пн", "вт", "ср", "чт", "пт", "сб", "вс"];

const monthFormatter = new Intl.DateTimeFormat("ru-RU", {
  month: "long",
  year: "numeric",
});

const dayFormatter = new Intl.DateTimeFormat("ru-RU", {
  day: "numeric",
  month: "long",
  year: "numeric",
});

type DatePickerPopoverProps = {
  selectedDate: string;
  todayDate: string;
  onSelect: (date: string) => void;
  onClose: () => void;
};

function pickerDayClassName(
  date: string,
  selectedDate: string,
  todayDate: string,
  inMonth: boolean,
): string {
  const classNames = [styles.pickerDay];
  if (!inMonth) {
    classNames.push(styles.pickerDayMuted);
  }
  if (date === todayDate) {
    classNames.push(styles.pickerDayToday);
  }
  if (date === selectedDate) {
    classNames.push(styles.pickerDaySelected);
  }
  return classNames.filter((className): className is string => Boolean(className)).join(" ");
}

export function DatePickerPopover({
  selectedDate,
  todayDate,
  onSelect,
  onClose,
}: DatePickerPopoverProps) {
  const selected = parseIsoDate(selectedDate);
  const [visibleMonth, setVisibleMonth] = useState({
    year: selected?.getFullYear() ?? 2026,
    monthIndex: selected?.getMonth() ?? 0,
  });
  const popoverRef = useRef<HTMLDivElement>(null);
  const selectedDayRef = useRef<HTMLButtonElement>(null);
  const days = getCalendarMonthDays(visibleMonth.year, visibleMonth.monthIndex);

  useModalFocus({
    active: true,
    containerRef: popoverRef,
    initialFocusRef: selectedDayRef,
    onEscape: onClose,
  });
  const monthLabel = monthFormatter.format(
    new Date(visibleMonth.year, visibleMonth.monthIndex, 1),
  );

  useEffect(() => {
    function handlePointerDown(event: MouseEvent): void {
      const target = event.target;
      if (!(target instanceof Node)) {
        return;
      }
      if (popoverRef.current?.contains(target)) {
        return;
      }
      if (
        target instanceof Element &&
        target.closest('[aria-label="Выбор даты"]')
      ) {
        return;
      }
      onClose();
    }

    document.addEventListener("mousedown", handlePointerDown);

    return () => {
      document.removeEventListener("mousedown", handlePointerDown);
    };
  }, [onClose]);

  function shiftVisibleMonth(delta: number): void {
    setVisibleMonth((current) => {
      const next = new Date(current.year, current.monthIndex + delta, 1);
      return {
        year: next.getFullYear(),
        monthIndex: next.getMonth(),
      };
    });
  }

  return (
    <div
      ref={popoverRef}
      className={styles.pickerPopover}
      role="dialog"
      aria-label="Выбор даты"
      tabIndex={-1}
    >
      <div className={styles.pickerHeader}>
        <button
          type="button"
          className={styles.iconButton}
          aria-label="Предыдущий месяц"
          onClick={() => shiftVisibleMonth(-1)}
        >
          <svg className={styles.calendarIcon} viewBox="0 0 24 24" aria-hidden="true">
            <path d="M14 6 8 12l6 6" />
          </svg>
        </button>
        <p className={styles.pickerMonth}>{monthLabel}</p>
        <button
          type="button"
          className={styles.iconButton}
          aria-label="Следующий месяц"
          onClick={() => shiftVisibleMonth(1)}
        >
          <svg className={styles.calendarIcon} viewBox="0 0 24 24" aria-hidden="true">
            <path d="m10 6 6 6-6 6" />
          </svg>
        </button>
      </div>
      <div className={styles.pickerWeekdays}>
        {WEEKDAY_LABELS.map((label) => (
          <span key={label}>{label}</span>
        ))}
      </div>
      <div className={styles.pickerGrid}>
        {days.map((date) => {
          const parsed = parseIsoDate(date);
          const inMonth = parsed?.getMonth() === visibleMonth.monthIndex;
          const label = parsed ? dayFormatter.format(parsed) : date;

          return (
            <button
              key={date}
              ref={date === selectedDate ? selectedDayRef : undefined}
              type="button"
              className={pickerDayClassName(
                date,
                selectedDate,
                todayDate,
                Boolean(inMonth),
              )}
              aria-label={label}
              aria-pressed={date === selectedDate}
              aria-current={date === todayDate ? "date" : undefined}
              onClick={() => onSelect(date)}
            >
              {parsed ? parsed.getDate() : date}
            </button>
          );
        })}
      </div>
    </div>
  );
}
