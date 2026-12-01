import { useState, useEffect, useCallback } from 'react'

const STORAGE_KEY = 'kinderpay_classes'
const BATCH_META_KEY = 'kinderpay_batch_details'
const BATCHES_BY_YEAR_KEY = 'kinderpay_batches_by_year'
const DEFAULT_CLASSES = ['Pre-KG', 'LKG', 'UKG']
const SYNC_EVENT = 'kinderpay:classes-updated'

function readStoredClasses() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY)
    if (!raw) return DEFAULT_CLASSES
    const parsed = JSON.parse(raw)
    return Array.isArray(parsed) && parsed.length > 0 ? parsed : DEFAULT_CLASSES
  } catch {
    return DEFAULT_CLASSES
  }
}

function readStoredBatchMeta() {
  try {
    const raw = localStorage.getItem(BATCH_META_KEY)
    if (!raw) return {}
    const parsed = JSON.parse(raw)
    return parsed && typeof parsed === 'object' ? parsed : {}
  } catch {
    return {}
  }
}

function readStoredBatchesByYear() {
  try {
    const raw = localStorage.getItem(BATCHES_BY_YEAR_KEY)
    if (raw) {
      const parsed = JSON.parse(raw)
      if (parsed && typeof parsed === 'object') return parsed
    }
    // Migrate flat batch metadata into academic-year-wise structure
    const flat = readStoredBatchMeta()
    const migrated = {}
    Object.entries(flat).forEach(([name, meta]) => {
      const yr = (meta?.academicYear || 'Unassigned').trim()
      if (!migrated[yr]) migrated[yr] = {}
      migrated[yr][name] = { ...meta, name, academicYear: yr }
    })
    return migrated
  } catch {
    return {}
  }
}

export function useClasses() {
  const [classes, setClassesState] = useState(readStoredClasses)
  const [batchDetails, setBatchDetailsState] = useState(readStoredBatchMeta)
  const [batchesByYear, setBatchesByYearState] = useState(readStoredBatchesByYear)

  useEffect(() => {
    const sync = () => {
      setClassesState(readStoredClasses())
      setBatchDetailsState(readStoredBatchMeta())
      setBatchesByYearState(readStoredBatchesByYear())
    }
    window.addEventListener(SYNC_EVENT, sync)
    window.addEventListener('storage', sync)
    return () => {
      window.removeEventListener(SYNC_EVENT, sync)
      window.removeEventListener('storage', sync)
    }
  }, [])

  const setClasses = useCallback((nextClasses) => {
    const cleaned = nextClasses.map((c) => c.trim()).filter(Boolean)
    const unique = [...new Set(cleaned)]
    localStorage.setItem(STORAGE_KEY, JSON.stringify(unique))
    setClassesState(unique)
    window.dispatchEvent(new Event(SYNC_EVENT))
  }, [])

  const saveBatch = useCallback((batch, previousRef) => {
    const name = (batch.name || '').trim()
    const year = (batch.academicYear || 'Unassigned').trim()
    if (!name) return

    const prevName =
      typeof previousRef === 'string' ? previousRef : previousRef?.name
    const prevYear =
      typeof previousRef === 'object' && previousRef?.academicYear
        ? previousRef.academicYear.trim()
        : year

    // 1. Update academic-year-wise storage
    const currentByYear = readStoredBatchesByYear()
    const nextByYear = { ...currentByYear }
    if (prevName && nextByYear[prevYear]?.[prevName]) {
      if (prevYear !== year || prevName !== name) {
        const updatedPrevYear = { ...nextByYear[prevYear] }
        delete updatedPrevYear[prevName]
        if (Object.keys(updatedPrevYear).length === 0) {
          delete nextByYear[prevYear]
        } else {
          nextByYear[prevYear] = updatedPrevYear
        }
      }
    }
    nextByYear[year] = {
      ...(nextByYear[year] || {}),
      [name]: { ...batch, name, academicYear: year },
    }
    localStorage.setItem(BATCHES_BY_YEAR_KEY, JSON.stringify(nextByYear))
    setBatchesByYearState(nextByYear)

    // 2. Keep flat class list & metadata in sync
    const currentClasses = readStoredClasses()
    let nextClasses = currentClasses
    if (prevName && prevName !== name && currentClasses.includes(prevName)) {
      nextClasses = currentClasses.map((c) => (c === prevName ? name : c))
    } else if (!currentClasses.includes(name)) {
      nextClasses = [...currentClasses, name]
    }
    const uniqueClasses = [...new Set(nextClasses)]
    localStorage.setItem(STORAGE_KEY, JSON.stringify(uniqueClasses))
    setClassesState(uniqueClasses)

    const currentMeta = readStoredBatchMeta()
    const nextMeta = { ...currentMeta }
    if (prevName && prevName !== name) {
      delete nextMeta[prevName]
    }
    nextMeta[name] = { ...batch, name, academicYear: year }
    localStorage.setItem(BATCH_META_KEY, JSON.stringify(nextMeta))
    setBatchDetailsState(nextMeta)

    window.dispatchEvent(new Event(SYNC_EVENT))
  }, [])

  const deleteBatch = useCallback((batchName, academicYear) => {
    const name = (batchName || '').trim()
    if (!name) return

    const currentByYear = readStoredBatchesByYear()
    const nextByYear = { ...currentByYear }
    const targetYear = (academicYear || '').trim()

    if (targetYear && nextByYear[targetYear]?.[name]) {
      const updatedYear = { ...nextByYear[targetYear] }
      delete updatedYear[name]
      if (Object.keys(updatedYear).length === 0) {
        delete nextByYear[targetYear]
      } else {
        nextByYear[targetYear] = updatedYear
      }
    } else {
      Object.keys(nextByYear).forEach((yr) => {
        if (nextByYear[yr]?.[name]) {
          const updatedYear = { ...nextByYear[yr] }
          delete updatedYear[name]
          if (Object.keys(updatedYear).length === 0) {
            delete nextByYear[yr]
          } else {
            nextByYear[yr] = updatedYear
          }
        }
      })
    }

    localStorage.setItem(BATCHES_BY_YEAR_KEY, JSON.stringify(nextByYear))
    setBatchesByYearState(nextByYear)

    // Rebuild flat class list & metadata from remaining batches
    const nextMeta = {}
    const remainingNames = []
    Object.values(nextByYear).forEach((yearMap) => {
      Object.entries(yearMap || {}).forEach(([clsName, meta]) => {
        nextMeta[clsName] = meta
        if (!remainingNames.includes(clsName)) remainingNames.push(clsName)
      })
    })

    localStorage.setItem(STORAGE_KEY, JSON.stringify(remainingNames))
    setClassesState(remainingNames)
    localStorage.setItem(BATCH_META_KEY, JSON.stringify(nextMeta))
    setBatchDetailsState(nextMeta)

    window.dispatchEvent(new Event(SYNC_EVENT))
  }, [])

  const academicYears = Object.keys(batchesByYear).sort((a, b) =>
    b.localeCompare(a),
  )

  return {
    classes,
    setClasses,
    batchDetails,
    batchesByYear,
    academicYears,
    saveBatch,
    deleteBatch,
  }
}
