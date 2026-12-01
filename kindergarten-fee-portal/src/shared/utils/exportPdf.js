import { jsPDF } from 'jspdf'
import autoTable from 'jspdf-autotable'

function formatColumnHeader(key) {
  return String(key)
    .replace(/([a-z0-9])([A-Z])/g, '$1 $2')
    .replace(/[_-]+/g, ' ')
    .replace(/\b\w/g, (ch) => ch.toUpperCase())
}

/**
 * Export an array of objects to a formatted PDF table and trigger browser download.
 * @param {Object[]} data - Array of row objects
 * @param {string} filename - File name without extension
 * @param {string[]} [columns] - Optional column keys to include (default: all keys)
 * @param {{ title?: string }} [options] - Optional report title
 */
export function exportPdf(data, filename = 'export', columns, options = {}) {
  if (!data || data.length === 0) return

  const cols = columns || Object.keys(data[0])
  const headers = cols.map(formatColumnHeader)
  const body = data.map((row) =>
    cols.map((col) => {
      const val = row[col]
      return val === null || val === undefined ? '' : String(val)
    }),
  )

  const doc = new jsPDF({ orientation: 'landscape', unit: 'pt', format: 'a4' })
  const title = options.title || formatColumnHeader(filename)
  const generatedAt = new Date().toLocaleString('en-IN')

  doc.setFontSize(14)
  doc.setTextColor(15, 23, 42)
  doc.text(title, 40, 38)

  doc.setFontSize(9)
  doc.setTextColor(100, 116, 139)
  doc.text(`Generated: ${generatedAt}  |  Records: ${data.length}`, 40, 54)

  autoTable(doc, {
    head: [headers],
    body,
    startY: 68,
    styles: {
      fontSize: 8,
      cellPadding: 5,
      overflow: 'linebreak',
      textColor: [30, 41, 59],
    },
    headStyles: {
      fillColor: [5, 101, 255],
      textColor: [255, 255, 255],
      fontStyle: 'bold',
    },
    alternateRowStyles: {
      fillColor: [248, 250, 252],
    },
    margin: { left: 40, right: 40 },
  })

  doc.save(`${filename}.pdf`)
}
