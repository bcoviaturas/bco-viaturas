import { useCallback, useEffect, useState } from 'react'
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
import { useAoMudar } from '../../../hooks/useAoMudar'

const fixas = [NAO_INFORMADO]

// Colunas com largura fixa ("w-[..]") têm tamanho próprio; as demais dividem o espaço que sobra
const colunas: Coluna[] = [
  { chave: 'condutor', rotulo: 'Condutor', sugerir: sugerirCondutores, fixas },
  {
    chave: 'tipo', rotulo: 'Tipo', tipo: 'select', largura: 'w-[88px]',
    opcoes: [{ valor: 'TRAFEGO', rotulo: 'Tráfego' }, { valor: 'SOCORRO', rotulo: 'Socorro' }],
  },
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
  // Não salva deslocamento vazio (campos em branco ou só com espaços)
  if (colunas.every((c) => (v[c.chave] ?? '').trim() === '')) {
    throw new Error('Preencha ao menos um campo do deslocamento.')
  }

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
    tipo: v.tipo === 'TRAFEGO' || v.tipo === 'SOCORRO' ? v.tipo : null,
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

interface Props {
  data?: string          // dia dos deslocamentos. Sem valor, usa o dia de hoje
  aberta?: boolean       // true = sempre aberta, sem botão de recolher (tela de um dia específico)
  abertaInicial?: boolean // true = começa aberta, mas pode ser recolhida (painel do fiscal)
}

export function CadastroDeslocamento({ data: dataProp, aberta: semRecolher = false, abertaInicial = false }: Props) {
  const [aberta, setAberta] = useState(semRecolher || abertaInicial)
  const [data, setData] = useState(dataProp ?? hoje())
  const [estado, setEstado] = useState<Estado | null>(null)
  const [erro, setErro] = useState('')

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

  // Sempre que estiver aberta (ou o dia mudar), carrega os dados
  useEffect(() => {
    if (aberta) void buscar(data)
  }, [aberta, data, buscar])

  // Quando alguém mudar algo, recarrega sozinho enquanto a seção estiver aberta
  useAoMudar(aberta, () => void buscar(data))

  function alternar() {
    if (aberta) {
      setAberta(false)
      return
    }
    setData(dataProp ?? hoje()) // recalcula ao abrir, caso a página tenha passado da meia-noite
    setEstado(null)
    setAberta(true)
  }

  const titulo = semRecolher ? `Deslocamentos do dia ${formatarData(data)}` : 'Cadastrar deslocamentos'

  return (
    <section className="overflow-hidden rounded-lg border border-gray-300">
      {semRecolher ? (
        <h2 className="px-4 py-4 text-lg font-medium">{titulo}</h2>
      ) : (
        <button
          type="button"
          onClick={alternar}
          aria-expanded={aberta}
          className="flex w-full items-center justify-between px-4 py-4 text-left text-lg font-medium hover:bg-gray-50"
        >
          {titulo}
          <ChevronDown className={`transition-transform ${aberta ? 'rotate-180' : ''}`} />
        </button>
      )}

      {aberta && (
        <div className="space-y-3 border-t border-gray-300 p-3">
          {!semRecolher && <p className="text-sm font-medium">Data: {formatarData(data)}</p>}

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
                  aoMudar={() => buscar(data)}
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