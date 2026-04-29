import { useState, useEffect } from 'react'
import { predictAPI, modelsAPI } from '../api/client'
import { useToast } from '../context/ToastContext'
import { Page, PageHeader, Card, Btn, Field, Loading, SeverityPill, EmptyState } from '../components/ui'
import s from './PredictPage.module.css'

const DEFAULT_FEATURES = {
  duration:0, protocol_type:'tcp', src_bytes:0, dst_bytes:0, land:0,
  wrong_fragment:0, urgent:0, hot:0, num_failed_logins:0, logged_in:1,
  num_compromised:0, root_shell:0, su_attempted:0, num_root:0,
  num_file_creations:0, num_shells:0, num_access_files:0,
  num_outbound_cmds:0, is_host_login:0, is_guest_login:0,
}

const PRESETS = {
  'Normal Traffic':  { duration:0,  src_bytes:500,   dst_bytes:1200,  wrong_fragment:0, num_failed_logins:0, logged_in:1, root_shell:0, protocol_type:'tcp' },
  'DoS Attack':      { duration:120,src_bytes:55000, dst_bytes:0,     wrong_fragment:8, num_failed_logins:0, logged_in:0, root_shell:0, urgent:15, protocol_type:'tcp' },
  'DDoS Signature':  { duration:60, src_bytes:90000, dst_bytes:500,   wrong_fragment:12,num_failed_logins:0, logged_in:0, root_shell:0, urgent:20, protocol_type:'udp' },
  'Brute Force SSH': { duration:5,  src_bytes:200,   dst_bytes:100,   wrong_fragment:0, num_failed_logins:20,logged_in:0, root_shell:0, protocol_type:'tcp' },
  'Privilege Escal.':{ duration:2,  src_bytes:100,   dst_bytes:50,    wrong_fragment:0, num_failed_logins:0, logged_in:1, root_shell:1, su_attempted:1, num_compromised:5 },
  'Port Probe':      { duration:1,  src_bytes:0,     dst_bytes:0,     wrong_fragment:0, num_failed_logins:0, logged_in:0, root_shell:0, hot:3, protocol_type:'tcp' },
}

