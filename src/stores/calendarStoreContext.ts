import { createContext } from 'react'
import type { CalendarStore } from './CalendarStore'

export const CalendarStoreContext = createContext<CalendarStore | null>(null)
