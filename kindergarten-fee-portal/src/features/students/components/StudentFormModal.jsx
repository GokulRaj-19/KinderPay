import { useState, useEffect } from 'react'
import Modal from '../../../shared/components/Modal'
import DatePickerInput from '../../../shared/components/DatePickerInput'
import { useClasses } from '../../../shared/hooks/useClasses'
import toast from 'react-hot-toast'

const defaultForm = {
  name: '',
  class: '',
  section: '',
  dob: '',
  enrolledOn: '',
  totalFeeAnnual: '',
  totalPaid: '',
  outstanding: '',
  dueDate: '',
  paymentChannel: 'Cash',
  paymentReference: '',
  parentName: '',
  parentPhone: '',
  parentEmail: '',
  alternatePhone: '',
  address: '',
}

function FormField({
  label,
  type = 'text',
  placeholder,
  required,
  half,
  value,
  onChange,
  error,
  maxLength,
}) {
  return (
    <div className={half ? 'col-span-1' : 'col-span-2'}>
      <label className="block text-xs font-semibold text-slate-600 mb-1.5 uppercase tracking-wide">
        {label} {required && <span className="text-red-500">*</span>}
      </label>
      <input
        type={type}
        value={value ?? ''}
        onChange={onChange}
        placeholder={placeholder}
        maxLength={maxLength}
        autoComplete="off"
        className={`input ${error ? 'border-red-400 ring-red-200' : ''}`}
      />
      {error && <p className="text-xs text-red-500 mt-1">{error}</p>}
    </div>
  )
}

