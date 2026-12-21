import { expect, test } from '@playwright/test'
import { openDay, preparePage } from './helpers'

test('opens the empty day screen', async ({ page }) => {
  await preparePage(page)
  await openDay(page)

  await expect(page.getByRole('heading', { name: 'Переговорная' })).toBeVisible()
  await expect(page.getByText('На этот день броней нет')).toBeVisible()
})
