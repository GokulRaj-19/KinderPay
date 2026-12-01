import { useState, useEffect } from 'react'
import Modal from '../../../shared/components/Modal'
import DatePickerInput from '../../../shared/components/DatePickerInput'
import { useClasses } from '../../../shared/hooks/useClasses'

const defaultBatch = {
  name: '',
  section: '',
  academicYear: '',
  startDate: '',
  classTeacher: '',
  capacity: '',
  annualFee: '',
}

export default function AddBatchModal({ isOpen, onClose, batch, onSave }) {
  const { classes, batchDetails, batchesByYear } = useClasses()
  const existingStandards = [
    ...new Set(
      classes.map((c) => batchDetails[c]?.standard || c).filter(Boolean),
    ),
  ]
  const [form, setForm] = useState(defaultBatch)
  const [isNewStandard, setIsNewStandard] = useState(false)
  const [saving, setSaving] = useState(false)
  const [errors, setErrors] = useState({})

  useEffect(() => {
    if (isOpen) {
      const initialName = batch ? batch.standard || batch.name : ''
      setForm(
        batch
          ? { ...defaultBatch, ...batch, name: initialName }
          : defaultBatch,
      )
      setIsNewStandard(
        existingStandards.length === 0 ||
          (Boolean(initialName) && !existingStandards.includes(initialName)),
      )
      setErrors({})
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [batch, isOpen])

  const set = (key, uppercase = false) => (e) => {
    const val = uppercase ? e.target.value.toUpperCase() : e.target.value
    setForm((f) => ({ ...f, [key]: val }))
    if (errors[key]) {
      setErrors((prev) => ({ ...prev, [key]: undefined }))
    }
  }

  const validate = () => {
    const errs = {}
    const standard = form.name.trim()
    const section = form.section.trim()
    const academicYear = form.academicYear.trim()

    if (!academicYear) {
      errs.academicYear = 'Academic year is required'
    } else if (!/^\d{4}-\d{2,4}$/.test(academicYear)) {
      errs.academicYear = 'Use format YYYY-YY (e.g. 2026-27)'
    }
    if (!standard) {
      errs.name = 'Standard is required'
    } else {
      const batchKey = section ? `${standard}-${section}` : standard
      const currentKey = (batch?.key || batch?.name || '').toUpperCase()
      const currentYear = (batch?.academicYear || '').trim().toUpperCase()
      const yearBatches = batchesByYear[academicYear] || {}
      const sameYearEdit =
        currentKey === batchKey.toUpperCase() &&
        currentYear === academicYear.toUpperCase()

      const duplicateInYear =
        !sameYearEdit &&
        Object.entries(yearBatches).some(([existingKey, meta]) => {
          if (
            currentKey &&
            existingKey.toUpperCase() === currentKey &&
            currentYear === academicYear.toUpperCase()
          ) {
            return false
          }
          if (existingKey.toUpperCase() === batchKey.toUpperCase()) return true
          return (
            (meta?.standard || existingKey).toUpperCase() ===
              standard.toUpperCase() &&
            (meta?.section || '').toUpperCase() === section.toUpperCase()
          )
        })

      if (duplicateInYear) {
        if (section) {
          errs.section = `Batch "${batchKey}" already exists in ${academicYear}`
        } else {
          errs.name = `Batch "${batchKey}" already exists in ${academicYear}`
        }
      }
    }
    if (!form.annualFee || Number(form.annualFee) <= 0) {
      errs.annualFee = 'Enter a valid annual fee'
    }
    if (!form.capacity || Number(form.capacity) <= 0) {
      errs.capacity = 'Enter total students'
    }
    return errs
  }

  const handleSave = async () => {
    const errs = validate()
    if (Object.keys(errs).length > 0) {
      setErrors(errs)
      return
    }
    setSaving(true)
    try {
      const standard = form.name.trim()
      const section = form.section.trim()
      const batchKey = section ? `${standard}-${section}` : standard
      await onSave(
        {
          ...form,
          name: batchKey,
          standard,
          section,
          annualFee: Number(form.annualFee),
          capacity: Number(form.capacity),
        },
        batch ? { name: batch.key || batch.name, academicYear: batch.academicYear } : undefined,
      )
      onClose()
    } finally {
      setSaving(false)
    }
  }

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title={batch ? `Edit Batch — ${batch.name}` : 'Add New Batch'}
      size="lg"
      footer={
        <>
          <button onClick={onClose} className="btn-outline">
            Cancel
          </button>
          <button
            onClick={handleSave}
            disabled={saving}
            className="btn-brand disabled:opacity-50"
          >
            {saving
              ? batch
                ? 'Saving…'
                : 'Creating Batch…'
              : batch
                ? 'Save Changes'
                : 'Create Batch'}
          </button>
        </>
      }
    >
      <form autoComplete="off" onSubmit={(e) => e.preventDefault()} className="flex flex-col gap-5">
        {/* Batch Identity */}
        <div>
          <p className="text-xs font-semibold text-slate-400 uppercase tracking-wider mb-3">
            Batch Details
          </p>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <div className="flex items-center justify-between mb-1.5">
                <label className="block text-xs font-semibold text-slate-600 uppercase tracking-wide">
                  Standard <span className="text-red-500">*</span>
                </label>
                {existingStandards.length > 0 && isNewStandard && (
                  <button
                    type="button"
                    onClick={() => {
                      setIsNewStandard(false)
                      setForm((f) => ({ ...f, name: '' }))
                    }}
                    className="text-[11px] font-medium text-[#0565FF] hover:underline"
                  >
                    Select existing
                  </button>
                )}
              </div>
              {existingStandards.length > 0 && !isNewStandard ? (
                <select
                  value={form.name}
                  onChange={(e) => {
                    if (e.target.value === '__new__') {
                      setIsNewStandard(true)
                      setForm((f) => ({ ...f, name: '' }))
                    } else {
                      setForm((f) => ({ ...f, name: e.target.value }))
                    }
                  }}
                  className={`input ${errors.name ? 'border-red-400 ring-red-200' : ''}`}
                >
                  <option value="">Select standard</option>
                  {existingStandards.map((std) => (
                    <option key={std} value={std}>
                      {std}
                    </option>
                  ))}
                  <option value="__new__">+ Add new standard</option>
                </select>
              ) : (
                <input
                  type="text"
                  value={form.name}
                  onChange={set('name', true)}
                  placeholder="Enter standard"
                  className={`input ${errors.name ? 'border-red-400 ring-red-200' : ''}`}
                />
              )}
              {errors.name && (
                <p className="text-xs text-red-500 mt-1">{errors.name}</p>
              )}
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1.5 uppercase tracking-wide">
                Section
              </label>
              <input
                type="text"
                value={form.section}
                onChange={set('section', true)}
                placeholder="Enter section"
                className={`input ${errors.section ? 'border-red-400 ring-red-200' : ''}`}
              />
              {errors.section && (
                <p className="text-xs text-red-500 mt-1">{errors.section}</p>
              )}
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1.5 uppercase tracking-wide">
                Academic Year <span className="text-red-500">*</span>
              </label>
              <input
                type="text"
                value={form.academicYear}
                onChange={set('academicYear')}
                placeholder="Enter academic year"
                className={`input ${errors.academicYear ? 'border-red-400 ring-red-200' : ''}`}
              />
              {errors.academicYear && (
                <p className="text-xs text-red-500 mt-1">{errors.academicYear}</p>
              )}
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1.5 uppercase tracking-wide">
                Batch Start Date
              </label>
              <DatePickerInput
                value={form.startDate}
                onChange={set('startDate')}
              />
            </div>
          </div>
        </div>

        {/* Teacher & Fee Structure */}
        <div className="pt-4 border-t border-slate-100">
          <p className="text-xs font-semibold text-slate-400 uppercase tracking-wider mb-3">
            Teacher, Students & Fee Structure
          </p>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1.5 uppercase tracking-wide">
                Class Teacher
              </label>
              <input
                type="text"
                value={form.classTeacher}
                onChange={set('classTeacher', true)}
                placeholder="Enter teacher name"
                className="input"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1.5 uppercase tracking-wide">
                Total Student <span className="text-red-500">*</span>
              </label>
              <input
                type="number"
                min="1"
                value={form.capacity}
                onChange={set('capacity')}
                placeholder="Enter total students"
                className={`input ${errors.capacity ? 'border-red-400 ring-red-200' : ''}`}
              />
              {errors.capacity && (
                <p className="text-xs text-red-500 mt-1">{errors.capacity}</p>
              )}
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1.5 uppercase tracking-wide">
                Annual Fee (₹) <span className="text-red-500">*</span>
              </label>
              <input
                type="number"
                min="1"
                step="500"
                value={form.annualFee}
                onChange={set('annualFee')}
                placeholder="Enter annual fee"
                className={`input ${errors.annualFee ? 'border-red-400 ring-red-200' : ''}`}
              />
              {errors.annualFee && (
                <p className="text-xs text-red-500 mt-1">{errors.annualFee}</p>
              )}
            </div>
          </div>
        </div>
      </form>
    </Modal>
  )
}
