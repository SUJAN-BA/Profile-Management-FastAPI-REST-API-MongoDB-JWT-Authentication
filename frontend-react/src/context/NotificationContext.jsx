import { useCallback, useMemo, useRef, useState } from 'react'
import { NotificationContext } from './notificationStore'

export function NotificationProvider({ children }) {
  const [notifications, setNotifications] = useState([])
  const nextId = useRef(0)

  const push = useCallback((type, message) => {
    const text = typeof message === 'string' ? message.trim() : ''
    if (!text) return
    const notification = {
      id: ++nextId.current,
      type,
      message: text,
      duration: type === 'error' ? 7000 : 5500,
    }

    setNotifications((current) => {
      if (current.some((item) => item.type === type && item.message === text)) return current
      return [notification, ...current].slice(0, 4)
    })
  }, [])

  const dismiss = useCallback((id) => {
    setNotifications((current) => current.filter((item) => item.id !== id))
  }, [])

  const success = useCallback((message) => push('success', message), [push])
  const error = useCallback((message) => push('error', message), [push])
  const warning = useCallback((message) => push('warning', message), [push])
  const info = useCallback((message) => push('info', message), [push])

  const value = useMemo(() => ({
    notifications,
    dismiss,
    success,
    error,
    warning,
    info,
  }), [notifications, dismiss, success, error, warning, info])

  return <NotificationContext.Provider value={value}>{children}</NotificationContext.Provider>
}
