import { Navigate, Route, Routes } from 'react-router-dom'
import { useAuth } from '../hooks/useAuth'
import { ProtectedRoute } from './ProtectedRoute'
import { AppLayout } from '../components/Layout/AppLayout'
import LoginPage from '../pages/Login/LoginPage'
import PainelPage from '../pages/Painel/PainelPage'
import NotFoundPage from '../pages/NotFound/NotFoundPage'

function Raiz() {
  const { user, carregando } = useAuth()
  if (carregando) return null
  return <Navigate to={user ? '/painel' : '/login'} replace />
}

export function AppRoutes() {
  return (
    <Routes>
      <Route path="/" element={<Raiz />} />
      <Route path="/login" element={<LoginPage />} />

      {/* Tudo aqui dentro exige login e usa o cabeçalho comum */}
      <Route element={<ProtectedRoute><AppLayout /></ProtectedRoute>}>
        <Route path="/painel" element={<PainelPage />} />
        {/* Futuro, só admin e supervisor:
        <Route path="/usuarios" element={<ProtectedRoute roles={['ADMINISTRADOR','SUPERVISOR']}><UsuariosPage /></ProtectedRoute>} /> */}
      </Route>

      <Route path="*" element={<NotFoundPage />} />
    </Routes>
  )
}