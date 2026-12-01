import { CheckCircle, XCircle, AlertCircle, Info, X } from 'lucide-react'
import clsx from 'clsx'

const configs = {
  success: {
    bg: 'bg-green-50 border-green-200',
    text: 'text-green-800',
    icon: CheckCircle,
    iconColor: 'text-green-500',
  },
  error: {
    bg: 'bg-red-50 border-red-200',
    text: 'text-red-800',
    icon: XCircle,
    iconColor: 'text-red-500',
  },
  warning: {
    bg: 'bg-amber-50 border-amber-200',
    text: 'text-amber-800',
    icon: AlertCircle,
    iconColor: 'text-amber-500',
  },
  info: {
    bg: 'bg-blue-50 border-blue-200',
    text: 'text-blue-800',
    icon: Info,
    iconColor: 'text-blue-500',
  },
}

export default function ToastBanner({ toasts = [], onRemove }) {
  return (
    <div className="fixed top-4 right-4 z-[100] flex flex-col gap-2 w-80">
      {toasts.map((toast) => {
        const cfg = configs[toast.type] || configs.info
        const Icon = cfg.icon
        return (
          <div
            key={toast.id}
            className={clsx(
              'flex items-start gap-3 px-4 py-3 rounded-xl border shadow-md',
              cfg.bg,
            )}
          >
            <Icon size={18} className={clsx('mt-0.5 shrink-0', cfg.iconColor)} />
            <p className={clsx('flex-1 text-sm font-medium', cfg.text)}>{toast.message}</p>
            <button
              onClick={() => onRemove?.(toast.id)}
              className={clsx('shrink-0 mt-0.5', cfg.iconColor, 'hover:opacity-70')}
            >
              <X size={15} />
            </button>
          </div>
        )
      })}
    </div>
  )
}
