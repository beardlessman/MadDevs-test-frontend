import { observer } from "mobx-react-lite";
import { useState } from "react";
import { formatIsoDate, parseIsoDate, shiftIsoDate } from "../../domain/time";
import { useCalendarStore } from "../../stores/useCalendarStore";
import { DatePickerPopover } from "./DatePickerPopover";
import styles from "./DayHeader.module.css";

const dateFormatter = new Intl.DateTimeFormat("ru-RU", {
  day: "numeric",
  month: "long",
  year: "numeric",
});

const weekdayFormatter = new Intl.DateTimeFormat("ru-RU", {
  weekday: "long",
});

export const DayHeader = observer(function DayHeader() {
  const store = useCalendarStore();
  const [pickerOpen, setPickerOpen] = useState(false);
  const selected = parseIsoDate(store.selectedDate);
  const dateLabel = selected
    ? dateFormatter.format(selected)
    : store.selectedDate;
  const weekdayLabel = selected ? weekdayFormatter.format(selected) : "";

  return (
    <header className={styles.header}>
      <div className={styles.intro}>
        <h1 id="day-page-title" className={styles.title}>
          Переговорная
        </h1>
        <button
          type="button"
          className={styles.bookButton}
          disabled={store.status !== "ready"}
          onClick={() => store.openCreate()}
        >
          Забронировать
        </button>
      </div>
      <div className={styles.toolbar}>
        <div className={styles.dateInfo}>
          <p className={styles.date}>{dateLabel}</p>
          <p className={styles.weekday}>{weekdayLabel}</p>
        </div>
        <div className={styles.dateControls}>
          <button
            type="button"
            className={styles.iconButton}
            aria-label="Предыдущий день"
            onClick={() => {
              void store.selectDate(shiftIsoDate(store.selectedDate, -1));
            }}
          >
            <svg className={styles.calendarIcon} viewBox="0 0 24 24" aria-hidden="true">
              <path d="M14 6 8 12l6 6" />
            </svg>
          </button>
          <button
            type="button"
            className={styles.calendarButton}
            aria-label="Выбор даты"
            aria-expanded={pickerOpen}
            aria-haspopup="dialog"
            onClick={() => setPickerOpen((open) => !open)}
          >
            <svg
              className={styles.calendarIcon}
              viewBox="0 0 24 24"
              aria-hidden="true"
            >
              <rect x="3" y="5" width="18" height="16" rx="2" />
              <path d="M3 10h18" />
              <path d="M8 3v4" />
              <path d="M16 3v4" />
            </svg>
          </button>
          {pickerOpen ? (
            <DatePickerPopover
              selectedDate={store.selectedDate}
              todayDate={formatIsoDate(store.now)}
              onSelect={(date) => {
                setPickerOpen(false);
                void store.selectDate(date);
              }}
              onClose={() => setPickerOpen(false)}
            />
          ) : null}
          <button
            type="button"
            className={styles.iconButton}
            aria-label="Следующий день"
            onClick={() => {
              void store.selectDate(shiftIsoDate(store.selectedDate, 1));
            }}
          >
            <svg className={styles.calendarIcon} viewBox="0 0 24 24" aria-hidden="true">
              <path d="m10 6 6 6-6 6" />
            </svg>
          </button>
        </div>
      </div>
    </header>
  );
});
