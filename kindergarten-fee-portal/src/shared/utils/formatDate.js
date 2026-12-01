import { format, parseISO, formatDistanceToNow, isValid } from 'date-fns'

/**
 * Format a date string into a human-readable format.
 * @param {string|Date} date - ISO date string or Date object
 * @param {string} fmt - date-fns format string (default: 'dd MMM yyyy')
 */
export function formatDate(date, fmt = 'dd MMM yyyy') {
  if (!date) return '—'
  try {
    const d = typeof date === 'string' ? parseISO(date) : date
    if (!isValid(d)) return '—'
    return format(d, fmt)
  } catch {
    return '—'
  }
}

/**
 * Returns relative time like "3 days ago", "in 2 days"
 */
export function formatRelative(date) {
  if (!date) return '—'
  try {
    const d = typeof date === 'string' ? parseISO(date) : date
    if (!isValid(d)) return '—'
    return formatDistanceToNow(d, { addSuffix: true })
  } catch {
    return '—'
  }
}

/**
 * Format date+time for logs
 */
export function formatDateTime(dateStr) {
  if (!dateStr) return '—'
  try {
    // Handle "2024-11-19 09:12" format
    const d = new Date(dateStr.replace(' ', 'T'))
    if (!isValid(d)) return dateStr
    return format(d, 'dd MMM yyyy, hh:mm a')
  } catch {
    return dateStr
  }
}
