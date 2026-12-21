import { expect, test } from '@playwright/test'
import { openDay, preparePage } from './helpers'

test('opens the empty day screen', async ({ page }) => {
  await preparePage(page)
  await openDay(page)

  await expect(page.getByRole('heading', { name: 'Переговорная' })).toBeVisible()
  await expect(page.getByText('На этот день броней нет')).toBeVisible()
})

test('keeps the empty-day stub below the hourly grid on a narrow screen', async ({
  page,
}) => {
  await page.setViewportSize({ width: 390, height: 844 })
  await preparePage(page)
  await openDay(page)

  const empty = page.getByText('На этот день броней нет')
  await expect(empty).toBeVisible()
  await empty.scrollIntoViewIfNeeded()

  const lastHour = page.locator('[aria-hidden="true"] span', { hasText: '18:00' })
  const lastHourBox = await lastHour.boundingBox()
  const emptyBox = await empty.boundingBox()

  expect(lastHourBox).not.toBeNull()
  expect(emptyBox).not.toBeNull()
  if (!lastHourBox || !emptyBox) {
    return
  }

  expect(emptyBox.y).toBeGreaterThanOrEqual(lastHourBox.y + lastHourBox.height)
})

test('keeps the date picker inside a 320px viewport', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 568 })
  await preparePage(page)
  await openDay(page)

  await page.getByRole('button', { name: 'Выбор даты' }).click()
  const picker = page.getByRole('dialog', { name: 'Выбор даты' })
  await expect(picker).toBeVisible()

  const box = await picker.boundingBox()
  expect(box).not.toBeNull()
  if (!box) {
    return
  }

  expect(box.x).toBeGreaterThanOrEqual(0)
  expect(box.y).toBeGreaterThanOrEqual(0)
  expect(box.x + box.width).toBeLessThanOrEqual(320)
  expect(box.y + box.height).toBeLessThanOrEqual(568)
})

test('keeps the date picker inside a 360px viewport for a long month name', async ({
  page,
}) => {
  await page.setViewportSize({ width: 360, height: 740 })
  await page.clock.install({ time: new Date(2026, 8, 21, 10, 15) })
  await page.addInitScript(() => {
    window.__BOOKINGS_RANDOM__ = () => 1
  })
  await page.goto('/')
  await page.getByRole('heading', { name: 'Переговорная' }).waitFor()

  await page.getByRole('button', { name: 'Выбор даты' }).click()
  const picker = page.getByRole('dialog', { name: 'Выбор даты' })
  await expect(picker.getByText('сентябрь 2026 г.')).toBeVisible()

  const box = await picker.boundingBox()
  expect(box).not.toBeNull()
  if (!box) {
    return
  }

  expect(box.x).toBeGreaterThanOrEqual(0)
  expect(box.x + box.width).toBeLessThanOrEqual(360)

  const book = page.getByRole('button', { name: 'Забронировать' })
  const bookBox = await book.boundingBox()
  expect(bookBox).not.toBeNull()
  if (!bookBox) {
    return
  }
  expect(bookBox.x).toBeGreaterThanOrEqual(0)
  expect(bookBox.x + bookBox.width).toBeLessThanOrEqual(360)
})

test('shows title and time on a 30-minute booking', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 })
  await preparePage(page, {
    bookings: [
      {
        id: 'short',
        date: '2026-12-21',
        start: '11:00',
        end: '11:30',
        title: 'Синк 30 минут',
      },
    ],
  })
  await openDay(page)

  const block = page.getByRole('button', { name: 'Синк 30 минут, 11:00–11:30' })
  await expect(block).toBeVisible()
  const time = block.getByText('11:00–11:30')
  await expect(time).toBeVisible()

  const blockBox = await block.boundingBox()
  const timeBox = await time.boundingBox()
  expect(blockBox).not.toBeNull()
  expect(timeBox).not.toBeNull()
  if (!blockBox || !timeBox) {
    return
  }

  expect(timeBox.y).toBeGreaterThanOrEqual(blockBox.y)
  expect(timeBox.y + timeBox.height).toBeLessThanOrEqual(blockBox.y + blockBox.height + 1)
})
