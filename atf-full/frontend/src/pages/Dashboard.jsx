import { useEffect, useState } from 'react'
import {
  AreaChart, Area, BarChart, Bar, PieChart, Pie, Cell,
  XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer
} from 'recharts'
import { analyticsAPI, incidentAPI } from '../api/client'
import { Page, PageHeader, StatCard, Card, CardHeader, Loading } from '../components/ui'
import s from './Dashboard.module.css'

const PIE_COLORS = ['#f03e3e','#06d6f0','#ffb703','#2dd36f','#9b5de5','#ff6b6b','#00b4d8','#52b788','#e63946','#4cc9f0']
const SEV_COLORS = { LOW:'#2dd36f', MEDIUM:'#ffb703', HIGH:'#f03e3e', CRITICAL:'#ff0000' }

const TOOLTIP_STYLE = {
  background:'#0b1020', border:'1px solid #172035', color:'#d8e8ff', fontSize:10,
  fontFamily:'IBM Plex Mono, monospace', borderRadius:2,
}

export default function Dashboard() {
  const [data,     setData]     = useState(null)
  const [incStats, setIncStats] = useState(null)
  const [threat,   setThreat]   = useState(null)
  const [loading,  setLoading]  = useState(true)

  useEffect(() => {
    Promise.all([
      analyticsAPI.dashboard(),
      incidentAPI.stats(),
      analyticsAPI.threatSummary(),
    ]).then(([d, i, t]) => {
      setData(d.data)
      setIncStats(i.data)
      setThreat(t.data)
    }).finally(() => setLoading(false))

    const poll = setInterval(async () => {
      try {
        const [d, i, t] = await Promise.all([analyticsAPI.dashboard(), incidentAPI.stats(), analyticsAPI.threatSummary()])
        setData(d.data); setIncStats(i.data); setThreat(t.data)
      } catch {}
    }, 30000)
    return () => clearInterval(poll)
  }, [])

  if (loading) return <Page><Loading /></Page>
  if (!data)   return <Page><Loading text="Failed to load dashboard" /></Page>

  const { stats, attack_distribution, severity_distribution, daily_trend, top_models } = data
  const threatColor = { LOW:'#2dd36f', MEDIUM:'#ffb703', HIGH:'#f03e3e', CRITICAL:'#f03e3e' }

  return (
    <Page>
      <div className={s.topRow}>
        <PageHeader
          title="Dashboard"
          desc="Real-time adversarial threat intelligence overview"
        />
        {threat && (
          <div className={s.threatLevel} style={{ borderColor: threatColor[threat.threat_level] }}>
            <div className={s.tlLabel}>Threat Level</div>
            <div className={s.tlValue} style={{ color: threatColor[threat.threat_level] }}>
              {threat.threat_level}
            </div>
            <div className={s.tlSub}>{threat.predictions_24h} predictions (24h)</div>
          </div>
        )}
      </div>

      {/* STAT GRID */}
      <div className={s.statGrid}>
        <StatCard label="Total Predictions"  value={stats.total_predictions}   sub="All time"         accent="red" />
        <StatCard label="Open Incidents"     value={incStats?.open ?? '—'}     sub="Requires action"  accent="amber" />
        <StatCard label="Unread Alerts"      value={stats.unread_alerts}        sub="New threats"      accent="cyan" />
        <StatCard label="Critical Events"    value={stats.critical_incidents}   sub="Severity CRITICAL" accent="green" />
        <StatCard label="Avg Confidence"     value={`${(stats.avg_confidence*100).toFixed(1)}%`} sub="Across all models" accent="purple" />
        <StatCard label="Avg Risk Score"     value={`${(stats.avg_risk_score*100).toFixed(0)}%`} sub="Mean risk level"   accent="red" />
      </div>

      {/* CHARTS ROW 1 */}
      <div className={s.chartsGrid}>
        <Card>
          <CardHeader title="Attack Distribution" icon="◎ " />
          <div style={{ padding:16, height:240 }}>
            <ResponsiveContainer>
              <PieChart>
                <Pie data={attack_distribution} dataKey="count" nameKey="name" cx="50%" cy="50%" outerRadius={90} innerRadius={50} paddingAngle={2}>
                  {attack_distribution.map((_, i) => <Cell key={i} fill={PIE_COLORS[i % PIE_COLORS.length]} />)}
                </Pie>
                <Tooltip contentStyle={TOOLTIP_STYLE} />
                <Legend iconSize={8} wrapperStyle={{ fontSize:9, fontFamily:'IBM Plex Mono, monospace', color:'#6b87b8' }} />
              </PieChart>
            </ResponsiveContainer>
          </div>
        </Card>

        <Card>
          <CardHeader title="Severity Breakdown" icon="◎ " />
          <div style={{ padding:16, height:240 }}>
            <ResponsiveContainer>
              <BarChart data={severity_distribution} barSize={28}>
                <CartesianGrid strokeDasharray="3 3" stroke="#172035" />
                <XAxis dataKey="severity" tick={{ fill:'#6b87b8', fontSize:9, fontFamily:'IBM Plex Mono' }} />
                <YAxis tick={{ fill:'#6b87b8', fontSize:9, fontFamily:'IBM Plex Mono' }} />
                <Tooltip contentStyle={TOOLTIP_STYLE} />
                <Bar dataKey="count" name="Count" radius={[2,2,0,0]}>
                  {severity_distribution.map((d, i) => <Cell key={i} fill={SEV_COLORS[d.severity] || '#06d6f0'} />)}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </Card>
      </div>

      {/* TREND CHART */}
      <Card style={{ marginBottom:16 }}>
        <CardHeader title="14-Day Activity Trend" icon="◎ " />
        <div style={{ padding:16, height:200 }}>
          <ResponsiveContainer>
            <AreaChart data={daily_trend}>
              <defs>
                <linearGradient id="gPred" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%"  stopColor="#06d6f0" stopOpacity={0.2}/>
                  <stop offset="95%" stopColor="#06d6f0" stopOpacity={0}/>
                </linearGradient>
                <linearGradient id="gInc" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%"  stopColor="#f03e3e" stopOpacity={0.2}/>
                  <stop offset="95%" stopColor="#f03e3e" stopOpacity={0}/>
                </linearGradient>
              </defs>
              <CartesianGrid strokeDasharray="3 3" stroke="#172035" />
              <XAxis dataKey="date" tick={{ fill:'#6b87b8', fontSize:8, fontFamily:'IBM Plex Mono' }} />
              <YAxis tick={{ fill:'#6b87b8', fontSize:8, fontFamily:'IBM Plex Mono' }} />
              <Tooltip contentStyle={TOOLTIP_STYLE} />
              <Legend iconSize={8} wrapperStyle={{ fontSize:9, fontFamily:'IBM Plex Mono, monospace', color:'#6b87b8' }} />
              <Area type="monotone" dataKey="predictions" name="Predictions" stroke="#06d6f0" fill="url(#gPred)" strokeWidth={2} dot={false} />
              <Area type="monotone" dataKey="incidents"   name="Incidents"   stroke="#f03e3e" fill="url(#gInc)"  strokeWidth={2} dot={false} />
            </AreaChart>
          </ResponsiveContainer>
        </div>
      </Card>

      {/* BOTTOM ROW */}
      <div className={s.bottomGrid}>
        <Card>
          <CardHeader title="Top Models Used" icon="◇ " />
          <div style={{ padding:'8px 0' }}>
            {top_models.length === 0 && <div style={{ padding:'24px', textAlign:'center', color:'var(--muted)', fontSize:10 }}>No data yet</div>}
            {top_models.map((m, i) => (
              <div key={i} className={s.modelRow}>
                <span className={s.modelRank}>#{i+1}</span>
                <span className={s.modelName}>{m.model}</span>
                <span className={s.modelCount}>{m.count} runs</span>
              </div>
            ))}
          </div>
        </Card>
        <Card>
          <CardHeader title="Incident Summary" icon="⛊ " />
          <div style={{ padding:'8px 0' }}>
            {[
              { label:'Open',         val:incStats?.open ?? 0,          color:'var(--red)' },
              { label:'Investigating',val:incStats?.investigating ?? 0,  color:'var(--amber)' },
              { label:'Resolved',     val:incStats?.resolved ?? 0,       color:'var(--green)' },
              { label:'Closed',       val:incStats?.closed ?? 0,         color:'var(--muted)' },
              { label:'Critical',     val:incStats?.critical ?? 0,       color:'var(--red)' },
            ].map(r => (
              <div key={r.label} className={s.incRow}>
                <span className={s.incLabel}>{r.label}</span>
                <span className={s.incVal} style={{ color:r.color }}>{r.val}</span>
              </div>
            ))}
          </div>
        </Card>
      </div>
    </Page>
  )
}
