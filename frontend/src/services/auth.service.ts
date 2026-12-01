import { supabase } from './supabase'
import { chamarApi } from './api'
import type { Usuario } from '../types/user.types'

export const EMAIL_DOMINIO = '@bco.viaturas'

const identificadorValido = (v: string) => v === 'admin' || /^\d{4}$/.test(v)

export async function buscarUsuario(authUserId: string): Promise<Usuario | null> {
  const { data } = await supabase
    .from('usuarios')
    .select('*, roles(nome)')
    .eq('auth_user_id', authUserId)
    .maybeSingle()
  return data as unknown as Usuario | null
}

export async function entrar(identificador: string, senha: string): Promise<Usuario> {
  const id = identificador.trim().toLowerCase()
  if (!identificadorValido(id)) throw new Error('Informe "admin" ou o crachá de 4 dígitos.')

  const { data, error } = await supabase.auth.signInWithPassword({
    email: `${id}${EMAIL_DOMINIO}`, // concatenação "por baixo dos panos"
    password: senha,
  })
  if (error || !data.user) throw new Error('Crachá/usuário ou senha inválidos.')

  const usuario = await buscarUsuario(data.user.id)
  if (!usuario || !usuario.ativo) {
    await supabase.auth.signOut()
    throw new Error('Este usuário não tem acesso ao sistema.')
  }
  return usuario
}

// Troca a senha inicial no servidor e entra de novo com a senha nova (sessão limpa)
export async function trocarSenhaInicial(identificador: string, senhaNova: string): Promise<void> {
  await chamarApi('/api/auth/primeiro-acesso', { senha: senhaNova })
  const { error } = await supabase.auth.signInWithPassword({
    email: `${identificador}${EMAIL_DOMINIO}`,
    password: senhaNova,
  })
  if (error) throw new Error('Senha alterada. Saia e entre novamente com a nova senha.')
}

export const sair = () => supabase.auth.signOut()