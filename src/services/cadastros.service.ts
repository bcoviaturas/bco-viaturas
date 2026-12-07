import type { PostgrestError } from '@supabase/supabase-js'
import { supabase } from './supabase'
import { chamarApi } from './api'
import type { Linha, Status, Valores } from '../components/Tabela/tipos'
import type { Local, Viatura } from '../types/cadastro.types'
import { NAO_INFORMADO, ehNaoInformado, semAcento } from '../utils/texto'

function traduzir(e: PostgrestError): Error {
  if (e.code === '23505') return new Error('Já existe um registro com estes dados.')
  if (e.code === '23514') return new Error('Valor inválido. Confira o prefixo e as quilometragens.')
  if (e.code === '42501') return new Error('Sem permissão para esta operação.')
  return new Error(e.message)
}

const txt = (v: string | number | null | undefined) => (v === null || v === undefined ? '' : String(v))
const curinga = (t: string) => t.replace(/[\\%_]/g, (m) => `\\${m}`) // protege % e _ digitados
const normalizarNome = (s: string) => s.trim().replace(/\s+/g, ' ')
const ROTULO_PERFIL: Record<string, string> = { ADMINISTRADOR: 'Administrador', SUPERVISOR: 'Supervisor', FISCAL: 'Fiscal' }

// ---------------------------------------------------------------- usuários
interface UsuarioDb { id: string; identificador: string; nome: string; roles: { nome: string } | null }

export async function listarUsuarios(): Promise<Linha[]> {
  const { data, error } = await supabase
    .from('usuarios').select('id, identificador, nome, roles(nome)').eq('ativo', true).order('criado_em')
  if (error) throw traduzir(error)
  return (data as unknown as UsuarioDb[]).map((u) => {
    const perfil = u.roles?.nome ?? ''
    const valores: Valores = { identificador: u.identificador, nome: u.nome, perfil }
    return {
      id: u.id, valores, protegida: u.identificador === 'admin',
      exibir: { ...valores, perfil: ROTULO_PERFIL[perfil] ?? perfil },
    }
  })
}
export const criarUsuario = (d: { identificador: string; nome: string; perfil: string }) =>
  chamarApi('/api/users/create', d).then(() => undefined)
export const atualizarUsuario = (id: string, d: { nome: string; perfil: string }) =>
  chamarApi('/api/users/update', { id, ...d }).then(() => undefined)
export const desativarUsuario = (id: string) =>
  chamarApi('/api/users/deactivate', { id }).then(() => undefined)

// ---------------------------------------------------------------- viaturas
interface ViaturaDb { id: string; prefixo: string; modelo: string; km_proxima_revisao: number | null }
type DadosViatura = { prefixo: string; modelo: string; km_proxima_revisao: number | null }

export async function listarViaturasCadastro(): Promise<Linha[]> {
  const { data, error } = await supabase
    .from('viaturas').select('id, prefixo, modelo, km_proxima_revisao').eq('ativa', true).order('criado_em')
  if (error) throw traduzir(error)
  return (data as unknown as ViaturaDb[]).map((v) => {
    const valores: Valores = { prefixo: v.prefixo, modelo: v.modelo, km: txt(v.km_proxima_revisao) }
    return { id: v.id, valores, exibir: valores }
  })
}
export async function criarViatura(d: DadosViatura) {
  const { error } = await supabase.from('viaturas').insert(d)
  if (error) throw traduzir(error)
}
export async function atualizarViatura(id: string, d: DadosViatura) {
  const { error } = await supabase.from('viaturas').update(d).eq('id', id)
  if (error) throw traduzir(error)
}
export async function desativarViatura(id: string) {
  const { error } = await supabase.from('viaturas').update({ ativa: false }).eq('id', id)
  if (error) throw traduzir(error)
}

// ---------------------------------------------------------------- locais
interface LocalDb { id: string; nome: string }

export async function listarLocaisCadastro(): Promise<Linha[]> {
  const { data, error } = await supabase.from('locais').select('id, nome').eq('ativo', true).order('criado_em')
  if (error) throw traduzir(error)
  return (data as unknown as LocalDb[]).map((l) => {
    const valores: Valores = { nome: l.nome }
    return { id: l.id, valores, exibir: valores }
  })
}
export async function criarLocal(nome: string) {
  const { error } = await supabase.from('locais').insert({ nome })
  if (error) throw traduzir(error)
}
export async function atualizarLocal(id: string, nome: string) {
  const { error } = await supabase.from('locais').update({ nome }).eq('id', id)
  if (error) throw traduzir(error)
}
export async function desativarLocal(id: string) {
  const { error } = await supabase.from('locais').update({ ativo: false }).eq('id', id)
  if (error) throw traduzir(error)
}

// ---------------------------------------------------------------- listas de apoio
export async function listarViaturas(): Promise<Viatura[]> {
  const { data, error } = await supabase.from('viaturas').select('id, prefixo, modelo, ativa').order('prefixo')
  if (error) throw traduzir(error)
  return data as Viatura[]
}
export async function listarLocais(): Promise<Local[]> {
  const { data, error } = await supabase.from('locais').select('id, nome, ativo').order('nome')
  if (error) throw traduzir(error)
  return data as Local[]
}

// ---------------------------------------------------------------- sugestões (autocompletar)
export async function sugerirLocais(termo: string): Promise<string[]> {
  const { data, error } = await supabase
    .from('locais').select('nome').eq('ativo', true).ilike('nome', `%${curinga(termo)}%`).order('nome').limit(20)
  if (error) return []
  return (data as unknown as { nome: string }[]).map((l) => l.nome)
}

