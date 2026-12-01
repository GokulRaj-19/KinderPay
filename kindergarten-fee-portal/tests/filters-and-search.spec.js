import { test, expect } from '@playwright/test'

test.describe('Filters, Search & Empty States', () => {
  test('Defaulters search, class tabs, status filter, and clear filters', async ({ page }) => {
    await page.goto('/defaulters', { waitUntil: 'networkidle' })
    await expect(page.getByText('Vihaan Krishnan')).toBeVisible()

    // Debounced search
    const searchInput = page.getByPlaceholder('Search student, ID, parent…')
    await searchInput.fill('Diya Deshmukh')
    await expect(page.getByText('Diya Deshmukh')).toBeVisible({ timeout: 2000 })
    await expect(page.getByText('Vihaan Krishnan')).toHaveCount(0)

    // Clear filters resets list
    await page.getByRole('button', { name: 'Clear filters' }).click()
    await expect(page.getByText('Vihaan Krishnan')).toBeVisible({ timeout: 2000 })

    // Class tab filter
    await page.getByRole('button', { name: 'UKG', exact: true }).click()
    await expect(page.getByText('Vihaan Krishnan')).toBeVisible({ timeout: 2000 })
    await expect(page.getByText('Diya Deshmukh')).toHaveCount(0)

    // Status filter leading to empty state
    await page.locator('select').first().selectOption('Upcoming')
    await expect(page.getByText('No defaulters match the current filters.')).toBeVisible({
      timeout: 2000,
    })
  })

  test('Class Details drill-down and debounced search', async ({ page }) => {
    await page.goto('/classes', { waitUntil: 'networkidle' })
    await expect(page.getByRole('heading', { name: 'Pre-KG' })).toBeVisible()
    await expect(page.getByRole('heading', { name: 'LKG' })).toBeVisible()
    await expect(page.getByRole('heading', { name: 'UKG' })).toBeVisible()

    // Open Pre-KG class via View Students button
    await page.getByRole('button', { name: 'View Students' }).first().click()
    await expect(page.getByText('Reyansh Gupta')).toBeVisible({ timeout: 2000 })
    await expect(page.getByText('Diya Deshmukh')).toHaveCount(0)

    // Search for non-existent student -> empty state
    await page.getByPlaceholder('Search student, ID, parent…').fill('ZZZZ_NO_MATCH')
    await expect(page.getByText('No students found. Add your first student!')).toBeVisible({
      timeout: 2000,
    })
  })
})
