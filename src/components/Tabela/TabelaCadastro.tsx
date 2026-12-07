import { useState } from 'react'
import { ChevronDown } from 'lucide-react'
import type { Coluna, Dados, Entidade, Linha, Valores } from './tipos'
import { TabelaLinhas } from './TabelaLinhas'
import { useAoMudar } from '../../hooks/useAoMudar'

interface Props {
  titulo: string
  entidade: Entidade
  colunas: Coluna[]
  carregar: () => Promise<Dados>
  criar: (valores: Valores) => Promise<void>
  atualizar: (id: string, valores: Valores) => Promise<void>
  excluir: (id: string, motivo: string) => Promise<void>
  descreverLinha: (linha: Linha, numero: number) => string
  pedirMotivoExclusao?: boolean
}

export function TabelaCadastro({ titulo, carregar, ...resto }: Props) {
  const [aberta, setAberta] = useState(false)
  const [dados, setDados] = useState<Dados | null>(null)
  const [erro, setErro] = useState('')

  async function buscar() {
    try {
      setDados(await carregar())
      setErro('')
    } catch (e) {
      setErro(e instanceof Error ? e.message : 'Erro ao carregar.')
    }
  }

  // Quando alguém mudar algo, recarrega sozinho enquanto a tabela estiver aberta
  useAoMudar(aberta, () => void buscar())

  // Clicar no botão recolhe ou abre a tabela
  async function alternar() {
    if (aberta) { setAberta(false); return }
    setAberta(true)
    setDados(null)
    await buscar()
  }

  return (
    <section className="overflow-hidden rounded-lg border border-gray-300">
      <button
        type="button"
        onClick={alternar}
        aria-expanded={aberta}
        className="flex w-full items-center justify-between px-4 py-4 text-left text-lg font-medium hover:bg-gray-50"
      >
        {titulo}
        <span className="flex items-center gap-2 text-sm font-normal text-gray-500">
          {aberta && dados ? `${dados.linhas.length} registro(s)` : ''}
          <ChevronDown className={`transition-transform ${aberta ? 'rotate-180' : ''}`} />
        </span>
      </button>

      {aberta && (
        <div className="border-t border-gray-300">
          {erro && <p role="alert" className="p-3 text-sm text-red-700">{erro}</p>}
          {!dados && !erro && <p className="p-3 text-sm text-gray-600">Carregando…</p>}
          {dados && <TabelaLinhas {...resto} colunas={resto.colunas} linhas={dados.linhas} aoMudar={buscar} abrirSeVazia />}
        </div>
      )}
    </section>
  )
}