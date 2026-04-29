import { useState, useEffect } from 'react'
import {
  RadarChart, Radar, PolarGrid, PolarAngleAxis, PolarRadiusAxis,
  ScatterChart, Scatter, XAxis, YAxis, CartesianGrid, Tooltip,
  BarChart, Bar, Legend, ResponsiveContainer, Cell
} from 'recharts'
import { predictAPI, modelsAPI } from '../api/client'
import { Page, PageHeader, Card, CardHeader, Loading, Divider } from '../components/ui'
import s from './ComparePage.module.css'

const TT = { background:'#0b1020', border:'1px solid #172035', color:'#d8e8ff', fontSize:10, fontFamily:'IBM Plex Mono, monospace' }

export default function ComparePage() {
  const [metrics,  setMetrics]  = useState([])
  const [compare,  setCompare]  = useState(null)
  const [loading,  setLoading]  = useState(true)

  useEffect(() => {
    Promise.all([modelsAPI.metrics(), predictAPI.compare()]).then(([m, c]) => {
      setMetrics(m.data); setCompare(c.data)
    }).finally(() => setLoading(false))
  }, [])

  if (loading) return <Page><Loading /></Page>

  const classical  = metrics.filter(m => m.model_type === 'Classical ML')
  const generative = metrics.filter(m => m.model_type === 'Generative AI')

  const avgMetric = (arr, key) => arr.length ? (arr.reduce((s,m) => s + (m[key]||0), 0) / arr.length * 100) : 0

  const radarData = ['accuracy','precision','recall','f1_score','auc_roc'].map(k => ({
    metric: k.replace(/_/g,' ').toUpperCase(),
    'Classical ML':    +avgMetric(classical,  k).toFixed(1),
    'Generative AI':   +avgMetric(generative, k).toFixed(1),
  }))

  const scatterClassical  = classical.map(m  => ({ x: +(m.training_time||0), y: +(m.accuracy*100).toFixed(2), name: m.model_name }))
  const scatterGenerative = generative.map(m => ({ x: +(m.training_time||0), y: +(m.accuracy*100).toFixed(2), name: m.model_name }))

  const bestClassical  = classical.reduce( (b,m) => m.f1_score > (b.f1_score||0) ? m : b, {})
  const bestGenerative = generative.reduce((b,m) => m.f1_score > (b.f1_score||0) ? m : b, {})

  return (
    <Page>
      <PageHeader
        title="ML vs GenAI"
        desc="Deep performance comparison: Classical Machine Learning vs Generative Artificial Intelligence"
      />

      {/* Head-to-head summary */}
      <div className={s.h2h}>
        {[
          { label:'Avg Accuracy',   cl: avgMetric(classical,'accuracy'),  ga: avgMetric(generative,'accuracy'),  unit:'%' },
          { label:'Avg F1 Score',   cl: avgMetric(classical,'f1_score'),  ga: avgMetric(generative,'f1_score'),  unit:'%' },
          { label:'Avg AUC-ROC',    cl: avgMetric(classical,'auc_roc'),   ga: avgMetric(generative,'auc_roc'),   unit:'%' },
          { label:'Avg Confidence', cl: (compare?.classical?.avg_confidence||0)*100, ga:(compare?.generative?.avg_confidence||0)*100, unit:'%' },
          { label:'Predictions Run',cl: compare?.classical?.count||0,    ga: compare?.generative?.count||0, unit:'' },
        ].map(row => (
          <div key={row.label} className={s.h2hRow}>
            <div className={s.h2hVal} style={{ color:'var(--amber)' }}>{row.cl.toFixed(row.unit?1:0)}{row.unit}</div>
            <div className={s.h2hLabel}>{row.label}</div>
            <div className={s.h2hVal} style={{ color:'var(--cyan)'  }}>{row.ga.toFixed(row.unit?1:0)}{row.unit}</div>
          </div>
        ))}
        <div className={s.h2hHeader}>
          <span style={{color:'var(--amber)'}}>Classical ML</span>
          <span style={{color:'var(--text2)',fontSize:9}}>vs</span>
          <span style={{color:'var(--cyan)' }}>Generative AI</span>
        </div>
      </div>

      {/* Radar chart */}
<Divider 
  label="Multi-metric Radar Comparison" 
  style={{ '--divider-color': 'var(--amber)' }} 
/>
      <Card style={{ marginBottom:16 }}>
        <div style={{ padding:16, height:320 }}>
          <ResponsiveContainer>
            <RadarChart data={radarData}>
              <PolarGrid stroke="#172035" />
              <PolarAngleAxis 
  dataKey="metric" 
  tick={{ fill: '#fdfcfa', fontSize: 9, fontFamily: 'IBM Plex Mono' }} 
/>
              <PolarRadiusAxis angle={30} domain={[60,100]} tick={{ fill:'#374f72', fontSize:8 }} />
              <Radar name="Classical ML"  dataKey="Classical ML"  stroke="#ffb703" fill="#ffb703" fillOpacity={0.15} strokeWidth={2} />
              <Radar name="Generative AI" dataKey="Generative AI" stroke="#06d6f0" fill="#06d6f0" fillOpacity={0.15} strokeWidth={2} />
              <Legend iconSize={8} wrapperStyle={{ fontSize:9, fontFamily:'IBM Plex Mono', color:'#6b87b8' }} />
              <Tooltip contentStyle={TT} />
            </RadarChart>
          </ResponsiveContainer>
        </div>
      </Card>

      {/* Scatter: accuracy vs train time */}
<Divider 
  label="Accuracy vs Training Time Trade-off" 
  style={{ '--divider-color': 'var(--cyan)' }} 
/>


      <Card style={{ marginBottom:16 }}>
        <div style={{ padding:18, height:300 }}>
          <ResponsiveContainer>
            <ScatterChart>
              <CartesianGrid strokeDasharray="3 3" stroke="#172035" />
              <XAxis dataKey="x" name="Training Time (s)" unit="s" tick={{ fill:'#e3ebfa', fontSize:9 }} label={{ value:'Training Time (s)', position:'insideBottom', offset:1, fill:'#e3ecf8', fontSize:9 }} />
              <YAxis dataKey="y" name="Accuracy" unit="%" domain={[60,100]} tick={{ fill:'#ecf0f5', fontSize:9 }} label={{ value:'Accuracy (%)', angle:-90, position:'insideLeft', fill:'#d9e3f3', fontSize:9 }} />
              <Tooltip contentStyle={TT} cursor={{ strokeDasharray:'3 3' }}
                content={({payload}) => payload?.[0] ? (
                  <div style={{ background:'#0b1020', border:'1px solid #172035', padding:'8px 12px', fontSize:10, color:'#d8e8ff' }}>
                    <div style={{ marginBottom:4 }}>{payload[0].payload.name}</div>
                    <div>Accuracy: {payload[0].payload.y}%</div>
                    <div>Train time: {payload[0].payload.x}s</div>
                  </div>
                ) : null}
              />
              <Scatter name="Classical ML"  data={scatterClassical}  fill="#ffb703" shape="circle" />
              <Scatter name="Generative AI" data={scatterGenerative} fill="#06d6f0" shape="triangle" />
              <Legend iconSize={8} wrapperStyle={{ fontSize:9, fontFamily:'IBM Plex Mono', color:'#6b87b8' }} />
            </ScatterChart>
          </ResponsiveContainer>
        </div>
      </Card>

      {/* Best models callout */}
<Divider 
  label="Champion Models" 
  style={{ '--divider-color': 'var(--green)' }} 
/>
      <div className={s.champions}>
        <div className={s.champion} style={{ borderTopColor:'var(--amber)' }}>
          <div className={s.champLabel} style={{ color:'var(--amber)' }}>Best Classical ML</div>
          <div className={s.champName}>{bestClassical.model_name}</div>
          <div className={s.champStats}>
            <span>Acc: {((bestClassical.accuracy||0)*100).toFixed(2)}%</span>
            <span>F1: {((bestClassical.f1_score||0)*100).toFixed(2)}%</span>
            <span>AUC: {((bestClassical.auc_roc||0)*100).toFixed(2)}%</span>
          </div>
          <div className={s.champSub}>{bestClassical.notes}</div>
        </div>
        <div className={s.vs}>VS</div>
        <div className={s.champion} style={{ borderTopColor:'var(--cyan)' }}>
          <div className={s.champLabel} style={{ color:'var(--cyan)' }}>Best Generative AI</div>
          <div className={s.champName}>{bestGenerative.model_name}</div>
          <div className={s.champStats}>
            <span>Acc: {((bestGenerative.accuracy||0)*100).toFixed(2)}%</span>
            <span>F1: {((bestGenerative.f1_score||0)*100).toFixed(2)}%</span>
            <span>AUC: {((bestGenerative.auc_roc||0)*100).toFixed(2)}%</span>
          </div>
          <div className={s.champSub}>{bestGenerative.notes}</div>
        </div>
      </div>
    </Page>
  )
}
