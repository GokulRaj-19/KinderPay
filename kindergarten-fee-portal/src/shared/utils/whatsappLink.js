import { formatCurrency } from './formatCurrency'
import { formatDate } from './formatDate'

/**
 * Format a 10-digit Indian phone number into E.164 digits for wa.me links.
 */
export function formatWhatsAppPhone(phone, countryCode = '91') {
  const digits = String(phone || '').replace(/\D/g, '')
  if (digits.length === 10) return `${countryCode}${digits}`
  return digits
}

/**
 * Build a pre-filled fee reminder message for a student/defaulter row.
 */
export function buildFeeReminderText(
  student,
  customNote = '',
  templateId = 'friendly_reminder',
) {
  if (!student) return ''
  const parent = student.parentName || 'Parent'
  const amount = formatCurrency(student.amountDue ?? student.outstanding ?? 0)
  const cls = student.section ? `${student.class}-${student.section}` : student.class
  const due = student.dueDate ? formatDate(student.dueDate) : 'the due date'

  let msg
  if (templateId === 'due_today') {
    msg = `URGENT: Dear ${parent}, the fee of ${amount} for ${student.name} (${cls}) is due TODAY (${due}). Kindly complete the payment at the earliest. - Sunshine Kindergarten`
  } else if (templateId === 'gentle_followup') {
    msg = `Hello ${parent}, this is a gentle follow-up from Sunshine Kindergarten regarding the pending fee of ${amount} for ${student.name} (${cls}), which was due on ${due}. Please let us know if you need any assistance.`
  } else if (templateId === 'escalation') {
    msg = `IMPORTANT NOTICE: Dear ${parent}, the fee of ${amount} for ${student.name} (${cls}) has been overdue since ${due}. Kindly clear the dues immediately to avoid late fees. - Sunshine Kindergarten`
  } else {
    msg = `Hello ${parent}, this is a friendly reminder from Sunshine Kindergarten that the fee of ${amount} for ${student.name} (${cls}) is due on ${due}.`
  }

  if (customNote?.trim()) {
    msg += `\n\nNote: ${customNote.trim()}`
  }
  return msg
}

/**
 * Trigger a whatsapp:// link without navigating away from the current page.
 */
export function openWhatsAppApp(phone, message) {
  const url = buildWhatsAppUrl(phone, message)
  if (url === '#') return false
  const link = document.createElement('a')
  link.href = url
  link.style.display = 'none'
  document.body.appendChild(link)
  link.click()
  document.body.removeChild(link)
  return true
}

/**
 * Generate a direct WhatsApp Desktop protocol URL (opens in the logged-in WhatsApp app with no new browser tabs).
 */
export function buildWhatsAppUrl(phone, message) {
  const digits = formatWhatsAppPhone(phone)
  if (!digits) return '#'
  return `whatsapp://send?phone=${digits}&text=${encodeURIComponent(message || '')}`
}
