import styles from './DayPage.module.css'

type DayPageProps = {
  now: Date
}

const dateFormatter = new Intl.DateTimeFormat('ru-RU', {
  day: 'numeric',
  month: 'long',
  year: 'numeric',
})

const weekdayFormatter = new Intl.DateTimeFormat('ru-RU', {
  weekday: 'long',
})

export function DayPage({ now }: DayPageProps) {
  return (
    <section className={styles.page} aria-labelledby="day-page-title">
      <header className={styles.header}>
        <p className={styles.kicker}>Бронирование комнаты</p>
        <h1 id="day-page-title" className={styles.title}>
          Переговорная
        </h1>
        <p className={styles.date}>{dateFormatter.format(now)}</p>
        <p className={styles.weekday}>{weekdayFormatter.format(now)}</p>
      </header>
      <div className={styles.body}>
        <p className={styles.empty}>На этот день броней нет</p>
      </div>
    </section>
  )
}
