import { useCallback, useEffect, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { automationApi } from '../../../services/api/automationApi'
import { studentsApi } from '../../../services/api/studentsApi'
import ScheduleRulesTable from '../components/ScheduleRulesTable'
import TemplateEditorPanel from '../components/TemplateEditorPanel'
import MobileMessagePreview from '../components/MobileMessagePreview'
import DeliveryLogsTable from '../components/DeliveryLogsTable'
import DeliveryLogBatchesGrid from '../components/DeliveryLogBatchesGrid'
import { filterLogsForBatch } from '../utils/deliveryLogFilters'
import EditRuleModal from '../components/EditRuleModal'
import { Bot, List, Zap, ArrowLeft, Plus, Trash2 } from 'lucide-react'
import { useClasses } from '../../../shared/hooks/useClasses'
import toast from 'react-hot-toast'
import clsx from 'clsx'

const TABS = [
  { id: 'rules', label: 'Schedule Rules', icon: Zap },
  { id: 'templates', label: 'Templates', icon: Bot },
  { id: 'logs', label: 'Delivery Logs', icon: List },
]

export default function AutomationPage() {
  const [searchParams, setSearchParams] = useSearchParams()
  const { classes, batchDetails, batchesByYear, academicYears } = useClasses()
  const [activeYear, setActiveYear] = useState('All')
  const [selectedLogBatch, setSelectedLogBatch] = useState(null)
  const initialTab = searchParams.get('tab')
  const [activeTab, setActiveTab] = useState(
    TABS.some((t) => t.id === initialTab) ? initialTab : 'rules',
  )
  const [rules, setRules] = useState([])
  const [templates, setTemplates] = useState({})
  const [logs, setLogs] = useState([])
  const [studentsById, setStudentsById] = useState({})
  const [loading, setLoading] = useState(true)
  const [selectedTemplate, setSelectedTemplate] = useState(null)
  const [previewText, setPreviewText] = useState('')
  const [previewChannel, setPreviewChannel] = useState('whatsapp')
  const [editingRule, setEditingRule] = useState(null)

  useEffect(() => {
    const tabParam = searchParams.get('tab')
    if (tabParam && TABS.some((t) => t.id === tabParam)) {
      setActiveTab(tabParam)
    }
  }, [searchParams])

  useEffect(() => {
    setLoading(true)
    Promise.all([
      automationApi.getRules(),
      automationApi.getTemplates(),
      automationApi.getDeliveryLogs(),
      studentsApi.getStudents(),
    ]).then(([rulesData, templatesData, logsData, studentsData]) => {
      setRules(rulesData)
      setTemplates(templatesData)
      setLogs(logsData.data)
      const map = {}
      ;(studentsData?.data || []).forEach((s) => {
        map[s.id] = s
      })
      setStudentsById(map)
      // Default selected template
      const firstKey = Object.keys(templatesData)[0]
      if (firstKey) {
        setSelectedTemplate(templatesData[firstKey])
        setPreviewText(templatesData[firstKey].whatsapp || '')
      }
    }).finally(() => setLoading(false))
  }, [])

  const handleToggleRule = async (rule) => {
    const newStatus = rule.status === 'Active' ? 'Paused' : 'Active'
    await automationApi.toggleRule(rule.id, newStatus)
    setRules((prev) =>
      prev.map((r) => (r.id === rule.id ? { ...r, status: newStatus } : r)),
    )
    toast.success(`Rule "${rule.name}" ${newStatus === 'Active' ? 'activated' : 'paused'}.`)
  }

  const handleSaveTemplate = async ({ name, channel, body }) => {
    if (!selectedTemplate) return
    const updated = await automationApi.updateTemplate(selectedTemplate.id, {
      name,
      [channel]: body,
    })
    setTemplates((prev) => ({ ...prev, [selectedTemplate.id]: updated }))
    setSelectedTemplate(updated)
    toast.success('Template saved successfully!')
    setPreviewText(body)
    setPreviewChannel(channel)
  }

  const handleAddTemplate = async () => {
    const count = Object.keys(templates).length + 1
    const created = await automationApi.createTemplate({
      name: `Custom Template ${count}`,
    })
    setTemplates((prev) => ({ ...prev, [created.id]: created }))
    setSelectedTemplate(created)
    setPreviewText(created.whatsapp || '')
    setPreviewChannel('whatsapp')
    toast.success('New template created! Edit it on the right.')
  }

  const handleDeleteTemplate = async (tmpl) => {
    const entries = Object.values(templates)
    if (entries.length <= 1) return
    await automationApi.deleteTemplate(tmpl.id)
    const next = { ...templates }
    delete next[tmpl.id]
    setTemplates(next)
    if (selectedTemplate?.id === tmpl.id) {
      const first = Object.values(next)[0] || null
      setSelectedTemplate(first)
      setPreviewText(first?.whatsapp || '')
    }
    toast.success(`Template "${tmpl.name}" deleted.`)
  }

  const handlePreviewChange = useCallback((text, channel) => {
    setPreviewText(text)
    setPreviewChannel(channel)
  }, [])

  return (
    <div className="flex flex-col gap-5">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-xl font-bold text-slate-800">Reminder Automation</h2>
          <p className="text-sm text-slate-400 mt-0.5">
            Configure schedule rules, message templates, and monitor delivery.
          </p>
        </div>
      </div>

      {/* Tabs & Academic Year Filter */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-1 bg-gray-100 rounded-xl p-1 w-fit">
          {TABS.map((tab) => {
            const Icon = tab.icon
            return (
              <button
                key={tab.id}
                onClick={() => {
                  setActiveTab(tab.id)
                  setSelectedLogBatch(null)
                  setSearchParams({ tab: tab.id })
                }}
                className={clsx(
                  'flex items-center gap-2 px-4 py-1.5 rounded-lg text-sm font-medium transition-all',
                  activeTab === tab.id
                    ? 'bg-white text-[#F77F00] shadow-sm font-semibold'
                    : 'text-slate-500 hover:text-slate-700',
                )}
              >
                <Icon size={15} />
                {tab.label}
              </button>
            )
          })}
        </div>

        {activeTab === 'logs' && !selectedLogBatch && academicYears.length > 1 && (
          <div className="flex items-center gap-1 bg-gray-100 rounded-xl p-1 w-fit">
            {['All', ...academicYears].map((yr) => (
              <button
                key={yr}
                onClick={() => setActiveYear(yr)}
                className={clsx(
                  'px-3 py-1.5 rounded-lg text-xs font-medium transition-all',
                  activeYear === yr
                    ? 'bg-white text-[#0565FF] shadow-sm font-semibold'
                    : 'text-slate-500 hover:text-slate-700',
                )}
              >
                {yr === 'All' ? 'All Years' : `AY ${yr}`}
              </button>
            ))}
          </div>
        )}
      </div>

      {/* Rules tab */}
      {activeTab === 'rules' && (
        <div className="card overflow-hidden">
          <div className="px-5 py-4 border-b border-gray-100">
            <h3 className="text-sm font-semibold text-slate-700">Automation Rules</h3>
            <p className="text-xs text-slate-400 mt-0.5">
              Four fixed reminder stages — runs daily at 9:00 AM for all active rules. Automated emails and SMS are paced at 1 per minute (one by one) to avoid spam filters.
            </p>
          </div>
          <ScheduleRulesTable
            rules={rules}
            loading={loading}
            onToggle={handleToggleRule}
            onEdit={(rule) => setEditingRule(rule)}
          />
        </div>
      )}

      {/* Templates tab */}
      {activeTab === 'templates' && (
        <div className="grid grid-cols-1 xl:grid-cols-5 gap-5">
          {/* Template list */}
          <div className="xl:col-span-1 flex flex-col gap-2">
            <div className="flex items-center justify-between mb-1">
              <p className="text-xs font-semibold text-slate-500 uppercase tracking-wide">
                Templates
              </p>
              <button
                type="button"
                onClick={handleAddTemplate}
                className="inline-flex items-center gap-1 text-xs font-semibold text-[#0565FF] hover:underline"
              >
                <Plus size={13} />
                Add
              </button>
            </div>
            {Object.values(templates).map((tmpl) => (
              <div
                key={tmpl.id}
                className={clsx(
                  'w-full flex items-center justify-between gap-2 px-3 py-2.5 rounded-xl border text-sm font-medium transition-all',
                  selectedTemplate?.id === tmpl.id
                    ? 'bg-[#FFF3E6] border-[#F77F00] text-[#F77F00]'
                    : 'bg-white border-gray-200 text-slate-700 hover:bg-gray-50',
                )}
              >
                <button
                  type="button"
                  onClick={() => {
                    setSelectedTemplate(tmpl)
                    setPreviewText(tmpl.whatsapp || '')
                    setPreviewChannel('whatsapp')
                  }}
                  className="text-left flex-1 truncate"
                >
                  {tmpl.name}
                </button>
                {Object.keys(templates).length > 1 && (
                  <button
                    type="button"
                    onClick={() => handleDeleteTemplate(tmpl)}
                    className="p-1 rounded-md text-slate-400 hover:text-red-500 hover:bg-red-50 transition-colors shrink-0"
                    title={`Delete ${tmpl.name}`}
                  >
                    <Trash2 size={13} />
                  </button>
                )}
              </div>
            ))}
          </div>

          {/* Editor */}
          <div className="xl:col-span-2">
            <TemplateEditorPanel
              template={selectedTemplate}
              onSave={handleSaveTemplate}
              onPreviewChange={handlePreviewChange}
            />
          </div>

          {/* Preview */}
          <div className="xl:col-span-2">
            <MobileMessagePreview
              message={previewText}
              channel={previewChannel}
            />
          </div>
        </div>
      )}

      {/* Logs tab */}
      {activeTab === 'logs' && !selectedLogBatch && (
        <DeliveryLogBatchesGrid
          classes={classes}
          batchDetails={batchDetails}
          batchesByYear={batchesByYear}
          academicYears={academicYears}
          selectedYear={activeYear}
          logs={logs}
          studentsById={studentsById}
          loading={loading}
          onSelectBatch={(cls, meta) =>
            setSelectedLogBatch({ cls, meta })
          }
        />
      )}

      {activeTab === 'logs' && selectedLogBatch && (
        <div className="card overflow-hidden">
          <div className="px-5 py-4 border-b border-gray-100 flex items-center gap-3">
            <button
              type="button"
              onClick={() => setSelectedLogBatch(null)}
              className="p-2 rounded-xl border border-gray-200 bg-white text-slate-600 hover:text-slate-900 hover:bg-gray-50 transition-colors"
              title="Back to all batches"
            >
              <ArrowLeft size={16} />
            </button>
            <div>
              <h3 className="text-sm font-semibold text-slate-700">
                Delivery Logs · {selectedLogBatch.cls}
                {selectedLogBatch.meta?.academicYear
                  ? ` (AY ${selectedLogBatch.meta.academicYear})`
                  : ''}
              </h3>
              <p className="text-xs text-slate-400 mt-0.5">
                Real-time status of all reminder messages sent for this batch.
              </p>
            </div>
          </div>
          <DeliveryLogsTable
            logs={filterLogsForBatch(
              logs,
              studentsById,
              selectedLogBatch.cls,
              selectedLogBatch.meta,
            )}
            loading={loading}
          />
        </div>
      )}

      <EditRuleModal
        isOpen={Boolean(editingRule)}
        onClose={() => setEditingRule(null)}
        rule={editingRule?.id ? editingRule : null}
        onSave={async (id, payload) => {
          if (id) {
            await automationApi.updateRule(id, payload)
            setRules((prev) => prev.map((r) => (r.id === id ? { ...r, ...payload } : r)))
            toast.success('Rule updated successfully!')
          } else {
            const created = await automationApi.createRule(payload)
            setRules((prev) => [created, ...prev])
            toast.success('Rule added successfully!')
          }
        }}
      />
    </div>
  )
}
