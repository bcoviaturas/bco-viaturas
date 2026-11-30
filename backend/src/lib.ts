import { createClient } from '@supabase/supabase-js'
import type { Request, Response } from 'express'

export const EMAIL_DOMINIO = process.env.EMAIL_DOMINIO ?? '@bco.viaturas'
export const emailDe = (identificador: string) => `${identificador}${EMAIL_DOMINIO}`

// Cliente com chave secreta: só existe no servidor.
export const supabaseAdmin = createClient(
  process.env.SUPABASE_URL!,
  process.env.SUPABASE_SERVICE_ROLE_KEY!,
  { auth: { persistSession: false, autoRefreshToken: false } },
)

// Confere o token enviado pelo navegador e o perfil REAL no banco.
export async function exigirPerfil(req: Request, res: Response, permitidos: string[]) {
  const token = (req.headers.authorization ?? '').replace(/^Bearer\s+/i, '')
  const { data: sessao } = await supabaseAdmin.auth.getUser(token)
  if (!sessao.user) { res.status(401).json({ erro: 'Não autenticado.' }); return null }

  const { data } = await supabaseAdmin
    .from('usuarios').select('id, ativo, roles(nome)').eq('auth_user_id', sessao.user.id).single()
  const perfil = (data?.roles as unknown as { nome: string } | null)?.nome

  if (!data || !data.ativo || !perfil || !permitidos.includes(perfil)) {
    res.status(403).json({ erro: 'Sem permissão.' }); return null
  }
  return { id: data.id, perfil }
}