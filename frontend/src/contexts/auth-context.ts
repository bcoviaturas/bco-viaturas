import { createContext } from 'react'
import type { Usuario } from '../types/user.types'

export interface AuthState {
  user: Usuario | null
  carregando: boolean
  login: (identificador: string, senha: string) => Promise<void>
  logout: () => Promise<void>
  recarregar: () => Promise<void> // busca o usuário de novo (ex.: depois de trocar a senha)
}

export const AuthContext = createContext<AuthState | null>(null)