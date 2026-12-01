import { useEffect, useState } from 'react'
import Modal from '../../../shared/components/Modal'
import { Plus, Trash2 } from 'lucide-react'

export default function ManageClassesModal({ isOpen, onClose, classes, onSave }) {
  const [items, setItems] = useState([])
  const [newClass, setNewClass] = useState('')

  useEffect(() => {
    if (isOpen) {
      setItems([...classes])
      setNewClass('')
    }
  }, [isOpen, classes])

  const handleRename = (idx, value) => {
    setItems((prev) => prev.map((item, i) => (i === idx ? value : item)))
  }

  const handleRemove = (idx) => {
    if (items.length <= 1) return
    setItems((prev) => prev.filter((_, i) => i !== idx))
  }

  const handleAdd = () => {
    const trimmed = newClass.trim()
    if (!trimmed || items.includes(trimmed)) return
    setItems((prev) => [...prev, trimmed])
    setNewClass('')
  }

  const handleSave = () => {
    const valid = items.map((i) => i.trim()).filter(Boolean)
    if (valid.length === 0) return
    onSave(valid)
    onClose()
  }

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title="Edit Classes"
      size="sm"
      footer={
        <>
          <button onClick={onClose} className="btn-outline">Cancel</button>
          <button onClick={handleSave} className="btn-brand">Save Classes</button>
        </>
      }
    >
      <div className="flex flex-col gap-3">
        <p className="text-xs text-slate-400">
          Rename, add, or remove class options shown in Student Registry and filters.
        </p>

        <div className="flex flex-col gap-2">
          {items.map((cls, idx) => (
            <div key={idx} className="flex items-center gap-2">
              <input
                type="text"
                value={cls}
                onChange={(e) => handleRename(idx, e.target.value)}
                className="input flex-1"
                placeholder="Class name"
              />
              <button
                type="button"
                onClick={() => handleRemove(idx)}
                disabled={items.length <= 1}
                className="p-2 rounded-lg text-slate-400 hover:text-red-500 hover:bg-red-50 disabled:opacity-30 transition-colors"
                title="Remove class"
              >
                <Trash2 size={15} />
              </button>
            </div>
          ))}
        </div>

        <div className="pt-2 border-t border-slate-100 flex items-center gap-2">
          <input
            type="text"
            value={newClass}
            onChange={(e) => setNewClass(e.target.value)}
            onKeyDown={(e) => e.key === 'Enter' && (e.preventDefault(), handleAdd())}
            placeholder="Add new class (e.g. Nursery)"
            className="input flex-1"
          />
          <button
            type="button"
            onClick={handleAdd}
            disabled={!newClass.trim()}
            className="btn-outline px-3 disabled:opacity-40"
          >
            <Plus size={15} />
            Add
          </button>
        </div>
      </div>
    </Modal>
  )
}
