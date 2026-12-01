export function matchesBatchAcademicYear(student, academicYear) {
  if (!academicYear || academicYear === 'Unassigned') return true
  const yrMatch = academicYear.match(/^(\d{4})/)
  if (!yrMatch) return true
  const startYear = Number(yrMatch[1])
  const enrolled = student?.enrolledOn || ''
  if (!enrolled) return true
  const [y, m] = enrolled.split('-').map(Number)
  if (!y || !m) return true
  return (y === startYear && m >= 4) || (y === startYear + 1 && m <= 3)
}

export function getLogStudentId(log) {
  const match = String(log?.student || '').match(/\(([^)]+)\)\s*$/)
  return match ? match[1] : ''
}

export function filterLogsForBatch(logs, studentsById, cls, meta) {
  return logs.filter((log) => {
    const sid = getLogStudentId(log)
    const st = sid ? studentsById[sid] : null
    if (!st) return false
    const classMatches = meta?.standard
      ? st.class === meta.standard && (!meta.section || st.section === meta.section)
      : st.class === cls || `${st.class}-${st.section}` === cls
    if (!classMatches) return false
    return matchesBatchAcademicYear(st, meta?.academicYear)
  })
}
