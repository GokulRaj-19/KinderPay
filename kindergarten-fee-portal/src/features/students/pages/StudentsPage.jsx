import { useState, useEffect, useCallback } from 'react'
import { useSearchParams } from 'react-router-dom'
import { studentsApi } from '../../../services/api/studentsApi'
import ClassesCardGrid from '../components/ClassesCardGrid'
import StudentsCardGrid from '../components/StudentsCardGrid'
import StudentFormModal from '../components/StudentFormModal'
import AddBatchModal from '../components/AddBatchModal'
import Modal from '../../../shared/components/Modal'
import { Search, Plus, Download, X, ArrowLeft, AlertTriangle } from 'lucide-react'
import { useDebounce } from '../../../shared/hooks/useDebounce'
import { useClasses } from '../../../shared/hooks/useClasses'
import { exportPdf } from '../../../shared/utils/exportPdf'
import toast from 'react-hot-toast'

export default function StudentsPage() {
  const [searchParams] = useSearchParams()
  const {
    classes,
    batchDetails,
    batchesByYear,
    academicYears,
    saveBatch,
    deleteBatch,
  } = useClasses()
  const [data, setData] = useState([])
  const [loading, setLoading] = useState(true)
  const [activeTab, setActiveTab] = useState('All')
  const [activeYear, setActiveYear] = useState('')
  const [selectedYearFilter, setSelectedYearFilter] = useState('All')
  const [search, setSearch] = useState(() => searchParams.get('search') || '')
  const [sortKey] = useState('outstanding')
  const [sortDir] = useState('desc')
  const [formModal, setFormModal] = useState({ open: false, student: null })
  const [batchModal, setBatchModal] = useState({ open: false, batch: null })
  const [deleteTarget, setDeleteTarget] = useState(null)
  const [deleteBatchTarget, setDeleteBatchTarget] = useState(null)

  useEffect(() => {
    const q = searchParams.get('search')
    if (q !== null) setSearch(q)
  }, [searchParams])

  const debouncedSearch = useDebounce(search, 350)

  const fetchData = useCallback(async () => {
    setLoading(true)
    try {
      const res = await studentsApi.getStudents({
        search: debouncedSearch,
      })
      let filtered = [...res.data]
      if (activeTab !== 'All') {
        const meta =
          (activeYear && batchesByYear[activeYear]?.[activeTab]) ||
          batchDetails[activeTab]
        const yrMatch = (activeYear || meta?.academicYear || '').match(/^(\d{4})/)
        const startYear = yrMatch ? Number(yrMatch[1]) : null

        filtered = filtered.filter((s) => {
          const classMatches = meta?.standard
            ? s.class === meta.standard &&
            (!meta.section || s.section === meta.section)
            : s.class === activeTab || `${s.class}-${s.section}` === activeTab

          if (!classMatches) return false
          if (!startYear || !s.enrolledOn) return true
          const [y, m] = s.enrolledOn.split('-').map(Number)
          if (!y || !m) return true
          return (y === startYear && m >= 4) || (y === startYear + 1 && m <= 3)
        })
      }
      filtered.sort((a, b) => {
        const av = sortKey === 'outstanding' ? Number(a[sortKey] ?? 0) : (a[sortKey] ?? '')
        const bv = sortKey === 'outstanding' ? Number(b[sortKey] ?? 0) : (b[sortKey] ?? '')
        if (av !== bv) {
          return sortDir === 'asc' ? (av > bv ? 1 : -1) : (av < bv ? 1 : -1)
        }
        return (a.name || '').localeCompare(b.name || '')
      })
      setData(filtered)
    } finally {
      setLoading(false)
    }
  }, [activeTab, activeYear, batchDetails, batchesByYear, debouncedSearch, sortKey, sortDir])

  useEffect(() => { fetchData() }, [fetchData])

  const handleSave = async (payload) => {
    if (formModal.student) {
      await studentsApi.updateStudent(formModal.student.id, payload)
      toast.success('Student updated successfully!')
    } else {
      await studentsApi.createStudent(payload)
      toast.success('Student added successfully!')
    }
    fetchData()
  }

  const handleSaveBatch = async (batch, previousName) => {
    saveBatch(batch, previousName)
    if (batch.annualFee) {
      const std = (batch.standard || batch.name || '').toUpperCase()
      const sec = (batch.section || '').toUpperCase()
      const yrMatch = (batch.academicYear || '').match(/^(\d{4})/)
      const startYear = yrMatch ? Number(yrMatch[1]) : null
      const matching = data.filter((s) => {
        const sClass = (s.class || '').toUpperCase()
        const sSec = (s.section || '').toUpperCase()
        const classMatches =
          (sClass === std && (!sec || sSec === sec)) ||
          sClass === (batch.name || '').toUpperCase()
        if (!classMatches) return false
        if (!startYear || !s.enrolledOn) return true
        const [y, m] = s.enrolledOn.split('-').map(Number)
        if (!y || !m) return true
        return (y === startYear && m >= 4) || (y === startYear + 1 && m <= 3)
      })
      await Promise.all(
        matching
          .filter((s) => Number(s.totalFeeAnnual) !== Number(batch.annualFee))
          .map((s) =>
            studentsApi.updateStudent(s.id, {
              totalFeeAnnual: Number(batch.annualFee),
            }),
          ),
      )
    }
    toast.success(
      previousName
        ? `Batch "${batch.name}" updated successfully!`
        : `Batch "${batch.name}" created successfully!`,
    )
    fetchData()
  }

  const confirmDelete = async () => {
    if (!deleteTarget) return
    await studentsApi.deleteStudent(deleteTarget.id)
    toast.success(`${deleteTarget.name} removed.`)
    setDeleteTarget(null)
    fetchData()
  }

  const confirmDeleteBatch = async () => {
    if (!deleteBatchTarget) return
    const { name, academicYear, studentsInBatch = [] } = deleteBatchTarget
    await Promise.all(
      studentsInBatch.map((s) => studentsApi.deleteStudent(s.id)),
    )
    deleteBatch(name, academicYear)
    toast.success(
      studentsInBatch.length > 0
        ? `Batch "${name}" and ${studentsInBatch.length} student(s) deleted.`
        : `Batch "${name}" deleted.`,
    )
    if (activeTab === name) {
      setActiveTab('All')
      setActiveYear('')
    }
    setDeleteBatchTarget(null)
    fetchData()
  }

  return (
    <div className="flex flex-col gap-5">
      {/* Simple Header */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          {activeTab !== 'All' && (
            <button
              onClick={() => {
                setActiveTab('All')
                setActiveYear('')
              }}
              className="p-2 rounded-xl border border-gray-200 bg-white text-slate-600 hover:text-slate-900 hover:bg-gray-50 transition-colors"
              title="Back to all classes"
            >
              <ArrowLeft size={16} />
            </button>
          )}
          <div>
            <h2 className="text-xl font-bold text-slate-800">
              {activeTab === 'All' ? 'Class Details' : `Class Details · ${activeTab}`}
            </h2>
            <p className="text-sm text-slate-400 mt-0.5 tabular">
              {classes.length} classes · {data.length} students enrolled
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="flex items-center gap-2 bg-white border border-gray-200 rounded-xl px-3 py-2 w-60 focus-within:border-[#0565FF] transition-colors">
            <Search size={15} className="text-slate-400 shrink-0" />
            <input
              type="text"
              placeholder="Search student, ID, parent…"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="bg-transparent text-sm text-slate-700 placeholder-slate-400 outline-none w-full"
            />
            {search && (
              <button onClick={() => setSearch('')} className="text-slate-400 hover:text-slate-600">
                <X size={13} />
              </button>
            )}
          </div>

          {activeTab === 'All' ? (
            <button onClick={() => setBatchModal({ open: true, batch: null })} className="btn-brand">
              <Plus size={15} />
              Add Batch
            </button>
          ) : (
            <button
              onClick={() => setFormModal({ open: true, student: null })}
              className="btn-brand"
            >
              <Plus size={15} />
              Add Student
            </button>
          )}
          <button
            onClick={() =>
              exportPdf(
                data,
                'students-registry',
                [
                  'id',
                  'name',
                  'class',
                  'section',
                  'parentName',
                  'parentPhone',
                  'totalFeeAnnual',
                  'totalPaid',
                  'outstanding',
                  'feeStatus',
                ],
                { title: 'Students Registry' },
              )
            }
            className="btn-outline"
          >
            <Download size={14} />
            Export PDF
          </button>
        </div>
      </div>

      {/* Academic Year filter pills when multiple years exist */}
      {activeTab === 'All' && !debouncedSearch && academicYears.length > 1 && (
        <div className="flex items-center gap-1 bg-gray-100 rounded-xl p-1 w-fit">
          {['All', ...academicYears].map((yr) => (
            <button
              key={yr}
              onClick={() => setSelectedYearFilter(yr)}
              className={`px-3.5 py-1.5 rounded-lg text-xs font-medium transition-all ${selectedYearFilter === yr
                  ? 'bg-white text-[#0565FF] shadow-sm font-semibold'
                  : 'text-slate-500 hover:text-slate-700'
                }`}
            >
              {yr === 'All' ? 'All Years' : `AY ${yr}`}
            </button>
          ))}
        </div>
      )}

      {/* 2-Column Card Grid: Class overview on "All", Student cards when a class or search is active */}
      {activeTab === 'All' && !debouncedSearch ? (
        <ClassesCardGrid
          classes={classes}
          batchDetails={batchDetails}
          batchesByYear={batchesByYear}
          academicYears={academicYears}
          selectedYear={selectedYearFilter}
          students={data}
          loading={loading}
          onSelectClass={(cls, meta) => {
            setActiveTab(cls)
            setActiveYear(meta?.academicYear || '')
          }}
          onAddStudent={(cls, meta) => {
            const info = meta || batchDetails[cls]
            setFormModal({
              open: true,
              student: null,
              defaultClass: info?.standard || cls,
              defaultSection: info?.section || '',
              defaultEnrolledOn: info?.startDate || '',
            })
          }}
          onEditBatch={(cls, meta) =>
            setBatchModal({
              open: true,
              batch: { key: cls, name: cls, ...(meta || batchDetails[cls] || {}) },
            })
          }
          onDeleteBatch={(cls, meta, studentsInBatch) =>
            setDeleteBatchTarget({
              name: cls,
              academicYear: meta?.academicYear || '',
              studentsInBatch,
            })
          }
        />
      ) : (
        <StudentsCardGrid
          data={data}
          loading={loading}
          onEdit={(student) => setFormModal({ open: true, student })}
          onDelete={(student) => setDeleteTarget(student)}
        />
      )}

      <StudentFormModal
        isOpen={formModal.open}
        onClose={() => setFormModal({ open: false, student: null })}
        student={formModal.student}
        defaultClass={
          formModal.defaultClass ||
          (activeTab !== 'All'
            ? batchDetails[activeTab]?.standard || activeTab
            : undefined)
        }
        defaultSection={
          formModal.defaultSection ??
          (activeTab !== 'All' ? batchDetails[activeTab]?.section || '' : '')
        }
        defaultEnrolledOn={formModal.defaultEnrolledOn || ''}
        onSave={handleSave}
      />

      <AddBatchModal
        isOpen={batchModal.open}
        onClose={() => setBatchModal({ open: false, batch: null })}
        batch={batchModal.batch}
        onSave={handleSaveBatch}
      />

      <Modal
        isOpen={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        title="Delete Student"
        size="sm"
        footer={
          <>
            <button onClick={() => setDeleteTarget(null)} className="btn-outline">
              Cancel
            </button>
            <button
              onClick={confirmDelete}
              className="px-4 py-2 rounded-xl bg-red-600 hover:bg-red-700 text-white text-sm font-semibold transition-colors"
            >
              Delete Student
            </button>
          </>
        }
      >
        <div className="flex items-start gap-3">
          <div className="p-2 rounded-full bg-red-50 text-red-600 shrink-0">
            <AlertTriangle size={18} />
          </div>
          <p className="text-sm text-slate-600 leading-relaxed">
            Are you sure you want to delete <strong>{deleteTarget?.name}</strong> (
            <span className="tabular">{deleteTarget?.id}</span>)? This will permanently remove the student and their fee records.
          </p>
        </div>
      </Modal>

      <Modal
        isOpen={Boolean(deleteBatchTarget)}
        onClose={() => setDeleteBatchTarget(null)}
        title={`Delete Batch — ${deleteBatchTarget?.name || ''}`}
        size="sm"
        footer={
          <>
            <button onClick={() => setDeleteBatchTarget(null)} className="btn-outline">
              Cancel
            </button>
            <button
              onClick={confirmDeleteBatch}
              className="px-4 py-2 rounded-xl bg-red-600 hover:bg-red-700 text-white text-sm font-semibold transition-colors"
            >
              Delete Batch
            </button>
          </>
        }
      >
        <div className="flex items-start gap-3">
          <div className="p-2 rounded-full bg-red-50 text-red-600 shrink-0">
            <AlertTriangle size={18} />
          </div>
          <div className="text-sm text-slate-600 leading-relaxed flex flex-col gap-1.5">
            <p>
              Are you sure you want to delete batch{' '}
              <strong>{deleteBatchTarget?.name}</strong>
              {deleteBatchTarget?.academicYear ? ` (AY ${deleteBatchTarget.academicYear})` : ''}?
            </p>
            {deleteBatchTarget?.studentsInBatch?.length > 0 ? (
              <p className="text-red-600 font-medium">
                Warning: This will also permanently delete{' '}
                {deleteBatchTarget.studentsInBatch.length}{' '}
                {deleteBatchTarget.studentsInBatch.length === 1 ? 'student' : 'students'} inside this batch.
              </p>
            ) : (
              <p className="text-xs text-slate-400">
                This action cannot be undone.
              </p>
            )}
          </div>
        </div>
      </Modal>
    </div>
  )
}
