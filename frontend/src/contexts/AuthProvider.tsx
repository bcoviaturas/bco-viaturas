import { useCallback, useEffect, useState, type ReactNode } from 'react'
import { AuthContext } from './auth-context'
import { supabase } from '../services/supabase'
import { buscarUsuario, entrar, sair } from '../services/auth.service'
import type { Usuario } from '../types/user.types'

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<Usuario | null>(null)
  const [carregando, setCarregando] = useState(true)

  const recarregar = useCallback(async () => {
    const { data } = await supabase.auth.getSession()
    if (!data.session) {
      setUser(null)
      return
    }
    const u = await buscarUsuario(data.session.user.id)
    if (u?.ativo) {
      setUser(u)
    } else {
      await supabase.auth.signOut()
      setUser(null)
    }
  }, [])

  useEffect(() => {
    void recarregar().finally(() => setCarregando(false))
    const { data: sub } = supabase.auth.onAuthStateChange((_evento, sessao) => {
      if (!sessao) setUser(null)
    })
    return () => sub.subscription.unsubscribe()
  }, [recarregar])

  const login = async (identificador: string, senha: string) => {
    setUser(await entrar(identificador, senha))
  }
  const logout = async () => {
    await sair()
    setUser(null)
  }

  return (
    <AuthContext.Provider value={{ user, carregando, login, logout, recarregar }}>
      {children}
    </AuthContext.Provider>
  )
}