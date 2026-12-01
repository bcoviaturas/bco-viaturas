import type { Request, Response } from 'express'
import { exigirPerfil, supabaseAdmin } from '../lib'

const MINIMO = 8

// Troca a senha inicial e encerra o "primeiro acesso". Só aqui o indicador muda.
export async function primeiroAcesso(req: Request, res: Response) {
  const eu = await exigirPerfil(req, res, ['ADMINISTRADOR', 'SUPERVISOR', 'FISCAL'], true)
  if (!eu) return

  if (!eu.primeiroAcesso) return void res.status(400).json({ erro: 'A senha inicial já foi trocada.' })

  const senha = String(req.body?.senha ?? '')
  if (senha.length < MINIMO) {
    return void res.status(400).json({ erro: `A senha deve ter pelo menos ${MINIMO} caracteres.` })
  }
  if (senha === eu.identificador.repeat(2)) {
    return void res.status(400).json({ erro: 'A nova senha não pode ser igual à atual.' })
  }

  const { error } = await supabaseAdmin.auth.admin.updateUserById(eu.authUserId, { password: senha })
  if (error) {
    const igual = /different|same/i.test(error.message)
    return void res.status(400).json({ erro: igual ? 'A nova senha não pode ser igual à atual.' : error.message })
  }

  const { error: erroFlag } = await supabaseAdmin.from('usuarios').update({ primeiro_acesso: false }).eq('id', eu.id)
  if (erroFlag) return void res.status(500).json({ erro: 'Não foi possível concluir. Tente novamente.' })

  res.json({ ok: true })
}