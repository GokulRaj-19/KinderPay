import { test, expect } from '@playwright/test'

const PAGES = ['/dashboard', '/defaulters', '/students', '/automation', '/settings']

test.describe('Responsive Layout & Overflow Checks', () => {
  for (const route of PAGES) {
    test(`no horizontal document overflow on ${route}`, async ({ page }) => {
      await page.goto(route, { waitUntil: 'networkidle' })
      // Wait for mock data tables/cards to finish loading
      await page.waitForTimeout(500)

      const overflow = await page.evaluate(() => {
        return document.documentElement.scrollWidth > document.documentElement.clientWidth
      })
      expect(overflow, `Horizontal overflow detected on ${route}`).toBe(false)
    })
  }

  test('sidebar collapse toggle adjusts layout width cleanly', async ({ page, isMobile }) => {
    test.skip(isMobile, 'Sidebar collapse check targets desktop/tablet layout')

    await page.goto('/students', { waitUntil: 'networkidle' })
    const aside = page.locator('aside')
    await expect(aside).toHaveClass(/w-60/)

    // Click collapse button
    await page.getByTitle('Collapse sidebar').click()
    await expect(aside).toHaveClass(/w-16/)

    // Expand back
    await page.getByTitle('Expand sidebar').click()
    await expect(aside).toHaveClass(/w-60/)
  })

  test('tables remain horizontally scrollable inside container on mobile', async ({ page, isMobile }) => {
    test.skip(!isMobile, 'Mobile-only table container scroll check')

    await page.goto('/defaulters', { waitUntil: 'networkidle' })
    await expect(page.getByText('Aryan Sharma')).toBeVisible()

    const docOverflow = await page.evaluate(() => {
      return document.documentElement.scrollWidth > document.documentElement.clientWidth
    })
    expect(docOverflow).toBe(false)
  })
})
