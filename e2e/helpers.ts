import type { Page } from '@playwright/test'

export const FROZEN_NOW = new Date(2026, 11, 21, 10, 15, 0)
export const TODAY_LABEL = '21 декабря 2026 г.'
export const PAST_WEEKDAY_LABEL = '18 декабря 2026 г.'
export const WEEKEND_LABEL = '19 декабря 2026 г.'
export const BOOKINGS_STORAGE_KEY = 'maddevs.bookings'

type SeedBooking = {
  id: string
  date: string
  start: string
  end: string
  title: string
}

type PreparePageOptions = {
  bookings?: SeedBooking[]
}

export async function preparePage(
  page: Page,
  options: PreparePageOptions = {},
): Promise<void> {
  await page.clock.install({ time: FROZEN_NOW })
  await page.addInitScript(
    ({ bookings, storageKey }) => {
      const preparedKey = 'maddevs.e2e.prepared'
      if (window.sessionStorage.getItem(preparedKey) !== '1') {
        window.localStorage.clear()
        if (bookings.length > 0) {
          window.localStorage.setItem(storageKey, JSON.stringify(bookings))
        }
        window.sessionStorage.setItem(preparedKey, '1')
      }

      let remainingConflicts = 0
      window.__BOOKINGS_RANDOM__ = () => {
        if (remainingConflicts > 0) {
          remainingConflicts -= 1
          return 0
        }
        return 1
      }
      window.__BOOKINGS_TRIGGER_CONFLICT__ = () => {
        remainingConflicts = 1
      }
    },
    {
      bookings: options.bookings ?? [],
      storageKey: BOOKINGS_STORAGE_KEY,
    },
  )
}

export async function openDay(page: Page): Promise<void> {
  await page.goto('/')
  await page.getByRole('heading', { name: 'Переговорная' }).waitFor()
}

export async function selectDate(page: Page, dateLabel: string): Promise<void> {
  await page.getByRole('button', { name: 'Выбор даты' }).click()
  await page.getByRole('dialog', { name: 'Выбор даты' }).getByRole('button', { name: dateLabel }).click()
  await page.getByText(dateLabel).waitFor()
}

export async function createBookingFromSlot(
  page: Page,
  slotName: string,
  title: string,
): Promise<void> {
  await page.getByRole('button', { name: slotName }).click()
  await page.getByRole('dialog', { name: 'Новая бронь' }).waitFor()
  await page.getByLabel('Название').fill(title)
  await page.getByRole('button', { name: 'Сохранить' }).click()
}

declare global {
  interface Window {
    __BOOKINGS_RANDOM__?: () => number
    __BOOKINGS_TRIGGER_CONFLICT__?: () => void
  }
}
