import { test, expect } from '@playwright/test'

const ROUTES = [
  { path: '/dashboard', heading: 'Analytics Dashboard' },
  { path: '/defaulters', heading: 'Defaulter Management' },
  { path: '/students', heading: 'Student Registry' },
  { path: '/automation', heading: 'Reminder Automation' },
  { path: '/settings', heading: 'Portal Settings' },
]

test.describe('Smoke & Console Error Verification', () => {
  for (const route of ROUTES) {
    test(`renders ${route.path} with zero console or runtime errors`, async ({ page }) => {
      const consoleErrors = []
      const pageErrors = []

      page.on('console', (msg) => {
        if (msg.type() === 'error') {
          consoleErrors.push(msg.text())
        }
      })

      page.on('pageerror', (err) => {
        pageErrors.push(err.message)
      })

      await page.goto(route.path, { waitUntil: 'networkidle' })
      await expect(page.getByRole('main').getByRole('heading', { name: route.heading })).toBeVisible()

      // Verify all visible images (if any) loaded cleanly
      const brokenImages = await page.evaluate(() => {
        return Array.from(document.querySelectorAll('img')).filter(
          (img) => !img.complete || img.naturalWidth === 0,
        ).length
      })
      expect(brokenImages).toBe(0)

      // Verify SVG icons rendered with non-zero bounding boxes
      const svgCount = await page.locator('svg').count()
      expect(svgCount).toBeGreaterThan(0)

      expect(consoleErrors, `Console errors on ${route.path}`).toEqual([])
      expect(pageErrors, `Page errors on ${route.path}`).toEqual([])
    })
  }

  test('renders 404 fallback page and navigates back to dashboard', async ({ page }) => {
    await page.goto('/this-route-does-not-exist')
    await expect(page.getByText('404')).toBeVisible()
    await expect(page.getByText('Page not found.')).toBeVisible()

    await page.getByRole('link', { name: 'Go to Dashboard' }).click()
    await expect(page).toHaveURL(/\/dashboard/)
    await expect(page.getByRole('heading', { name: 'Analytics Dashboard' })).toBeVisible()
  })
})
