import { createContext, useContext, useState, useCallback } from 'react'

const ToastContext = createContext(null)

export function ToastProvider({ children }) {
  const [toasts, setToasts] = useState([])

  const toast = useCallback((message, type = 'success') => {
    const id = Date.now() + Math.random()
    setToasts(t => [...t, { id, message, type }])
    setTimeout(() => setToasts(t => t.filter(x => x.id !== id)), 3500)
  }, [])

  return (
    <ToastContext.Provider value={toast}>
      {children}
      <div style={{ position:'fixed', bottom:24, right:24, zIndex:9999, display:'flex', flexDirection:'column', gap:8 }}>
        {toasts.map(t => (
          <div key={t.id} style={{
            background: 'var(--card)',
            border: `1px solid var(--border)`,
            borderLeft: `3px solid ${t.type === 'error' ? 'var(--red)' : t.type === 'warn' ? 'var(--amber)' : 'var(--green)'}`,
            padding: '12px 16px',
            maxWidth: 340,
            fontSize: 11,
            color: 'var(--text)',
            animation: 'slideIn .3s ease',
            boxShadow: '0 8px 32px rgba(0,0,0,.5)',
          }}>
            {t.message}
          </div>
        ))}
      </div>
    </ToastContext.Provider>
  )
}

export const useToast = () => useContext(ToastContext)
