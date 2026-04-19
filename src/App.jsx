import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom'
import { useProfile } from './hooks/useProfile'
import Login from './pages/Login'
import Home from './pages/Home'
import Onboarding from './pages/Onboarding'
import LogFood from './pages/LogFood'
import LoadingSpinner from './components/shared/LoadingSpinner'

// Auth Guard wrapper
function RequireAuth({ children, requireProfile = true }) {
  const { session, profile, loading } = useProfile()

  if (loading) {
    return <LoadingSpinner />
  }

  if (!session) {
    return <Navigate to="/login" replace />
  }

  if (requireProfile && !profile) {
    return <Navigate to="/onboarding" replace />
  }

  if (!requireProfile && profile) {
    return <Navigate to="/" replace />
  }

  return children
}

export default function App() {
  const { session, loading } = useProfile()

  if (loading) {
    return <LoadingSpinner />
  }

  return (
    <Router>
      <Routes>
        <Route 
          path="/login" 
          element={session ? <Navigate to="/" replace /> : <Login />} 
        />
        <Route 
          path="/onboarding" 
          element={
            <RequireAuth requireProfile={false}>
              <Onboarding />
            </RequireAuth>
          } 
        />
        <Route 
          path="/" 
          element={
            <RequireAuth>
              <Home />
            </RequireAuth>
          } 
        />
        <Route 
          path="/log" 
          element={
            <RequireAuth>
              <LogFood />
            </RequireAuth>
          } 
        />
        {/* Placeholder for future routes */}
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </Router>
  )
}
