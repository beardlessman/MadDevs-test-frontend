import { useState } from 'react'
import { createCalendarStore } from './app/createCalendarStore'
import { DayPage } from './components/DayPage/DayPage'
import { StoreProvider } from './stores/StoreContext.tsx'
import styles from './App.module.css'

export default function App() {
  const [store] = useState(createCalendarStore)

  return (
    <StoreProvider store={store}>
      <div className={styles.shell}>
        <DayPage />
      </div>
    </StoreProvider>
  )
}