export default function PredictPage() {
  const toast = useToast()
  const [models,        setModels]   = useState({ classical:[], generative:[] })
  const [selectedModel, setSelected] = useState('')
  const [features,      setFeatures] = useState({ ...DEFAULT_FEATURES })
  const [result,        setResult]   = useState(null)
  const [loading,       setLoading]  = useState(false)

  useEffect(() => {
    modelsAPI.available().then(r => {
      setModels(r.data)
      setSelected(r.data.classical[0] || '')
    }).catch(() => toast('Failed to load models', 'error'))
  }, [])

  const setF = (k, v) => setFeatures(f => ({ ...f, [k]: v }))

  const loadPreset = (preset) => setFeatures(f => ({ ...f, ...PRESETS[preset] }))

  const handlePredict = async () => {
    if (!selectedModel) return toast('Please select a model', 'error')
    setLoading(true); setResult(null)
    try {
      const r = await predictAPI.predict({ ...features, model_name: selectedModel })
      setResult(r.data)
      if (['HIGH','CRITICAL'].includes(r.data.severity)) {
        toast(`⚠ ${r.data.severity}: ${r.data.predicted_attack} detected!`, 'warn')
      } else {
        toast(`Prediction complete: ${r.data.predicted_attack}`)
      }
    } catch(e) { toast(e.response?.data?.detail || 'Prediction failed', 'error') }
    setLoading(false)
  }

  const riskPct = result ? (result.risk_score * 100).toFixed(0) : 0
  const riskColor = riskPct >= 80 ? 'var(--red)' : riskPct >= 50 ? 'var(--amber)' : 'var(--green)'

  return (
    <Page>
      <PageHeader
        title="Predict Attack"
        desc="Input network traffic features — ML/AI models classify the threat type"
      />

      <div className={s.layout}>
        {/* ── LEFT COLUMN ── */}
        <div className={s.left}>
          {/* Model selector */}
          <Card style={{ marginBottom:14 }}>
            <div className={s.sectionTitle}>Select Model</div>
            <div className={s.sectionBody}>
              <div className={s.modelGroupLabel}>Classical ML</div>
              <div className={s.modelGrid}>
                {models.classical.map(m => (
                  <div key={m} className={`${s.modelOpt} ${selectedModel===m ? s.modelSelected : ''}`} onClick={() => setSelected(m)}>
                    <input type="radio" readOnly checked={selectedModel===m} />
                    <span>{m}</span>
                    <span className={s.badgeClassical}>ML</span>
                  </div>
                ))}
              </div>
              <div className={s.modelGroupLabel} style={{ marginTop:10 }}>Generative AI</div>
              <div className={s.modelGrid}>
                {models.generative.map(m => (
                  <div key={m} className={`${s.modelOpt} ${selectedModel===m ? s.modelSelected : ''}`} onClick={() => setSelected(m)}>
                    <input type="radio" readOnly checked={selectedModel===m} />
                    <span>{m}</span>
                    <span className={s.badgeGenAI}>AI</span>
                  </div>
                ))}
              </div>
            </div>
          </Card>

          {/* Feature input */}
          <Card>
            <div className={s.sectionTitle}>
              Network Traffic Features
              <div className={s.presets}>
                {Object.keys(PRESETS).map(p => (
                  <button key={p} className={s.presetBtn} onClick={() => loadPreset(p)}>{p}</button>
                ))}
              </div>
            </div>
            <div className={s.sectionBody}>
              <div className={s.featureGrid}>
                <Field label="Duration (s)">
                  <input type="number" value={features.duration} min={0} onChange={e=>setF('duration',+e.target.value)}/>
                </Field>
                <Field label="Protocol">
                  <select value={features.protocol_type} onChange={e=>setF('protocol_type',e.target.value)}>
                    <option>tcp</option><option>udp</option><option>icmp</option>
                  </select>
                </Field>
                <Field label="Src Bytes">
                  <input type="number" value={features.src_bytes} min={0} onChange={e=>setF('src_bytes',+e.target.value)}/>
                </Field>
                <Field label="Dst Bytes">
                  <input type="number" value={features.dst_bytes} min={0} onChange={e=>setF('dst_bytes',+e.target.value)}/>
                </Field>
                <Field label="Wrong Fragment">
                  <input type="number" value={features.wrong_fragment} min={0} onChange={e=>setF('wrong_fragment',+e.target.value)}/>
                </Field>
                <Field label="Urgent Packets">
                  <input type="number" value={features.urgent} min={0} onChange={e=>setF('urgent',+e.target.value)}/>
                </Field>
                <Field label="Hot Indicators">
                  <input type="number" value={features.hot} min={0} onChange={e=>setF('hot',+e.target.value)}/>
                </Field>
                <Field label="Failed Logins">
                  <input type="number" value={features.num_failed_logins} min={0} onChange={e=>setF('num_failed_logins',+e.target.value)}/>
                </Field>
                <Field label="Logged In">
                  <select value={features.logged_in} onChange={e=>setF('logged_in',+e.target.value)}>
                    <option value={1}>Yes</option><option value={0}>No</option>
                  </select>
                </Field>
                <Field label="Num Compromised">
                  <input type="number" value={features.num_compromised} min={0} onChange={e=>setF('num_compromised',+e.target.value)}/>
                </Field>
                <Field label="Root Shell">
                  <select value={features.root_shell} onChange={e=>setF('root_shell',+e.target.value)}>
                    <option value={0}>No</option><option value={1}>Yes</option>
                  </select>
                </Field>
                <Field label="SU Attempted">
                  <select value={features.su_attempted} onChange={e=>setF('su_attempted',+e.target.value)}>
                    <option value={0}>No</option><option value={1}>Yes</option>
                  </select>
                </Field>
                <Field label="Num Root">
                  <input type="number" value={features.num_root} min={0} onChange={e=>setF('num_root',+e.target.value)}/>
                </Field>
                <Field label="File Creations">
                  <input type="number" value={features.num_file_creations} min={0} onChange={e=>setF('num_file_creations',+e.target.value)}/>
                </Field>
                <Field label="Num Shells">
                  <input type="number" value={features.num_shells} min={0} onChange={e=>setF('num_shells',+e.target.value)}/>
                </Field>
                <Field label="Access Files">
                  <input type="number" value={features.num_access_files} min={0} onChange={e=>setF('num_access_files',+e.target.value)}/>
                </Field>
              </div>
              <div className={s.actionRow}>
                <Btn onClick={handlePredict} disabled={loading || !selectedModel}>
                  {loading ? 'Analyzing...' : 'Run Prediction →'}
                </Btn>
                <Btn variant="secondary" onClick={() => setFeatures({ ...DEFAULT_FEATURES })}>Reset</Btn>
              </div>
            </div>
          </Card>
        </div>

        {/* ── RIGHT COLUMN — RESULT ── */}
        <div className={s.right}>
          <Card style={{ height:'100%' }}>
            {loading && <Loading text="Running analysis..." />}

            {!loading && !result && (
              <EmptyState icon="◎" text="Run a prediction to see results" />
            )}

            {!loading && result && (
              <div className={s.result}>
                <div className={s.resultHeader}>
                  <div>
                    <div className={s.resultSub}>Detected Threat</div>
                    <div className={s.attackName} style={{
                      color: result.severity === 'CRITICAL' ? 'var(--red)' :
                             result.severity === 'HIGH'     ? 'var(--red)' :
                             result.severity === 'MEDIUM'   ? 'var(--amber)' : 'var(--green)'
                    }}>{result.predicted_attack}</div>
                    <div className={s.resultMeta}>#{result.prediction_id} · {result.model_used} · {result.model_type}</div>
                  </div>
                  <SeverityPill level={result.severity} />
                </div>

                <div className={s.metrics}>
                  <div className={s.metricBox}>
                    <div className={s.metricVal} style={{ color:'var(--cyan)' }}>
                      {(result.confidence * 100).toFixed(1)}%
                    </div>
                    <div className={s.metricLbl}>Confidence</div>
                  </div>
                  <div className={s.metricBox}>
                    <div className={s.metricVal} style={{ color: riskColor }}>{riskPct}%</div>
                    <div className={s.metricLbl}>Risk Score</div>
                  </div>
                  <div className={s.metricBox}>
                    <div className={s.metricVal} style={{ color:'var(--text2)', fontSize:14 }}>
                      {result.model_type === 'Classical ML' ? 'ML' : 'GEN-AI'}
                    </div>
                    <div className={s.metricLbl}>Model Type</div>
                  </div>
                </div>

                <div className={s.riskBar}>
                  <div className={s.riskBarLabel}>
                    <span>Risk Level</span><span>{riskPct}%</span>
                  </div>
                  <div className={s.riskTrack}>
                    <div className={s.riskFill} style={{ width:`${riskPct}%` }} />
                  </div>
                </div>

                <div className={s.explanation}>{result.explanation}</div>

                <div className={s.recsTitle}>Recommended Actions</div>
                {result.recommendations.map((r, i) => (
                  <div key={i} className={s.rec}>
                    <span className={s.recDot}>▸</span>{r}
                  </div>
                ))}
              </div>
            )}
          </Card>
        </div>
      </div>
    </Page>
  )
}
