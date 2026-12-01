function matchesBatchAcademicYear(record, academicYear) {
  if (!academicYear || academicYear === 'Unassigned') return true
  const yrMatch = academicYear.match(/^(\d{4})/)
  if (!yrMatch) return true
  const startYear = Number(yrMatch[1])
  const enrolled = record?.enrolledOn || ''
  if (!enrolled) return true
  const [y, m] = enrolled.split('-').map(Number)
  if (!y || !m) return true
  return (y === startYear && m >= 4) || (y === startYear + 1 && m <= 3)
}

export function filterPaymentsForBatch(records, cls, meta) {
  return records.filter((r) => {
    const classMatches = meta?.standard
      ? r.class === meta.standard && (!meta.section || r.section === meta.section)
      : r.class === cls || `${r.class}-${r.section}` === cls
    if (!classMatches) return false
    return matchesBatchAcademicYear(r, meta?.academicYear)
  })
}
