import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import s from './LoginPage.module.css'

export default function LoginPage() {
  const { login, demoLogin, register } = useAuth()
  const navigate = useNavigate()
  const [tab,  setTab]  = useState('login')
  const [err,  setErr]  = useState('')
  const [busy, setBusy] = useState(false)

  const [lForm, setLForm] = useState({ username:'', password:'' })
  const [rForm, setRForm] = useState({ username:'', email:'', password:'', full_name:'', role:'analyst' })

  const handleLogin = async () => {
    setErr(''); setBusy(true)
    try { await login(lForm.username, lForm.password); navigate('/dashboard') }
    catch(e){ setErr(e.response?.data?.detail || 'Login failed') }
    setBusy(false)
  }
const handleRegister = async () => {
  setErr('')
  setBusy(true)

  // ✅ Step 1: basic validation
  if (!rForm.username || !rForm.password || !rForm.email) {
    setErr('Please fill all required fields')
    setBusy(false)
    return
  }

  try {
    // ✅ Step 2: create account
    await register(rForm)

    // ✅ Step 3: auto login after register
    await login(rForm.username, rForm.password)

    // ✅ Step 4: go dashboard
    navigate('/dashboard')

  } catch(e){
    console.log(e.response?.data)  // 👈 IMPORTANT DEBUG
    setErr(e.response?.data?.detail || 'Registration failed')
  }

  setBusy(false)
}

  const handleDemo = async () => {
    setErr(''); setBusy(true)
    try { await demoLogin(); navigate('/dashboard') }
    catch(e){ setErr(e.response?.data?.detail || 'Demo login failed') }
    setBusy(false)
  }

  return (
    <div className={s.screen}>
      <canvas id="particle-canvas" className={s.canvas} />
      <div className={s.box}>
        <div className={s.topBar} />
        <div className={s.brand}>
          <div className={s.logo}>ATF</div>
          <div className={s.tagline}>Adversarial Threat Forecasting System</div>
          <div className={s.version}></div>
        </div>

        <div className={s.tabs}>
          <button className={`${s.tab} ${tab==='login'?s.activeTab:''}`}    onClick={()=>{setTab('login');setErr('')}}>Sign In</button>
          <button className={`${s.tab} ${tab==='register'?s.activeTab:''}`} onClick={()=>{setTab('register');setErr('')}}>Register</button>
        </div>

        {tab === 'login' ? (
          <div className={s.form}>
            <div className={s.field}><label>Username</label>
              <input value={lForm.username} onChange={e=>setLForm({...lForm,username:e.target.value})}
                     placeholder="analyst_01" onKeyDown={e=>e.key==='Enter'&&handleLogin()}/>
            </div>
            <div className={s.field}><label>Password</label>
              <input type="password" value={lForm.password} onChange={e=>setLForm({...lForm,password:e.target.value})}
                     placeholder="••••••••" onKeyDown={e=>e.key==='Enter'&&handleLogin()}/>
            </div>
            <button className={s.btnPrimary} onClick={handleLogin} disabled={busy}>
              {busy ? 'Authenticating...' : 'Authenticate →'}
            </button>
            <button className={s.btnDemo} onClick={handleDemo} disabled={busy}>
              ⚡ One-Click Demo Access
            </button>
          </div>
        ) : (
          <div className={s.form}>
            <div className={s.formGrid}>
              <div className={s.field}><label>Username</label>
                <input value={rForm.username} onChange={e=>setRForm({...rForm,username:e.target.value})} placeholder="analyst_01"/>
              </div>
              <div className={s.field}><label>Full Name</label>
                <input value={rForm.full_name} onChange={e=>setRForm({...rForm,full_name:e.target.value})} placeholder="Jane Smith"/>
              </div>
            </div>
            <div className={s.field}><label>Email</label>
              <input type="email" value={rForm.email} onChange={e=>setRForm({...rForm,email:e.target.value})} placeholder="analyst@org.com"/>
            </div>
            <div className={s.field}><label>Password</label>
<input 
  type="password" 
  value={rForm.password} 
  onChange={e=>setRForm({...rForm,password:e.target.value})} 
  placeholder="Min 6 characters"
  onKeyDown={e => e.key === 'Enter' && handleRegister()}
/>
            </div>
            <div className={s.field}><label>Role</label>
              <select value={rForm.role} onChange={e=>setRForm({...rForm,role:e.target.value})}>
                <option value="analyst">Analyst</option>
                <option value="viewer">Viewer</option>
                <option value="admin">Admin</option>
              </select>
            </div>
            <button 
  className={s.btnPrimary} 
  onClick={handleRegister} 
  disabled={busy || !rForm.username || !rForm.password || !rForm.email}
>
              {busy ? 'Creating...' : 'Create Account'}
            </button>
          </div>
        )}

        {err && <div className={s.err}>{err}</div>}

        <div className={s.footer}>
          ATF — Adversarial Threat Forecasting · Academic Use Only
        </div>
      </div>
    </div>
  )
}
