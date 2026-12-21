import { expect, test } from '@playwright/test'
import {
  PAST_WEEKDAY_LABEL,
  TODAY_LABEL,
  WEEKEND_LABEL,
  createBookingFromSlot,
  openDay,
  preparePage,
  selectDate,
} from './helpers'

test.describe('booking scenarios', () => {
  test('creates a booking from an hourly slot', async ({ page }) => {
    await preparePage(page)
    await openDay(page)

    await expect(page.getByText(TODAY_LABEL)).toBeVisible()
    await expect(page.getByText('На этот день броней нет')).toBeVisible()

    await page.getByRole('button', { name: '11:00–12:00' }).click()
    await expect(page.getByRole('dialog', { name: 'Новая бронь' })).toBeVisible()
    await expect(page.getByLabel('Время начала')).toHaveValue('11:00')
    await expect(page.getByLabel('Время окончания')).toHaveValue('12:00')

    await page.getByLabel('Название').fill('Синк')
    await page.getByRole('button', { name: 'Сохранить' }).click()

    await expect(page.getByRole('button', { name: 'Синк, 11:00–12:00' })).toBeVisible()
    await expect(page.getByRole('dialog', { name: 'Новая бронь' })).toHaveCount(0)
    await expect(page.getByText('На этот день броней нет')).toHaveCount(0)
  })

  test('edits booking title and time', async ({ page }) => {
    await preparePage(page)
    await openDay(page)
    await createBookingFromSlot(page, '11:00–12:00', 'Синк')
    await expect(page.getByRole('button', { name: 'Синк, 11:00–12:00' })).toBeVisible()

    await page.getByRole('button', { name: 'Синк, 11:00–12:00' }).click()
    await expect(page.getByRole('dialog', { name: 'Редактирование брони' })).toBeVisible()

    await page.getByLabel('Название').fill('Планёрка')
    await page.getByLabel('Время начала').fill('13:00')
    await page.getByLabel('Время окончания').fill('14:00')
    await page.getByRole('button', { name: 'Сохранить' }).click()

    await expect(page.getByRole('button', { name: 'Планёрка, 13:00–14:00' })).toBeVisible()
    await expect(page.getByRole('button', { name: 'Синк, 11:00–12:00' })).toHaveCount(0)
  })

  test('deletes a booking only after confirmation', async ({ page }) => {
    await preparePage(page)
    await openDay(page)
    await createBookingFromSlot(page, '11:00–12:00', 'Синк')
    await expect(page.getByRole('button', { name: 'Синк, 11:00–12:00' })).toBeVisible()

    await page.getByRole('button', { name: 'Синк, 11:00–12:00' }).click()
    await page.getByRole('button', { name: 'Удалить' }).click()

    await expect(page.getByRole('dialog', { name: 'Удалить бронь?' })).toBeVisible()
    await page.getByRole('button', { name: 'Отмена' }).click()
    await expect(page.getByRole('dialog', { name: 'Удалить бронь?' })).toHaveCount(0)
    await expect(page.getByRole('button', { name: 'Синк, 11:00–12:00' })).toBeVisible()

    await page.getByRole('button', { name: 'Удалить' }).click()
    await page.getByRole('button', { name: 'Удалить бронь' }).click()

    await expect(page.getByText('На этот день броней нет')).toBeVisible()
    await expect(page.getByRole('button', { name: 'Синк, 11:00–12:00' })).toHaveCount(0)
    await expect(page.getByRole('dialog')).toHaveCount(0)
  })

  test('shows a past date without allowing creation', async ({ page }) => {
    await preparePage(page, {
      bookings: [
        {
          id: 'past-booking',
          date: '2026-12-18',
          start: '11:00',
          end: '12:00',
          title: 'Ретро',
        },
      ],
    })
    await openDay(page)
    await selectDate(page, PAST_WEEKDAY_LABEL)

    await expect(page.getByText('пятница')).toBeVisible()
    await expect(page.getByRole('button', { name: 'Ретро, 11:00–12:00' })).toBeVisible()
    await expect(page.getByRole('button', { name: '11:00–12:00', exact: true })).toBeDisabled()

    await page.getByRole('button', { name: '11:00–12:00', exact: true }).click({ force: true })
    await expect(page.getByRole('dialog', { name: 'Новая бронь' })).toHaveCount(0)
  })

  test('shows a weekend without allowing creation', async ({ page }) => {
    await preparePage(page, {
      bookings: [
        {
          id: 'weekend-booking',
          date: '2026-12-19',
          start: '11:00',
          end: '12:00',
          title: 'Дежурство',
        },
      ],
    })
    await openDay(page)
    await page.getByRole('button', { name: 'Предыдущий день' }).click()
    await page.getByRole('button', { name: 'Предыдущий день' }).click()
    await expect(page.getByText(WEEKEND_LABEL)).toBeVisible()

    await expect(page.getByText('суббота')).toBeVisible()
    await expect(page.getByRole('button', { name: 'Дежурство, 11:00–12:00' })).toBeVisible()
    await expect(page.getByRole('button', { name: '11:00–12:00', exact: true })).toBeDisabled()

    await page.getByRole('button', { name: '11:00–12:00', exact: true }).click({ force: true })
    await expect(page.getByRole('dialog', { name: 'Новая бронь' })).toHaveCount(0)
  })

  test('keeps form data after a 409 conflict', async ({ page }) => {
    await preparePage(page)
    await openDay(page)

    await page.getByRole('button', { name: '11:00–12:00' }).click()
    await page.getByLabel('Название').fill('Синк')
    await page.getByLabel('Время начала').fill('11:30')
    await page.getByLabel('Время окончания').fill('12:30')

    await page.evaluate(() => {
      window.__BOOKINGS_TRIGGER_CONFLICT__?.()
    })
    await page.getByRole('button', { name: 'Сохранить' }).click()

    await expect(
      page.getByText('Не удалось сохранить изменения из-за конфликта. Попробуйте ещё раз.'),
    ).toBeVisible()
    await expect(page.getByRole('dialog', { name: 'Новая бронь' })).toBeVisible()
    await expect(page.getByLabel('Название')).toHaveValue('Синк')
    await expect(page.getByLabel('Время начала')).toHaveValue('11:30')
    await expect(page.getByLabel('Время окончания')).toHaveValue('12:30')
    await expect(page.getByRole('button', { name: 'Синк, 11:30–12:30' })).toHaveCount(0)
  })

  test('keeps bookings after reload', async ({ page }) => {
    await preparePage(page)
    await openDay(page)
    await createBookingFromSlot(page, '11:00–12:00', 'Синк')
    await expect(page.getByRole('button', { name: 'Синк, 11:00–12:00' })).toBeVisible()

    await page.reload()

    await expect(page.getByRole('button', { name: 'Синк, 11:00–12:00' })).toBeVisible()
    await expect(page.getByText('На этот день броней нет')).toHaveCount(0)
  })
})
