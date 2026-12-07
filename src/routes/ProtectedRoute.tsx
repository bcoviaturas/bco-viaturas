import type { ReactNode } from 'react'
import { useAuth } from '../hooks/useAuth'
import NotFoundPage from '../pages/NotFound/NotFoundPage'
import type { Perfil } from '../types/user.types'

interface Props {
  roles?: Perfil[] // se informado, só esses perfis entram
  children: ReactNode
}

export function ProtectedRoute({ roles, children }: Props) {
  const { user, carregando } = useAuth()

  if (carregando) return <p className="p-6">Carregando…</p>
  if (!user) return <NotFoundPage />
  if (roles && !(user.roles && roles.includes(user.roles.nome))) return <NotFoundPage />

  return <>{children}</>
}