// Valores já usados em deslocamentos (sem repetir), os mais recentes primeiro
async function sugerirTexto(coluna: 'condutor' | 'motivo', termo: string): Promise<string[]> {
  const { data, error } = await supabase
    .from('deslocamentos').select(coluna)
    .ilike(coluna, `%${curinga(termo)}%`).not(coluna, 'is', null)
    .order('criado_em', { ascending: false }).limit(200)
  if (error) return []
  const vistos = new Set<string>()
  const lista: string[] = []
  for (const linha of data as unknown as Record<string, string | null>[]) {
    const valor = linha[coluna]
    if (!valor || ehNaoInformado(valor)) continue
    const k = semAcento(valor).toLowerCase()
    if (vistos.has(k)) continue
    vistos.add(k)
    lista.push(valor)
    if (lista.length === 20) break
  }
  return lista
}
export const sugerirCondutores = (termo: string) => sugerirTexto('condutor', termo)
export const sugerirMotivos = (termo: string) => sugerirTexto('motivo', termo)

// Devolve o id do local ativo com este nome (sem diferenciar maiúsculas), ou null
async function localPorNome(nome: string): Promise<string | null> {
  const { data, error } = await supabase
    .from('locais').select('id').eq('ativo', true).ilike('nome', curinga(normalizarNome(nome))).limit(1)
  if (error) throw traduzir(error)
  return (data as unknown as { id: string }[])[0]?.id ?? null
}

// Usa o local se já existe; se não existe, cadastra na hora
export async function obterOuCriarLocal(nomeDigitado: string): Promise<string> {
  const nome = normalizarNome(nomeDigitado)
  const existente = await localPorNome(nome)
  if (existente) return existente

  const { data, error } = await supabase.from('locais').insert({ nome }).select('id').single()
  if (error) {
    if (error.code === '23505') {
      const id = await localPorNome(nome) // outra pessoa pode ter cadastrado ao mesmo tempo
      if (id) return id
      throw new Error(`O local "${nome}" já existe, mas está desativado.`)
    }
    throw traduzir(error)
  }
  return (data as unknown as { id: string }).id
}

// ---------------------------------------------------------------- deslocamentos
type Tipo = 'TRAFEGO' | 'SOCORRO'
const ROTULO_TIPO: Record<string, string> = { TRAFEGO: 'Tráfego', SOCORRO: 'Socorro' }

interface DeslocamentoDb {
  id: string; viatura_id: string; condutor: string | null; tipo: Tipo | null
  horario_saida: string | null; origem_id: string | null; origem_nao_informada: boolean
  km_saida: number | null; km_saida_nao_informado: boolean; motivo: string | null
  destino_id: string | null; destino_nao_informado: boolean
  km_chegada: number | null; km_chegada_nao_informado: boolean
  horario_chegada: string | null; km_flits: number | null; observacao: string | null; status: Status
}
export interface DadosDeslocamento {
  condutor: string | null; tipo: Tipo | null; horario_saida: string | null
  origem_id: string | null; origem_nao_informada: boolean
  km_saida: number | null; km_saida_nao_informado: boolean
  motivo: string | null
  destino_id: string | null; destino_nao_informado: boolean
  km_chegada: number | null; km_chegada_nao_informado: boolean
  horario_chegada: string | null; km_flits: number | null; observacao: string | null
}

// Deslocamentos de um dia, agrupados por viatura e ordenados pelo horário de saída
// (sem horário vai para o fim). A posição na lista é o número mostrado na tabela.
export async function listarDeslocamentos(data: string, locais: Local[]): Promise<Record<string, Linha[]>> {
  const { data: rows, error } = await supabase
    .from('deslocamentos').select('*').eq('ativo', true).eq('data', data)
    .order('horario_saida', { ascending: true, nullsFirst: false })
    .order('criado_em', { ascending: true })
  if (error) throw traduzir(error)

  const nome = new Map(locais.map((l) => [l.id, l.nome]))
  const grupos: Record<string, Linha[]> = {}
  for (const d of rows as unknown as DeslocamentoDb[]) {
    const valores: Valores = {
      condutor: txt(d.condutor),
      tipo: d.tipo ?? '',
      saida: txt(d.horario_saida).slice(0, 5),
      kmSaida: d.km_saida_nao_informado ? NAO_INFORMADO : txt(d.km_saida),
      origem: d.origem_nao_informada ? NAO_INFORMADO : nome.get(d.origem_id ?? '') ?? '',
      motivo: txt(d.motivo),
      destino: d.destino_nao_informado ? NAO_INFORMADO : nome.get(d.destino_id ?? '') ?? '',
      kmChegada: d.km_chegada_nao_informado ? NAO_INFORMADO : txt(d.km_chegada),
      chegada: txt(d.horario_chegada).slice(0, 5),
      kmFlits: txt(d.km_flits),
      observacao: txt(d.observacao),
    }
    const exibir: Valores = { ...valores, tipo: ROTULO_TIPO[d.tipo ?? ''] ?? '' }
    ;(grupos[d.viatura_id] ??= []).push({ id: d.id, valores, exibir, status: d.status })
  }
  return grupos
}
export async function criarDeslocamento(d: DadosDeslocamento & { viatura_id: string; data: string }) {
  const { error } = await supabase.from('deslocamentos').insert(d)
  if (error) throw traduzir(error)
}
// Viatura e data não são enviadas: o banco não permite alterá-las depois de salvo
export async function atualizarDeslocamento(id: string, d: DadosDeslocamento) {
  const { error } = await supabase.from('deslocamentos').update(d).eq('id', id)
  if (error) throw traduzir(error)
}
export async function excluirDeslocamento(id: string, motivo: string) {
  const { error } = await supabase.rpc('excluir_deslocamento', { p_id: id, p_motivo: motivo })
  if (error) throw traduzir(error)
}