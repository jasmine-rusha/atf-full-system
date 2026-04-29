import { Outlet, NavLink, useNavigate } from 'react-router-dom'
import { useAuth } from '../../context/AuthContext'
import { useEffect, useState } from 'react'
import { predictAPI } from '../../api/client'
import s from './Layout.module.css'

const NAV = [
  { to: '/dashboard', icon: '◈', label: 'Dashboard' },
  { to: '/alerts',    icon: '⚠', label: 'Threat Alerts', badge: true },
  { to: '/predict',   icon: '◎', label: 'Predict Attack' },
  { to: '/history',   icon: '≡', label: 'Prediction Log' },
  { to: '/incidents', icon: '⛊', label: 'Incidents' },
  { to: '/models',    icon: '◇', label: 'Model Metrics' },
  { to: '/compare',   icon: '⊞', label: 'ML vs GenAI' },
]

export default function Layout() {
  const { user, logout } = useAuth()
  const navigate = useNavigate()
  const [alertCount, setAlertCount] = useState(0)
  const [time, setTime] = useState(new Date())

  useEffect(() => {
    const load = async () => {
      try {
        const res = await predictAPI.alerts({ unread_only: true, limit: 99 })
        setAlertCount(res.data.length)
      } catch {}
    }
    load()
    const poll = setInterval(load, 20000)
    const tick = setInterval(() => setTime(new Date()), 1000)
    return () => { clearInterval(poll); clearInterval(tick) }
  }, [])

  const handleLogout = () => { logout(); navigate('/login') }

  return (
    <div className={s.layout}>
      {/* ── SIDEBAR ── */}
      <aside className={s.sidebar}>
        <div className={s.logo}>
          <div className={s.logoMark}>ATF</div>
          <div className={s.logoSub}>Adversarial Threat Forecasting</div>
        </div>

        <nav className={s.nav}>
          <div className={s.navSection}>Overview</div>
          {NAV.slice(0,2).map(n => (
            <NavLink key={n.to} to={n.to} className={({ isActive }) => `${s.navItem} ${isActive ? s.active : ''}`}>
              <span className={s.navIcon}>{n.icon}</span>
              {n.label}
              {n.badge && alertCount > 0 && <span className={s.badge}>{alertCount}</span>}
            </NavLink>
          ))}
          <div className={s.navSection}>Analysis</div>
          {NAV.slice(2,4).map(n => (
            <NavLink key={n.to} to={n.to} className={({ isActive }) => `${s.navItem} ${isActive ? s.active : ''}`}>
              <span className={s.navIcon}>{n.icon}</span>{n.label}
            </NavLink>
          ))}
          <div className={s.navSection}>Security</div>
          {NAV.slice(4,5).map(n => (
            <NavLink key={n.to} to={n.to} className={({ isActive }) => `${s.navItem} ${isActive ? s.active : ''}`}>
              <span className={s.navIcon}>{n.icon}</span>{n.label}
            </NavLink>
          ))}
          <div className={s.navSection}>Research</div>
          {NAV.slice(5).map(n => (
            <NavLink key={n.to} to={n.to} className={({ isActive }) => `${s.navItem} ${isActive ? s.active : ''}`}>
              <span className={s.navIcon}>{n.icon}</span>{n.label}
            </NavLink>
          ))}
        </nav>

        <div className={s.sidebarBottom}>
          <div className={s.clock}>{time.toUTCString().replace('GMT','UTC')}</div>
          <div className={s.userRow}>
            <div className={s.avatar}>{user?.username?.[0]?.toUpperCase()}</div>
            <div className={s.userInfo}>
              <div className={s.userName}>{user?.username}</div>
              <div className={s.userRole}>{user?.role}</div>
            </div>
            <button className={s.logoutBtn} onClick={handleLogout} title="Sign out">⏻</button>
          </div>
        </div>
      </aside>

      {/* ── MAIN ── */}
      <main className={s.main}>
        <Outlet />
      </main>
    </div>
  )
}
