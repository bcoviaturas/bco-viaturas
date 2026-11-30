import { useCallback, useRef, useState } from 'react'
import { ChevronDown } from 'lucide-react'
import { TabelaLinhas } from '../../../components/Tabela/TabelaLinhas'
import type { Coluna, Linha, Valores } from '../../../components/Tabela/tipos'
import {
  atualizarDeslocamento, criarDeslocamento, excluirDeslocamento, listarDeslocamentos,
  listarLocais, listarViaturas, obterOuCriarLocal, sugerirCondutores, sugerirLocais, sugerirMotivos,
  type DadosDeslocamento,
} from '../../../services/cadastros.service'
import type { Viatura } from '../../../types/cadastro.types'
import { formatarData, hoje } from '../../../utils/datas'
import { NAO_INFORMADO, ehNaoInformado } from '../../../utils/texto'

const fixas = [NAO_INFORMADO]

// Colunas com largura fixa ("w-[..]") têm tamanho próprio; as demais dividem o espaço que sobra
const colunas: Coluna[] = [
  { chave: 'condutor', rotulo: 'Condutor', sugerir: sugerirCondutores, fixas },
  { chave: 'saida', rotulo: 'Saída', tipo: 'time', largura: 'w-[84px]' },
  { chave: 'kmSaida', rotulo: 'KM saída', decimal: true, fixas, largura: 'w-[100px]' },
  { chave: 'origem', rotulo: 'Origem', sugerir: sugerirLocais, fixas },
  { chave: 'motivo', rotulo: 'Motivo', sugerir: sugerirMotivos, fixas },
  { chave: 'destino', rotulo: 'Destino', sugerir: sugerirLocais, fixas },
  { chave: 'kmChegada', rotulo: 'KM chegada', decimal: true, fixas, largura: 'w-[100px]' },
  { chave: 'chegada', rotulo: 'Chegada', tipo: 'time', largura: 'w-[84px]' },
  { chave: 'kmFlits', rotulo: 'KM Flits', tipo: 'number', largura: 'w-[76px]' },
  { chave: 'observacao', rotulo: 'Observação' },
]

// Vazio vira "faltando" (linha vermelha); "Não informado" conta como preenchido
function textoOuNulo(s: string): string | null {
  const t = s.trim()
  if (t === '') return null
  return ehNaoInformado(t) ? NAO_INFORMADO : t
}

function lerKm(texto: string): { valor: number | null; naoInformado: boolean } {
  const t = texto.trim()
  if (t === '') return { valor: null, naoInformado: false }
  if (ehNaoInformado(t)) return { valor: null, naoInformado: true }
  const n = Number(t.replace(',', '.'))
  if (!Number.isFinite(n) || n < 0) throw new Error('KM inválido. Informe um número ou "Não informado.".')
  return { valor: n, naoInformado: false }
}

// Local digitado que ainda não existe é cadastrado automaticamente
async function lerLocal(texto: string): Promise<{ id: string | null; naoInformado: boolean }> {
  const t = texto.trim()
  if (t === '') return { id: null, naoInformado: false }
  if (ehNaoInformado(t)) return { id: null, naoInformado: true }
  return { id: await obterOuCriarLocal(t), naoInformado: false }
}

async function converter(v: Valores): Promise<DadosDeslocamento> {
  // Valida os KM antes de qualquer cadastro, para não criar locais à toa
  const saida = lerKm(v.kmSaida)
  const chegada = lerKm(v.kmChegada)
  if (saida.valor !== null && chegada.valor !== null && chegada.valor < saida.valor) {
    throw new Error('KM de chegada não pode ser menor que o KM de saída.')
  }
  const kmFlits = v.kmFlits.trim() === '' ? null : Number(v.kmFlits)
  if (kmFlits !== null && (!Number.isFinite(kmFlits) || kmFlits < 0)) throw new Error('KM Flits inválido.')

  const origem = await lerLocal(v.origem)
  const destino = await lerLocal(v.destino)
  return {
    condutor: textoOuNulo(v.condutor),
    horario_saida: v.saida.trim() || null,
    origem_id: origem.id,
    origem_nao_informada: origem.naoInformado,
    km_saida: saida.valor,
    km_saida_nao_informado: saida.naoInformado,
    motivo: textoOuNulo(v.motivo),
    destino_id: destino.id,
    destino_nao_informado: destino.naoInformado,
    km_chegada: chegada.valor,
    km_chegada_nao_informado: chegada.naoInformado,
    horario_chegada: v.chegada.trim() || null,
    km_flits: kmFlits,
    observacao: v.observacao.trim() || null,
  }
}

