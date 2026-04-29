import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom'
import { AuthProvider, useAuth } from './context/AuthContext'
import { ToastProvider } from './context/ToastContext'
import Layout from './components/layout/Layout'
import LoginPage    from './pages/LoginPage'
import Dashboard    from './pages/Dashboard'
import PredictPage  from './pages/PredictPage'
import HistoryPage  from './pages/HistoryPage'
import IncidentsPage from './pages/IncidentsPage'
import AlertsPage   from './pages/AlertsPage'
import ModelsPage   from './pages/ModelsPage'
import ComparePage  from './pages/ComparePage'

function PrivateRoute({ children }) {
  const { user, loading } = useAuth()
  if (loading) return <div style={{ display:'flex', alignItems:'center', justifyContent:'center', height:'100vh', color:'var(--text2)', fontSize:11, letterSpacing:'.2em' }}>LOADING...</div>
  return user ? children : <Navigate to="/login" replace />
}

export default function App() {
  return (
    <AuthProvider>
      <ToastProvider>
        <BrowserRouter>
          <Routes>
  <Route path="/login" element={<LoginPage />} />

  <Route path="/" element={<PrivateRoute><Layout /></PrivateRoute>}>
    <Route index element={<Navigate to="/dashboard" replace />} />
    <Route path="dashboard"  element={<Dashboard />} />
    <Route path="predict"    element={<PredictPage />} />
    <Route path="history"    element={<HistoryPage />} />
    <Route path="incidents"  element={<IncidentsPage />} />
    <Route path="alerts"     element={<AlertsPage />} />
    <Route path="models"     element={<ModelsPage />} />
    <Route path="compare"    element={<ComparePage />} />
  </Route>

  {/* fallback */}
  <Route path="*" element={<Navigate to="/login" replace />} />
</Routes>
        </BrowserRouter>
      </ToastProvider>
    </AuthProvider>
  )
}
