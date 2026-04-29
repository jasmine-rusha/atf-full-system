import { useState, useEffect } from 'react'
import { RadarChart, Radar, PolarGrid, PolarAngleAxis, BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer, Cell } from 'recharts'
import { modelsAPI } from '../api/client'
import { useToast } from '../context/ToastContext'
import { Page, PageHeader, Card, CardHeader, Btn, Loading, Divider } from '../components/ui'
import s from './ModelsPage.module.css'

const TT = { background:'#0b1020', border:'1px solid #172035', color:'#d8e8ff', fontSize:10, fontFamily:'IBM Plex Mono, monospace', borderRadius:2 }

export default function ModelsPage() {
  const toast = useToast()
  const [metrics,    setMetrics]    = useState([])
  const [loading,    setLoading]    = useState(true)
  const [retraining, setRetraining] = useState(false)

  useEffect(() => {
    modelsAPI.metrics().then(r => setMetrics(r.data)).catch(() => toast('Failed to load metrics', 'error')).finally(() => setLoading(false))
  }, [])

  const handleRetrain = async () => {
    setRetraining(true)
    try { await modelsAPI.retrain(); toast('Models retrained successfully') }
    catch(e) { toast(e.response?.data?.detail || 'Retrain failed', 'error') }
    setRetraining(false)
  }

  const classical  = metrics.filter(m => m.model_type === 'Classical ML')
  const generative = metrics.filter(m => m.model_type === 'Generative AI')

  const barData = metrics.map(m => ({
    name: m.model_name.length > 12 ? m.model_name.substring(0,12)+'…' : m.model_name,
    Accuracy:  +(m.accuracy  * 100).toFixed(2),
    'F1 Score':+(m.f1_score  * 100).toFixed(2),
    'AUC-ROC': +(m.auc_roc   * 100).toFixed(2),
    type: m.model_type,
  }))

  const radarData = ['accuracy','precision','recall','f1_score','auc_roc'].map(k => {
    const row = { metric: k.replace('_', ' ').replace('f1', 'F1').replace('auc', 'AUC').toUpperCase() }
    metrics.forEach(m => { row[m.model_name] = +(m[k] * 100).toFixed(1) })
    return row
  })

  if (loading) return <Page><Loading /></Page>

  return (
    <Page>
      <PageHeader
        title="Model Metrics"
        desc="Performance comparison: Classical ML vs Generative AI"
        action={<Btn variant="ghost" onClick={handleRetrain} disabled={retraining}>{retraining ? 'Retraining...' : '↺ Retrain'}</Btn>}
      />

      <Divider label="Classical Machine Learning" />
      <div className={s.cardGrid}>
        {classical.map(m => <ModelCard key={m.model_name} m={m} color="var(--amber)" />)}
      </div>

      <Divider label="Generative AI Models" />
      <div className={s.cardGrid}>
        {generative.map(m => <ModelCard key={m.model_name} m={m} color="var(--cyan)" />)}
      </div>

      <Divider label="Accuracy vs F1 vs AUC-ROC" />
      <Card style={{ marginBottom:16 }}>
        <div style={{ padding:'16px 16px 8px', height:320 }}>
          <ResponsiveContainer>
            <BarChart data={barData} barGap={2}>
              <CartesianGrid strokeDasharray="3 3" stroke="#172035" />
              <XAxis dataKey="name" tick={{ fill:'#6b87b8', fontSize:8, fontFamily:'IBM Plex Mono' }} />
              <YAxis domain={[60,100]} tick={{ fill:'#6b87b8', fontSize:8, fontFamily:'IBM Plex Mono' }} unit="%" />
              <Tooltip contentStyle={TT} formatter={(v) => `${v}%`} />
              <Legend iconSize={8} wrapperStyle={{ fontSize:9, fontFamily:'IBM Plex Mono', color:'#6b87b8' }} />
              <Bar dataKey="Accuracy"  fill="#06d6f0" radius={[2,2,0,0]} />
              <Bar dataKey="F1 Score"  fill="#ffb703" radius={[2,2,0,0]} />
              <Bar dataKey="AUC-ROC"   fill="#2dd36f" radius={[2,2,0,0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </Card>
    </Page>
  )
}

function ModelCard({ m, color }) {
  const pct = v => v ? (v*100).toFixed(2)+'%' : '—'
  const good = v => v >= .9
  return (
    <div className={s.modelCard} style={{ borderTopColor: color }}>
      <div className={s.mName}>{m.model_name}</div>
      <div className={s.mType} style={{ color }}>{m.model_type}</div>
      {[
        ['Accuracy',      m.accuracy],
        ['Precision',     m.precision],
        ['Recall',        m.recall],
        ['F1 Score',      m.f1_score],
        ['AUC-ROC',       m.auc_roc],
        ['Train Time',    null, `${m.training_time}s`],
        ['Dataset Size',  null, `${(m.dataset_size||0).toLocaleString()} samples`],
      ].map(([label, val, raw]) => (
        <div key={label} className={s.mRow}>
          <span className={s.mLabel}>{label}</span>
          <span className={s.mVal} style={{ color: val !== null ? (good(val)?'var(--green)':'var(--amber)') : 'var(--text2)' }}>
            {raw || pct(val)}
          </span>
        </div>
      ))}
      {m.notes && <div className={s.mNotes}>{m.notes}</div>}
    </div>
  )
}
