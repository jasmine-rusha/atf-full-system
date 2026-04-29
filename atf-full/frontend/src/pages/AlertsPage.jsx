import { useState, useEffect } from 'react'
import { predictAPI } from '../api/client'
import { useToast } from '../context/ToastContext'
import { Page, PageHeader, Card, Btn, Loading, EmptyState } from '../components/ui'
import s from './AlertsPage.module.css'

const ICONS = { CRITICAL:'🔴', HIGH:'🟠', MEDIUM:'🟡', LOW:'🟢' }

export default function AlertsPage() {
  const toast = useToast()
  const [alerts,  setAlerts]  = useState([])
  const [loading, setLoading] = useState(true)
  const [filter,  setFilter]  = useState('all')

  const load = async () => {
    setLoading(true)
    try { const r = await predictAPI.alerts({ limit:100 }); setAlerts(r.data) }
    catch { toast('Failed to load alerts', 'error') }
    setLoading(false)
  }

  useEffect(() => { load() }, [])

  const markRead = async (id) => {
    try { await predictAPI.markRead(id); setAlerts(a => a.map(x => x.id===id ? {...x,is_read:true} : x)) }
    catch { toast('Failed to mark read', 'error') }
  }

  const markAll = async () => {
    try { await predictAPI.markAllRead(); load(); toast('All alerts marked as read') }
    catch { toast('Failed', 'error') }
  }

  const filtered = filter === 'unread' ? alerts.filter(a => !a.is_read)
                 : filter === 'critical' ? alerts.filter(a => a.severity === 'CRITICAL')
                 : alerts

  return (
    <Page>
      <PageHeader
        title="Threat Alerts"
        desc={`${alerts.filter(a=>!a.is_read).length} unread alerts`}
        action={
          <div style={{display:'flex',gap:8}}>
            <Btn variant="secondary" onClick={load}>↻ Refresh</Btn>
            <Btn variant="ghost" onClick={markAll}>Mark all read</Btn>
          </div>
        }
      />

      <div style={{display:'flex',gap:8,marginBottom:14}}>
        {[['all','All'],['unread','Unread'],['critical','Critical']].map(([k,l]) => (
          <button key={k} onClick={()=>setFilter(k)} style={{
            padding:'5px 14px', fontSize:9, letterSpacing:'.15em', textTransform:'uppercase', cursor:'pointer', transition:'.15s',
            background:'transparent', border:`1px solid ${filter===k?'var(--cyan)':'var(--border)'}`,
            color: filter===k ? 'var(--cyan)' : 'var(--text2)'
          }}>{l}</button>
        ))}
      </div>

      {loading ? <Loading /> : filtered.length === 0 ? (
        <EmptyState icon="✓" text="No alerts — system clear" />
      ) : (
        <div className={s.list}>
          {filtered.map(a => (
            <div key={a.id} className={`${s.item} ${s[`sev${a.severity}`]} ${a.is_read ? s.read : ''}`}>
              <span className={s.icon}>{ICONS[a.severity] || '⚠'}</span>
              <div className={s.body}>
                <div className={s.msg}>{a.message}</div>
                <div className={s.meta}>
                  {new Date(a.created_at).toLocaleString()} · {a.source || 'System'} · {a.alert_type}
                </div>
              </div>
              {!a.is_read && (
                <button className={s.readBtn} onClick={() => markRead(a.id)} title="Mark as read">✓</button>
              )}
            </div>
          ))}
        </div>
      )}
    </Page>
  )
}
