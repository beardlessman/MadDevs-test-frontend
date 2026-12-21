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
