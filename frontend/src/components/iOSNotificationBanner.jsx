import { motion, AnimatePresence } from 'framer-motion'
import { useEffect } from 'react'
import { Package, RefreshCw, Trash2 } from 'lucide-react'

const EVENT_ICONS = {
  create: Package,
  update: RefreshCw,
  delete: Trash2,
}
const EVENT_COLORS = {
  create: '#34C759',
  update: '#007AFF',
  delete: '#FF3B30',
}

export function iOSNotificationBanner({ notification, onDismiss, autoDismissMs = 4500 }) {
  useEffect(() => {
    if (!notification) return
    const t = setTimeout(onDismiss, autoDismissMs)
    return () => clearTimeout(t)
  }, [notification, onDismiss, autoDismissMs])

  const Icon = notification ? (EVENT_ICONS[notification.event] ?? Package) : Package
  const color = notification ? (EVENT_COLORS[notification.event] ?? '#007AFF') : '#007AFF'

  return (
    <AnimatePresence>
      {notification && (
        <motion.div
          className="fixed inset-x-3 z-[200] cursor-pointer"
          style={{ top: 'max(env(safe-area-inset-top, 0px), 12px)' }}
          initial={{ y: -120, opacity: 0, scale: 0.95 }}
          animate={{ y: 0,    opacity: 1, scale: 1 }}
          exit={{    y: -120, opacity: 0, scale: 0.95 }}
          transition={{ type: 'spring', damping: 22, stiffness: 280 }}
          onClick={onDismiss}
        >
          <div className="glass-card flex items-start gap-3 px-4 py-3">
            {/* App Icon */}
            <div className="w-10 h-10 rounded-xl flex items-center justify-center shrink-0" style={{ background: color }}>
              <Icon size={20} className="text-white" strokeWidth={2} />
            </div>

            {/* Content */}
            <div className="flex-1 min-w-0">
              <div className="flex items-center justify-between gap-2">
                <p className="text-[13px] font-semibold text-gray-500 uppercase tracking-wide">
                  AA Invent · Inventory
                </p>
                <p className="text-[11px] text-gray-400">now</p>
              </div>
              <p className="text-[14px] font-semibold text-gray-900 mt-0.5 truncate">
                {notification.part_number} — {notification.store}
              </p>
              <p className="text-[13px] text-gray-500 truncate">
                Qty: {notification.quantity} · {notification.location} · {notification.event.toUpperCase()}
              </p>
            </div>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  )
}
