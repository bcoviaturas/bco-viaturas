import { useEffect, useState, type ReactNode } from 'react'
import { AuthContext } from './auth-context'
import { supabase } from '../services/supabase'
import { buscarUsuario, entrar, sair } from '../services/auth.service'
import type { Usuario } from '../types/user.types'

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<Usuario | null>(null)
  const [carregando, setCarregando] = useState(true)

  useEffect(() => {
    supabase.auth.getSession().then(async ({ data }) => {
      if (data.session) {
        const u = await buscarUsuario(data.session.user.id)
        if (u?.ativo) setUser(u)
        else await supabase.auth.signOut()
      }
      setCarregando(false)
    })
    const { data: sub } = supabase.auth.onAuthStateChange((_evento, sessao) => {
      if (!sessao) setUser(null)
    })
    return () => sub.subscription.unsubscribe()
  }, [])

  const login = async (identificador: string, senha: string) => {
    setUser(await entrar(identificador, senha))
  }
  const logout = async () => {
    await sair()
    setUser(null)
  }

  return <AuthContext.Provider value={{ user, carregando, login, logout }}>{children}</AuthContext.Provider>
}   