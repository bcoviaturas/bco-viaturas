import { createContext } from 'react'
import type { Usuario } from '../types/user.types'

export interface AuthState {
  user: Usuario | null
  carregando: boolean
  login: (identificador: string, senha: string) => Promise<void>
  logout: () => Promise<void>
}

export const AuthContext = createContext<AuthState | null>(null)