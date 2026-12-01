import { useState } from 'react'
import { Save } from 'lucide-react'
import toast from 'react-hot-toast'

export default function SettingsPage() {
  const [schoolName, setSchoolName] = useState('Main Campus')
  const [academicYear, setAcademicYear] = useState('2026-27')
  const [lateFee, setLateFee] = useState('500')
  const [graceDays, setGraceDays] = useState('5')

  const handleSave = (e) => {
    e.preventDefault()
    toast.success('Portal settings saved!')
  }

  return (
    <div className="max-w-2xl flex flex-col gap-5">
      <div>
        <h2 className="text-xl font-bold text-slate-800">Portal Settings</h2>
        <p className="text-sm text-slate-400 mt-0.5">
          Configure school details, academic year, and late fee defaults.
        </p>
      </div>

      <form onSubmit={handleSave} className="card p-6 flex flex-col gap-4">
        <div>
          <label className="block text-xs font-semibold text-slate-600 mb-1.5 uppercase tracking-wide">
            School Name
          </label>
          <input
            type="text"
            value={schoolName}
            onChange={(e) => setSchoolName(e.target.value)}
            className="input"
          />
        </div>

        <div className="grid grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-semibold text-slate-600 mb-1.5 uppercase tracking-wide">
              Academic Year
            </label>
            <input
              type="text"
              value={academicYear}
              onChange={(e) => setAcademicYear(e.target.value)}
              className="input tabular"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-600 mb-1.5 uppercase tracking-wide">
              Grace Period (Days)
            </label>
            <input
              type="number"
              value={graceDays}
              onChange={(e) => setGraceDays(e.target.value)}
              className="input tabular"
            />
          </div>
        </div>

        <div>
          <label className="block text-xs font-semibold text-slate-600 mb-1.5 uppercase tracking-wide">
            Default Late Payment Charge (₹)
          </label>
          <input
            type="number"
            value={lateFee}
            onChange={(e) => setLateFee(e.target.value)}
            className="input tabular"
          />
        </div>

        <div className="pt-2 flex justify-end">
          <button type="submit" className="btn-brand">
            <Save size={14} />
            Save Settings
          </button>
        </div>
      </form>
    </div>
  )
}
