import { useContext } from 'react'
import { CalendarStoreContext } from './calendarStoreContext'
import type { CalendarStore } from './CalendarStore'

export function useCalendarStore(): CalendarStore {
  const store = useContext(CalendarStoreContext)
  if (!store) {
    throw new Error('Календарь используется вне StoreProvider')
  }

  return store
}