interface Estado {
  viaturas: Viatura[]
  grupos: Record<string, Linha[]>
}

export function CadastroDeslocamento() {
  const [aberta, setAberta] = useState(false)
  const [data, setData] = useState(hoje()) // travada no dia atual (o calendário virá depois)
  const [estado, setEstado] = useState<Estado | null>(null)
  const [erro, setErro] = useState('')
  const dataRef = useRef(data)

  const buscar = useCallback(async (dia: string) => {
    try {
      const [viaturas, locais] = await Promise.all([listarViaturas(), listarLocais()])
      const grupos = await listarDeslocamentos(dia, locais)
      setEstado({ viaturas: viaturas.filter((v) => v.ativa), grupos })
      setErro('')
    } catch (e) {
      setErro(e instanceof Error ? e.message : 'Erro ao carregar.')
    }
  }, [])

  async function alternar() {
    if (aberta) { setAberta(false); return }
    const dia = hoje() // recalcula ao abrir, caso a página tenha passado da meia-noite
    dataRef.current = dia
    setData(dia)
    setAberta(true)
    setEstado(null)
    await buscar(dia)
  }

  return (
    <section className="overflow-hidden rounded-lg border border-gray-300">
      <button
        type="button"
        onClick={alternar}
        aria-expanded={aberta}
        className="flex w-full items-center justify-between px-4 py-4 text-left text-lg font-medium hover:bg-gray-50"
      >
        Cadastrar deslocamentos
        <ChevronDown className={`transition-transform ${aberta ? 'rotate-180' : ''}`} />
      </button>

      {aberta && (
        <div className="space-y-3 border-t border-gray-300 p-3">
          <p className="text-sm font-medium">Data: {formatarData(data)}</p>

          {erro && <p role="alert" className="text-sm text-red-700">{erro}</p>}
          {!estado && !erro && <p className="text-sm text-gray-600">Carregando…</p>}
          {estado && estado.viaturas.length === 0 && (
            <p className="text-sm text-gray-600">Cadastre uma viatura antes de lançar deslocamentos.</p>
          )}

          {estado?.viaturas.map((v) => {
            const linhas = estado.grupos[v.id] ?? []
            return (
              <section key={v.id} className="overflow-hidden rounded-lg border border-gray-300">
                <h3 className="border-b border-gray-300 bg-gray-100 px-3 py-1.5 text-sm font-semibold text-black">
                  {v.prefixo} · {v.modelo}
                  <span className="ml-2 text-xs font-normal text-gray-600">{linhas.length} deslocamento(s)</span>
                </h3>
                <TabelaLinhas
                  key={`${v.id}-${data}`}
                  entidade="deslocamento"
                  colunas={colunas}
                  linhas={linhas}
                  aoMudar={() => buscar(dataRef.current)}
                  pedirMotivoExclusao
                  criar={async (vals) => {
                    await criarDeslocamento({ viatura_id: v.id, data, ...(await converter(vals)) })
                  }}
                  atualizar={async (id, vals) => atualizarDeslocamento(id, await converter(vals))}
                  excluir={(id, motivo) => excluirDeslocamento(id, motivo)}
                  descreverLinha={(_l, n) => `o deslocamento ${n} da viatura ${v.prefixo} (${formatarData(data)})`}
                />
              </section>
            )
          })}
        </div>
      )}
    </section>
  )
}