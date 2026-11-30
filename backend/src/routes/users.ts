import type { Request, Response } from 'express'
import { emailDe, exigirPerfil, supabaseAdmin } from '../lib'

const PERFIS_EDITAVEIS = ['SUPERVISOR', 'FISCAL']

async function idDoPerfil(nome: string): Promise<string | null> {
  const { data } = await supabaseAdmin.from('roles').select('id').eq('nome', nome).single()
  return data?.id ?? null
}

async function registrar(entidadeId: string, usuarioId: string, acao: 'CRIACAO' | 'EDICAO' | 'EXCLUSAO', dados: object) {
  await supabaseAdmin.from('historico_alteracoes').insert({
    entidade: 'usuario', entidade_id: entidadeId, usuario_id: usuarioId, acao, dados_novos: dados,
  })
}

export async function criarUsuario(req: Request, res: Response) {
  const chamador = await exigirPerfil(req, res, ['ADMINISTRADOR'])
  if (!chamador) return

  const { identificador, nome, perfil } = req.body ?? {}
  const cracha = String(identificador ?? '').trim()
  const nomeLimpo = String(nome ?? '').trim()

  if (!/^\d{4}$/.test(cracha)) return void res.status(400).json({ erro: 'O crachá deve ter 4 dígitos.' })
  if (!nomeLimpo) return void res.status(400).json({ erro: 'Informe o nome.' })
  if (!PERFIS_EDITAVEIS.includes(perfil)) return void res.status(400).json({ erro: 'Perfil inválido.' })

  const roleId = await idDoPerfil(perfil)
  if (!roleId) return void res.status(400).json({ erro: 'Perfil não encontrado.' })

  // Senha inicial: crachá repetido (0123 vira 01230123)
  const { data: conta, error } = await supabaseAdmin.auth.admin.createUser({
    email: emailDe(cracha),
    password: cracha.repeat(2),
    email_confirm: true,
  })
  if (error || !conta.user) {
    return void res.status(400).json({ erro: error?.message ?? 'Falha ao criar a conta.' })
  }

  const { data: novo, error: erroUsuario } = await supabaseAdmin
    .from('usuarios')
    .insert({ auth_user_id: conta.user.id, identificador: cracha, nome: nomeLimpo, role_id: roleId })
    .select('id')
    .single()
  if (erroUsuario || !novo) {
    await supabaseAdmin.auth.admin.deleteUser(conta.user.id)
    return void res.status(400).json({ erro: erroUsuario?.message ?? 'Falha ao salvar o usuário.' })
  }
  await registrar(novo.id, chamador.id, 'CRIACAO', { identificador: cracha, nome: nomeLimpo, perfil })
  res.json({ ok: true })
}

export async function atualizarUsuario(req: Request, res: Response) {
  const chamador = await exigirPerfil(req, res, ['ADMINISTRADOR'])
  if (!chamador) return

  const { id, nome, perfil } = req.body ?? {}
  const nomeLimpo = String(nome ?? '').trim()
  if (!nomeLimpo) return void res.status(400).json({ erro: 'Informe o nome.' })
  if (!PERFIS_EDITAVEIS.includes(perfil)) return void res.status(400).json({ erro: 'Perfil inválido.' })

  const { data: alvo } = await supabaseAdmin.from('usuarios').select('id, identificador').eq('id', id).single()
  if (!alvo) return void res.status(404).json({ erro: 'Usuário não encontrado.' })
  if (alvo.identificador === 'admin') return void res.status(400).json({ erro: 'O administrador não pode ser alterado aqui.' })

  const roleId = await idDoPerfil(perfil)
  if (!roleId) return void res.status(400).json({ erro: 'Perfil não encontrado.' })

  const { error } = await supabaseAdmin.from('usuarios').update({ nome: nomeLimpo, role_id: roleId }).eq('id', id)
  if (error) return void res.status(400).json({ erro: error.message })
  await registrar(alvo.id, chamador.id, 'EDICAO', { nome: nomeLimpo, perfil })
  res.json({ ok: true })
}

// Exclusão lógica: marca como inativo e bloqueia o login. Nada é apagado.
export async function desativarUsuario(req: Request, res: Response) {
  const chamador = await exigirPerfil(req, res, ['ADMINISTRADOR'])
  if (!chamador) return

  const { id } = req.body ?? {}
  const { data: alvo } = await supabaseAdmin
    .from('usuarios').select('id, auth_user_id, identificador').eq('id', id).single()
  if (!alvo) return void res.status(404).json({ erro: 'Usuário não encontrado.' })
  if (alvo.identificador === 'admin') return void res.status(400).json({ erro: 'O administrador não pode ser excluído.' })
  if (alvo.id === chamador.id) return void res.status(400).json({ erro: 'Você não pode excluir a própria conta.' })

  const { error: erroBan } = await supabaseAdmin.auth.admin.updateUserById(alvo.auth_user_id, { ban_duration: '876000h' })
  if (erroBan) return void res.status(400).json({ erro: erroBan.message })

  const { error } = await supabaseAdmin.from('usuarios').update({ ativo: false }).eq('id', id)
  if (error) return void res.status(400).json({ erro: error.message })

  await registrar(alvo.id, chamador.id, 'EXCLUSAO', { ativo: false })
  res.json({ ok: true })
}