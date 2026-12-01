import { test, expect } from '@playwright/test'

test.describe('Modals, Drawers, Validation & State Workflows', () => {
  test('Student form validation, long text handling, and adding a student updates registry', async ({
    page,
  }) => {
    await page.goto('/students', { waitUntil: 'networkidle' })
    await expect(page.getByText('Aryan Sharma')).toBeVisible()

    // Open Add Student modal
    await page.getByRole('button', { name: 'Add Student' }).click()
    await expect(page.getByRole('heading', { name: 'Add New Student' })).toBeVisible()

    // Trigger required field validation
    await page.locator('form, div').getByRole('button', { name: 'Add Student' }).last().click()
    await expect(page.getByText('Required').first()).toBeVisible()
    await expect(page.getByText('Enter valid 10-digit number')).toBeVisible()

    // Fill invalid email
    await page.getByPlaceholder("Student's full name").fill('Kavya Subramanian With A Very Long Name')
    await page.getByPlaceholder('Full name', { exact: true }).fill('Meenakshi Subramanian')
    await page.getByPlaceholder('10-digit mobile').fill('9876543219')
    await page.getByPlaceholder('parent@email.com').fill('invalid-email')
    await page.locator('div').getByRole('button', { name: 'Add Student' }).last().click()
    await expect(page.getByText('Invalid email')).toBeVisible()

    // Fix email and submit
    await page.getByPlaceholder('parent@email.com').fill('meenakshi@email.com')
    await page.locator('div').getByRole('button', { name: 'Add Student' }).last().click()

    await expect(page.getByText('Kavya Subramanian With A Very Long Name')).toBeVisible({
      timeout: 3000,
    })
  })

  test('Editable class options modal updates tabs in Student Registry', async ({ page }) => {
    await page.goto('/students', { waitUntil: 'networkidle' })

    await page.getByTitle('Edit class options').click()
    await expect(page.getByRole('heading', { name: 'Edit Classes' })).toBeVisible()

    await page.getByPlaceholder('Add new class (e.g. Nursery)').fill('Nursery')
    await page.getByRole('button', { name: 'Add', exact: true }).click()
    await page.getByRole('button', { name: 'Save Classes' }).click()

    await expect(page.getByRole('button', { name: 'Nursery', exact: true })).toBeVisible()
  })

  test('Defaulters bulk selection, ledger drawer Esc close, and offline payment update', async ({
    page,
  }) => {
    await page.goto('/defaulters', { waitUntil: 'networkidle' })
    await expect(page.getByText('Aryan Sharma')).toBeVisible()

    // Row checkbox shows BulkActionsBar
    const firstRowCheckbox = page.locator('tbody tr').first().locator('input[type="checkbox"]')
    await firstRowCheckbox.check()
    await expect(page.getByText('1 selected')).toBeVisible()

    // Click row to open StudentLedgerDrawer
    await page.getByText('Aryan Sharma').click()
    await expect(page.getByRole('heading', { name: /Ledger — Aryan Sharma/ })).toBeVisible({
      timeout: 3000,
    })

    // Close drawer via Escape key
    await page.keyboard.press('Escape')
    await expect(page.getByRole('heading', { name: /Ledger — Aryan Sharma/ })).toBeHidden()

    // Open OfflinePaymentModal and record partial payment
    const firstRow = page.locator('tbody tr').first()
    await firstRow.getByTitle('Record Payment').click()
    await expect(page.getByRole('heading', { name: /Record Payment — Aryan Sharma/ })).toBeVisible()

    const amountInput = page.getByPlaceholder('Enter amount')
    await amountInput.fill('5000')
    await page.getByRole('button', { name: 'Record Payment' }).last().click()

    // Amount due updates from ₹18,500 to ₹13,500
    await expect(page.getByText('₹13,500')).toBeVisible({ timeout: 3000 })
  })

  test('Automation rule toggle, EditRuleModal, and live template preview', async ({ page }) => {
    await page.goto('/automation', { waitUntil: 'networkidle' })
    await expect(page.getByText('7-Day Pre-Due Reminder')).toBeVisible()

    // Edit rule
    await page.locator('tbody tr').first().getByTitle('Edit rule').click()
    await expect(page.getByRole('heading', { name: /Edit Rule/ })).toBeVisible()
    const nameInput = page.locator('.z-50 input[type="text"]').first()
    await nameInput.fill('7-Day Pre-Due Reminder (Updated)')
    await page.getByRole('button', { name: 'Save Rule' }).click()
    await expect(page.getByText('7-Day Pre-Due Reminder (Updated)')).toBeVisible({ timeout: 3000 })

    // Switch to Templates tab and verify live preview updates
    await page.getByRole('button', { name: 'Templates' }).click()
    const editor = page.getByPlaceholder('Write your message template here…')
    await editor.fill('Hello {parent_name}, ₹{amount} due for {student_name}.')
    await expect(page.getByText('Hello Rahul Sharma, ₹18,500 due for Aryan Sharma.')).toBeVisible()
  })
})
