import { expect, test } from '@playwright/test'

test('opens the empty day screen', async ({ page }) => {
  await page.goto('/')

  await expect(page.getByRole('heading', { name: 'Переговорная' })).toBeVisible()
  await expect(page.getByText('На этот день броней нет')).toBeVisible()
})
