import type { ReactNode } from 'react'
import type { CalendarStore } from './CalendarStore'
import { CalendarStoreContext } from './calendarStoreContext'

type StoreProviderProps = {
  store: CalendarStore
  children: ReactNode
}

export function StoreProvider({ store, children }: StoreProviderProps) {
  return (
    <CalendarStoreContext.Provider value={store}>{children}</CalendarStoreContext.Provider>
  )
}
