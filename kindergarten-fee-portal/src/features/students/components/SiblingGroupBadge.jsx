import { Users } from 'lucide-react'

export default function SiblingGroupBadge({ group }) {
  if (!group) return null
  return (
    <span
      className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-medium border bg-slate-100 text-slate-600 border-slate-200"
      title={`Sibling group: ${group}`}
    >
      <Users size={10} />
      {group}
    </span>
  )
}
