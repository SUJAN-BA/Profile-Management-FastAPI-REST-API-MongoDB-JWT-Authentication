import { useEffect } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import { CheckCircle2, Info, TriangleAlert, X, XCircle } from 'lucide-react'
import { useLocation } from 'react-router-dom'
import { useNotifications } from '../hooks/useNotifications'

const appearance = {
  success: { Icon: CheckCircle2, title: 'Success' },
  error: { Icon: XCircle, title: 'Error' },
  warning: { Icon: TriangleAlert, title: 'Attention' },
  info: { Icon: Info, title: 'Information' },
}

export default function ToastViewport() {
  const { notifications, dismiss } = useNotifications()
  const { pathname } = useLocation()
  const isAppPage = ['/dashboard', '/home', '/profile'].includes(pathname)

  return (
    <div className={`toast-viewport${isAppPage ? ' toast-viewport-app' : ''}`} role="region" aria-label="Notifications">
      <AnimatePresence initial={false}>
        {notifications.map((notification) => (
          <Toast key={notification.id} notification={notification} onDismiss={dismiss} />
        ))}
      </AnimatePresence>
    </div>
  )
}

function Toast({ notification, onDismiss }) {
  const { id, type, message, duration } = notification
  const { Icon, title } = appearance[type]

  useEffect(() => {
    const timeout = window.setTimeout(() => onDismiss(id), duration)
    return () => window.clearTimeout(timeout)
  }, [duration, id, onDismiss])

  return (
    <motion.div
      className={`toast toast-${type}`}
      role={type === 'error' ? 'alert' : 'status'}
      aria-live={type === 'error' ? 'assertive' : 'polite'}
      initial={{ opacity: 0, x: 24, y: -4 }}
      animate={{ opacity: 1, x: 0, y: 0 }}
      exit={{ opacity: 0, x: 18, scale: 0.98 }}
      transition={{ duration: 0.22, ease: 'easeOut' }}
      layout
    >
      <Icon className="toast-icon" size={20} aria-hidden="true" />
      <div className="toast-copy">
        <strong>{title}</strong>
        <p>{message}</p>
      </div>
      <button className="toast-dismiss" type="button" onClick={() => onDismiss(id)} aria-label="Dismiss notification">
        <X size={17} />
      </button>
    </motion.div>
  )
}
