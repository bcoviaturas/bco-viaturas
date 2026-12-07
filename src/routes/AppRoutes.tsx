import { Navigate, Route, Routes } from 'react-router-dom'
import { useAuth } from '../hooks/useAuth'
import { ProtectedRoute } from './ProtectedRoute'
import { AppLayout } from '../components/Layout/AppLayout'
import LoginPage from '../pages/Login/LoginPage'
import PainelPage from '../pages/Painel/PainelPage'
import DeslocamentosDiaPage from '../pages/DeslocamentosDia/DeslocamentosDiaPage'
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
        <Route path="/deslocamentos/:data" element={<DeslocamentosDiaPage />} />
      </Route>

      <Route path="*" element={<NotFoundPage />} />
    </Routes>
  )
}