export default function StudentFormModal({
  isOpen,
  onClose,
  student,
  defaultClass,
  defaultSection,
  defaultEnrolledOn,
  onSave,
}) {
  const { classes, batchDetails } = useClasses()
  const classOptions = [
    ...new Set(classes.map((c) => batchDetails[c]?.standard || c)),
  ]
  const [form, setForm] = useState(defaultForm)
  const [saving, setSaving] = useState(false)
  const [errors, setErrors] = useState({})

  const getBatchAnnualFee = (cls, sec) => {
    const c = (cls || '').trim()
    const s = (sec || '').trim()
    if (!c) return ''
    const exactKey = s ? `${c}-${s}` : c
    if (batchDetails[exactKey]?.annualFee) return batchDetails[exactKey].annualFee
    if (batchDetails[c]?.annualFee) return batchDetails[c].annualFee
    const match = Object.values(batchDetails).find(
      (b) =>
        (b?.standard || b?.name || '').toUpperCase() === c.toUpperCase() &&
        (!s || (b?.section || '').toUpperCase() === s.toUpperCase()),
    )
    return match?.annualFee ?? ''
  }

  useEffect(() => {
    if (student) {
      setForm({
        ...defaultForm,
        ...student,
        totalFeeAnnual: student.totalFeeAnnual ?? '',
        totalPaid: student.totalPaid ?? 0,
        outstanding: student.outstanding ?? 0,
        dueDate: student.dueDate || '',
      })
    } else {
      const batchFee = getBatchAnnualFee(defaultClass, defaultSection)
      setForm({
        ...defaultForm,
        class: defaultClass || '',
        section: defaultSection || '',
        enrolledOn: defaultEnrolledOn || '',
        totalFeeAnnual: batchFee,
        totalPaid: batchFee !== '' ? 0 : '',
        outstanding: batchFee,
      })
    }
    setErrors({})
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [student, defaultClass, defaultSection, defaultEnrolledOn, batchDetails, isOpen])

  const set = (key, uppercase = false) => (e) => {
    const val = uppercase ? e.target.value.toUpperCase() : e.target.value
    setForm((f) => {
      const next = { ...f, [key]: val }
      if (!student && (key === 'class' || key === 'section')) {
        const batchFee = getBatchAnnualFee(next.class, next.section)
        if (batchFee !== '') {
          const paid = Number(next.totalPaid || 0)
          next.totalFeeAnnual = batchFee
          if (next.totalPaid === '') next.totalPaid = 0
          next.outstanding = Math.max(0, Number(batchFee) - paid)
          if (next.outstanding === 0 && Number(batchFee) > 0) {
            next.feeStatus = 'Paid'
          } else if (next.outstanding > 0 && next.feeStatus === 'Paid') {
            next.feeStatus = 'Due Soon'
          }
        }
      }
      if (key === 'totalFeeAnnual' || key === 'totalPaid') {
        const rawAnnual = key === 'totalFeeAnnual' ? val : f.totalFeeAnnual
        const rawPaid = key === 'totalPaid' ? val : f.totalPaid
        const annual = Number(rawAnnual)
        const paid = Number(rawPaid || 0)
        if (
          rawAnnual !== '' &&
          !Number.isNaN(annual) &&
          annual >= 0 &&
          !Number.isNaN(paid) &&
          paid >= 0
        ) {
          const due = Math.max(0, annual - paid)
          next.outstanding = due
          if (due === 0 && annual > 0 && paid <= annual) {
            next.feeStatus = 'Paid'
          } else if (due > 0 && next.feeStatus === 'Paid') {
            next.feeStatus = 'Due Soon'
          }
        }
      }

      // Live fee validation feedback while typing
      const nextErrors = { ...errors, [key]: undefined }
      if (key === 'totalFeeAnnual' || key === 'totalPaid' || key === 'outstanding') {
        const a = Number(next.totalFeeAnnual)
        const p = Number(next.totalPaid)
        const d = Number(next.outstanding)
        nextErrors.totalFeeAnnual =
          next.totalFeeAnnual !== '' && a <= 0 ? 'Enter a valid annual fee' : undefined
        if (next.totalPaid !== '' && p < 0) {
          nextErrors.totalPaid = 'Paid amount cannot be negative'
        } else if (
          next.totalFeeAnnual !== '' &&
          next.totalPaid !== '' &&
          p > a
        ) {
          nextErrors.totalPaid = 'Paid amount cannot exceed annual fee'
        } else {
          nextErrors.totalPaid = undefined
        }
        if (next.outstanding !== '' && d < 0) {
          nextErrors.outstanding = 'Due amount cannot be negative'
        } else if (
          next.totalFeeAnnual !== '' &&
          next.outstanding !== '' &&
          d > a
        ) {
          nextErrors.outstanding = 'Due amount cannot exceed annual fee'
        } else {
          nextErrors.outstanding = undefined
        }
      }
      setErrors(nextErrors)
      return next
    })
  }

  const validate = () => {
    const errs = {}
    const name = (form.name || '').trim()
    const section = (form.section || '').trim()
    const parentName = (form.parentName || '').trim()
    const parentPhone = (form.parentPhone || '').trim()
    const parentEmail = (form.parentEmail || '').trim()
    const alternatePhone = (form.alternatePhone || '').trim()
    const today = new Date().toISOString().split('T')[0]

    if (!name) {
      errs.name = 'Full name is required'
    } else if (!/^[a-zA-Z\s.]{2,}$/.test(name)) {
      errs.name = 'Enter a valid name (letters only, min 2 characters)'
    }

    if (!form.class) errs.class = 'Class is required'
    if (!section) errs.section = 'Section is required'

    if (form.dob) {
      if (form.dob > today) {
        errs.dob = 'Date of birth cannot be in the future'
      } else if (form.enrolledOn && form.dob >= form.enrolledOn) {
        errs.dob = 'Date of birth must be before enrollment date'
      }
    }

    if (!parentName) {
      errs.parentName = 'Parent name is required'
    } else if (!/^[a-zA-Z\s.]{2,}$/.test(parentName)) {
      errs.parentName = 'Enter a valid parent name (min 2 characters)'
    }

    if (!parentPhone) {
      errs.parentPhone = 'Mobile number is required'
    } else if (!/^\d{10}$/.test(parentPhone)) {
      errs.parentPhone = 'Enter a valid 10-digit mobile number'
    }

    if (parentEmail && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(parentEmail)) {
      errs.parentEmail = 'Enter a valid email address'
    }

    if (alternatePhone) {
      if (!/^\d{10}$/.test(alternatePhone)) {
        errs.alternatePhone = 'Enter a valid 10-digit mobile number'
      } else if (alternatePhone === parentPhone) {
        errs.alternatePhone = 'Must differ from primary mobile number'
      }
    }

    if (form.totalFeeAnnual !== '' && Number(form.totalFeeAnnual) <= 0) {
      errs.totalFeeAnnual = 'Enter a valid annual fee'
    }
    if (form.totalPaid !== '' && Number(form.totalPaid) < 0) {
      errs.totalPaid = 'Paid amount cannot be negative'
    }
    if (
      form.totalFeeAnnual !== '' &&
      form.totalPaid !== '' &&
      Number(form.totalPaid) > Number(form.totalFeeAnnual)
    ) {
      errs.totalPaid = 'Paid amount cannot exceed annual fee'
    }
    if (form.outstanding !== '' && Number(form.outstanding) < 0) {
      errs.outstanding = 'Due amount cannot be negative'
    } else if (
      form.totalFeeAnnual !== '' &&
      form.outstanding !== '' &&
      Number(form.outstanding) > Number(form.totalFeeAnnual)
    ) {
      errs.outstanding = 'Due amount cannot exceed annual fee'
    }

    if (
      Number(form.totalPaid || 0) > 0 &&
      (form.paymentChannel || 'Cash') !== 'Cash' &&
      (form.paymentReference || '').trim().length < 3
    ) {
      errs.paymentReference = 'Reference number is required (min 3 characters)'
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
      await onSave({
        ...form,
        name: form.name.trim(),
        section: form.section.trim(),
        totalFeeAnnual:
          form.totalFeeAnnual !== '' ? Number(form.totalFeeAnnual) : undefined,
        totalPaid: form.totalPaid !== '' ? Number(form.totalPaid) : undefined,
        outstanding:
          form.outstanding !== '' ? Number(form.outstanding) : undefined,
        parentName: form.parentName.trim(),
        parentPhone: form.parentPhone.trim(),
        parentEmail: form.parentEmail.trim(),
        alternatePhone: form.alternatePhone.trim(),
        address: form.address.trim(),
      })
      onClose()
    } catch (err) {
      toast.error(err?.message || 'Failed to save student')
    } finally {
      setSaving(false)
    }
  }

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title={student ? `Edit Student — ${student.name}` : 'Add New Student'}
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
            {saving ? 'Saving…' : student ? 'Save Changes' : 'Add Student'}
          </button>
        </>
      }
    >
      <form autoComplete="off" onSubmit={(e) => e.preventDefault()} className="grid grid-cols-2 gap-4">
        <FormField
          label="Full Name"
          name="name"
          placeholder="Enter student full name"
          required
          value={form.name}
          onChange={set('name')}
          error={errors.name}
        />

        <div className="col-span-1">
          <label className="block text-xs font-semibold text-slate-600 mb-1.5 uppercase tracking-wide">
            Class <span className="text-red-500">*</span>
          </label>
          <select
            value={form.class}
            onChange={set('class')}
            className={`select ${errors.class ? 'border-red-400' : ''}`}
          >
            <option value="">Select class</option>
            {classOptions.map((c) => (
              <option key={c} value={c}>
                {c}
              </option>
            ))}
          </select>
          {errors.class && (
            <p className="text-xs text-red-500 mt-1">{errors.class}</p>
          )}
        </div>

        <div className="col-span-1">
          <label className="block text-xs font-semibold text-slate-600 mb-1.5 uppercase tracking-wide">
            Section <span className="text-red-500">*</span>
          </label>
          <input
            type="text"
            value={form.section || ''}
            onChange={set('section', true)}
            placeholder="Enter section"
            className={`input ${errors.section ? 'border-red-400' : ''}`}
          />
          {errors.section && (
            <p className="text-xs text-red-500 mt-1">{errors.section}</p>
          )}
        </div>

        <div className="col-span-1">
          <label className="block text-xs font-semibold text-slate-600 mb-1.5 uppercase tracking-wide">
            Date of Birth
          </label>
          <DatePickerInput
            value={form.dob}
            onChange={set('dob')}
            maxDate={new Date().toISOString().split('T')[0]}
            error={errors.dob}
          />
          {errors.dob && <p className="text-xs text-red-500 mt-1">{errors.dob}</p>}
        </div>

        <div className="col-span-1">
          <label className="block text-xs font-semibold text-slate-600 mb-1.5 uppercase tracking-wide">
            Enrolled On
          </label>
          <DatePickerInput
            value={form.enrolledOn}
            onChange={set('enrolledOn')}
            error={errors.enrolledOn}
          />
          {errors.enrolledOn && (
            <p className="text-xs text-red-500 mt-1">{errors.enrolledOn}</p>
          )}
        </div>

        <div className="col-span-2 pt-2 border-t border-gray-100">
          <p className="text-xs font-bold text-slate-500 uppercase tracking-wide mb-3">
            Fee Details
          </p>
        </div>

        <FormField
          label="Annual Fee (₹)"
          name="totalFeeAnnual"
          type="number"
          placeholder="Enter annual fee"
          half
          value={form.totalFeeAnnual}
          onChange={set('totalFeeAnnual')}
          error={errors.totalFeeAnnual}
        />
        <FormField
          label="Paid Amount (₹)"
          name="totalPaid"
          type="number"
          placeholder="Enter paid amount"
          half
          value={form.totalPaid}
          onChange={set('totalPaid')}
          error={errors.totalPaid}
        />
        <FormField
          label="Total Due Amount (₹)"
          name="outstanding"
          type="number"
          placeholder="Enter due amount"
          half
          value={form.outstanding}
          onChange={set('outstanding')}
          error={errors.outstanding}
        />

        <div className="col-span-1">
          <label className="block text-xs font-semibold text-slate-600 mb-1.5 uppercase tracking-wide">
            Due Date
          </label>
          <DatePickerInput
            value={form.dueDate}
            onChange={set('dueDate')}
            error={errors.dueDate}
          />
        </div>

        {Number(form.totalPaid || 0) > 0 && (
          <>
            <div className="col-span-1">
              <label className="block text-xs font-semibold text-slate-600 mb-1.5 uppercase tracking-wide">
                Payment Mode
              </label>
              <select
                value={form.paymentChannel || 'Cash'}
                onChange={(e) => {
                  const ch = e.target.value
                  setForm((f) => ({
                    ...f,
                    paymentChannel: ch,
                    paymentReference: ch === 'Cash' ? '' : f.paymentReference,
                  }))
                  if (errors.paymentReference) {
                    setErrors((prev) => ({ ...prev, paymentReference: undefined }))
                  }
                }}
                className="select"
              >
                <option value="Cash">Cash</option>
                <option value="UPI">UPI</option>
                <option value="Card">Card</option>
                <option value="Bank Transfer">Bank Transfer</option>
                <option value="Cheque">Cheque</option>
              </select>
            </div>
            {(form.paymentChannel || 'Cash') !== 'Cash' && (
              <FormField
                label={
                  form.paymentChannel === 'Card'
                    ? 'Card Slip / Approval No.'
                    : form.paymentChannel === 'Cheque'
                      ? 'Cheque Number'
                      : 'UTR / Transaction ID'
                }
                name="paymentReference"
                placeholder="Enter reference number"
                required
                half
                value={form.paymentReference}
                onChange={set('paymentReference')}
                error={errors.paymentReference}
              />
            )}
          </>
        )}

        <div className="col-span-2 pt-2 border-t border-gray-100">
          <p className="text-xs font-bold text-slate-500 uppercase tracking-wide mb-3">
            Parent / Guardian
          </p>
        </div>

        <FormField
          label="Parent Name"
          name="parentName"
          placeholder="Enter parent name"
          required
          value={form.parentName}
          onChange={set('parentName')}
          error={errors.parentName}
        />
        <FormField
          label="Mobile Number"
          name="parentPhone"
          type="tel"
          placeholder="Enter 10-digit mobile"
          required
          half
          maxLength={10}
          value={form.parentPhone}
          onChange={set('parentPhone')}
          error={errors.parentPhone}
        />
        <FormField
          label="Email Address"
          name="parentEmail"
          type="email"
          placeholder="Enter email address"
          half
          value={form.parentEmail}
          onChange={set('parentEmail')}
          error={errors.parentEmail}
        />
        <FormField
          label="Alternate Phone"
          name="alternatePhone"
          type="tel"
          placeholder="Enter alternate number"
          half
          maxLength={10}
          value={form.alternatePhone}
          onChange={set('alternatePhone')}
          error={errors.alternatePhone}
        />

        <div className="col-span-2">
          <label className="block text-xs font-semibold text-slate-600 mb-1.5 uppercase tracking-wide">
            Address
          </label>
          <textarea
            value={form.address || ''}
            onChange={set('address')}
            rows={2}
            placeholder="Full residential address"
            autoComplete="off"
            className="input resize-none"
          />
        </div>
      </form>
    </Modal>
  )
}
