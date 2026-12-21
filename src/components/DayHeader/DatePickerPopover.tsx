import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { getCalendarMonthDays, isWeekendDate, parseIsoDate } from "../../domain/time";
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

  useLayoutEffect(() => {
    const popover = popoverRef.current;
    if (!popover) {
      return;
    }

    popover.style.transform = "";
    const rect = popover.getBoundingClientRect();
    const padding = 8;
    let shiftX = 0;
    let shiftY = 0;

    if (rect.left < padding) {
      shiftX = padding - rect.left;
    } else if (rect.right > window.innerWidth - padding) {
      shiftX = window.innerWidth - padding - rect.right;
    }

    if (rect.bottom > window.innerHeight - padding) {
      shiftY = window.innerHeight - padding - rect.bottom;
    }
    if (rect.top + shiftY < padding) {
      shiftY = padding - rect.top;
    }

    if (shiftX !== 0 || shiftY !== 0) {
      popover.style.transform = `translate(${shiftX}px, ${shiftY}px)`;
    }
  }, [visibleMonth.monthIndex, visibleMonth.year]);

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
    function isInsidePicker(target: EventTarget | null): boolean {
      return target instanceof Node && Boolean(popoverRef.current?.contains(target));
    }

    function isPickerToggle(target: EventTarget | null): boolean {
      return (
        target instanceof Element &&
        Boolean(target.closest('[aria-label="Выбор даты"]'))
      );
    }

    function handlePointerDown(event: PointerEvent): void {
      if (isInsidePicker(event.target) || isPickerToggle(event.target)) {
        return;
      }

      event.preventDefault();
      event.stopPropagation();
      onClose();

      let fallbackId = 0;

      const swallowClick = (clickEvent: Event): void => {
        clickEvent.preventDefault();
        clickEvent.stopPropagation();
        stopSwallowing();
      };

      const stopSwallowing = (): void => {
        window.clearTimeout(fallbackId);
        document.removeEventListener("click", swallowClick, true);
        document.removeEventListener("pointerup", handlePointerUp, true);
        document.removeEventListener("pointercancel", handlePointerUp, true);
        document.removeEventListener("pointerdown", handleNextPointerDown, true);
      };

      const handlePointerUp = (): void => {
        document.addEventListener("pointerdown", handleNextPointerDown, true);
        fallbackId = window.setTimeout(stopSwallowing, 1000);
      };

      const handleNextPointerDown = (): void => {
        stopSwallowing();
      };

      document.addEventListener("click", swallowClick, true);
      document.addEventListener("pointerup", handlePointerUp, true);
      document.addEventListener("pointercancel", handlePointerUp, true);
    }

    document.addEventListener("pointerdown", handlePointerDown, true);

    return () => {
      document.removeEventListener("pointerdown", handlePointerDown, true);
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
          const weekend = isWeekendDate(date);
          const label = parsed ? dayFormatter.format(parsed) : date;

          return (
            <button
              key={date}
              ref={date === selectedDate && !weekend ? selectedDayRef : undefined}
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
              disabled={weekend}
              onClick={() => {
                if (!weekend) {
                  onSelect(date);
                }
              }}
            >
              {parsed ? parsed.getDate() : date}
            </button>
          );
        })}
      </div>
    </div>
  );
}
