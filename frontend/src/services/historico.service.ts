import { supabase } from './supabase'

export interface Registro {
  id: string
  acao: string
  criado_em: string
  nome: string | null
}

interface RegistroDb {
  id: string
  acao: string
  criado_em: string
  usuarios: { nome: string } | null
}

export async function buscarHistorico(entidade: string, entidadeId: string): Promise<Registro[]> {
  const { data, error } = await supabase
    .from('historico_alteracoes')
    .select('id, acao, criado_em, usuarios(nome)')
    .eq('entidade', entidade)
    .eq('entidade_id', entidadeId)
    .in('acao', ['CRIACAO', 'EDICAO', 'EXCLUSAO'])
    .order('criado_em')
  if (error) throw new Error(error.message)
  return (data as unknown as RegistroDb[]).map((r) => ({
    id: r.id, acao: r.acao, criado_em: r.criado_em, nome: r.usuarios?.nome ?? null,
  }))
}