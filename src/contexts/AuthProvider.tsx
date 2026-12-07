import { useCallback, useEffect, useState, type ReactNode } from 'react'
import { AuthContext } from './auth-context'
import { supabase } from '../services/supabase'
import { buscarUsuario, entrar, sair } from '../services/auth.service'
import { CHAVE_AVISO, CHAVE_LOGIN_EM, DURACAO_SESSAO_MS } from '../config/sessao'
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

  // Encerra a sessão 4 horas depois do login (confere a cada 30 s e ao voltar para a aba)
  const userId = user?.id
  useEffect(() => {
    if (!userId) return
    // Sessões abertas antes deste recurso: começam a contar agora
    if (!localStorage.getItem(CHAVE_LOGIN_EM)) localStorage.setItem(CHAVE_LOGIN_EM, String(Date.now()))

    const verificar = () => {
      const inicio = Number(localStorage.getItem(CHAVE_LOGIN_EM))
      if (inicio && Date.now() - inicio >= DURACAO_SESSAO_MS) {
        sessionStorage.setItem(CHAVE_AVISO, 'Sua sessão expirou. Entre novamente.')
        localStorage.removeItem(CHAVE_LOGIN_EM)
        void sair().then(() => setUser(null))
      }
    }
    verificar()
    const intervalo = window.setInterval(verificar, 30_000)
    window.addEventListener('focus', verificar)
    document.addEventListener('visibilitychange', verificar)
    return () => {
      window.clearInterval(intervalo)
      window.removeEventListener('focus', verificar)
      document.removeEventListener('visibilitychange', verificar)
    }
  }, [userId])

  const login = async (identificador: string, senha: string) => {
    const usuario = await entrar(identificador, senha)
    localStorage.setItem(CHAVE_LOGIN_EM, String(Date.now())) // as 4 horas começam agora
    sessionStorage.removeItem(CHAVE_AVISO)
    setUser(usuario)
  }
  const logout = async () => {
    localStorage.removeItem(CHAVE_LOGIN_EM)
    await sair()
    setUser(null)
  }

  return (
    <AuthContext.Provider value={{ user, carregando, login, logout, recarregar }}>
      {children}
    </AuthContext.Provider>
  )
}