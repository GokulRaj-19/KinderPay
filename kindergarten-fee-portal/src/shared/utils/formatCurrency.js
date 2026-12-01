/**
 * Format a number as Indian Rupee currency.
 * Uses tabular-nums-friendly output with ₹ symbol.
 */
export function formatCurrency(amount, options = {}) {
  const { compact = false, showSymbol = true } = options

  if (amount === null || amount === undefined || isNaN(amount)) return '—'

  if (compact) {
    if (amount >= 100000) {
      return `${showSymbol ? '₹' : ''}${(amount / 100000).toFixed(2)}L`
    }
    if (amount >= 1000) {
      return `${showSymbol ? '₹' : ''}${(amount / 1000).toFixed(1)}K`
    }
  }

  return new Intl.NumberFormat('en-IN', {
    style: showSymbol ? 'currency' : 'decimal',
    currency: 'INR',
    minimumFractionDigits: 0,
    maximumFractionDigits: 0,
  }).format(amount)
}
