import { useState } from 'react'
import { DayPage } from './components/DayPage'
import styles from './App.module.css'

export default function App() {
  const [now] = useState(() => new Date())

  return (
    <div className={styles.shell}>
      <DayPage now={now} />
    </div>
  )
}
