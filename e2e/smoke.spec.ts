import { expect, test } from '@playwright/test'

test('opens the empty day screen', async ({ page }) => {
  await page.addInitScript(() => {
    window.localStorage.clear()
    window.__BOOKINGS_RANDOM__ = () => 1
  })
  await page.goto('/')

  await expect(page.getByRole('heading', { name: 'Переговорная' })).toBeVisible()
  await expect(page.getByText('На этот день броней нет')).toBeVisible()
})
