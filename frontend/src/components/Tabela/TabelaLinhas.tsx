import { useState } from 'react'
import { Pencil, Plus, X } from 'lucide-react'
import type { Coluna, Entidade, Linha, Status, Valores } from './tipos'
import { LinhaFormulario } from './LinhaFormulario'
import { ConfirmDialog } from './ConfirmDialog'
import { InfoHistorico } from './InfoHistorico'
import { TextoTruncado } from './TextoTruncado'

interface Props {
  colunas: Coluna[]
  linhas: Linha[]
  entidade: Entidade
  criar: (valores: Valores) => Promise<void>
  atualizar: (id: string, valores: Valores) => Promise<void>
  excluir: (id: string, motivo: string) => Promise<void>
  descreverLinha: (linha: Linha, numero: number) => string
  aoMudar: () => Promise<unknown> // recarrega os dados depois de criar, editar ou excluir
  pedirMotivoExclusao?: boolean
  abrirSeVazia?: boolean          // se não há registros, já abre a linha de preenchimento
}

// Verde = completo, vermelho = pendente
const corDaLinha = (s?: Status) =>
  s === 'COMPLETO' ? 'bg-green-500' : s === 'PENDENTE' ? 'bg-red-500' : 'hover:bg-gray-50'

const celula = 'border-r border-gray-300 px-1.5 py-0.5'

export function TabelaLinhas({
  colunas, linhas, entidade, criar, atualizar, excluir, descreverLinha, aoMudar, pedirMotivoExclusao, abrirSeVazia,
}: Props) {
  const [adicionando, setAdicionando] = useState(!!abrirSeVazia && linhas.length === 0)
  const [editandoId, setEditandoId] = useState<string | null>(null)
  const [excluindo, setExcluindo] = useState<{ linha: Linha; numero: number } | null>(null)

  const inicialNova = Object.fromEntries(colunas.map((c) => [c.chave, c.inicial ?? '']))
  // Tabelas largas (deslocamentos) rolam na horizontal só em telas pequenas
  const larga = colunas.length > 5

  return (
    <>
      <div className="overflow-x-auto">
        <table className={`w-full table-fixed border-collapse text-xs ${larga ? 'min-w-[1100px]' : ''}`}>
          <thead>
            <tr className="bg-gray-100 text-black">
              <th className="w-10 border-b border-r border-gray-300 px-1 py-1.5 text-center font-medium">ID</th>
              {colunas.map((c) => (
                <th key={c.chave} className={`overflow-hidden whitespace-nowrap border-b border-r border-gray-300 px-1.5 py-1.5 text-left font-medium ${c.largura ?? ''}`}>
                  {c.rotulo}
                </th>
              ))}
              <th className="w-28 border-b border-gray-300 px-1 py-1.5 text-center font-medium">Ações</th>
            </tr>
          </thead>
          <tbody>
            {linhas.map((l, i) =>
              editandoId === l.id ? (
                <LinhaFormulario
                  key={l.id}
                  colunas={colunas}
                  numero={i + 1}
                  inicial={l.valores}
                  exibir={l.exibir}
                  edicao
                  aoCancelar={() => setEditandoId(null)}
                  aoSalvar={async (v) => {
                    await atualizar(l.id, v)
                    setEditandoId(null)
                    await aoMudar()
                  }}
                />
              ) : (
                <tr key={l.id} className={`border-b border-gray-300 text-black ${corDaLinha(l.status)}`}>
                  <td className={`${celula} text-center font-medium text-black`}>{i + 1}</td>
                  {colunas.map((c) => (
                    <td key={c.chave} className={celula}>
                      <TextoTruncado texto={l.exibir[c.chave] || '—'} />
                    </td>
                  ))}
                  <td className="bg-white px-1 py-0.5">
                    <div className="flex items-center justify-center gap-1">
                      {l.protegida ? (
                        <span className="px-1 text-[11px] text-gray-500">Protegido</span>
                      ) : (
                        <>
                          <button type="button" aria-label="Editar" title="Editar" onClick={() => setEditandoId(l.id)}
                            className="grid h-6 w-6 place-items-center rounded-sm border border-gray-300 bg-white text-black hover:bg-gray-100">
                            <Pencil size={14} />
                          </button>
                          <button type="button" aria-label="Excluir" title="Excluir" onClick={() => setExcluindo({ linha: l, numero: i + 1 })}
                            className="grid h-6 w-6 place-items-center rounded-sm bg-red-600 text-white hover:bg-red-700">
                            <X size={16} />
                          </button>
                        </>
                      )}
                      <InfoHistorico entidade={entidade} entidadeId={l.id} />
                    </div>
                  </td>
                </tr>
              ),
            )}

            {adicionando && (
              <LinhaFormulario
                colunas={colunas}
                numero={linhas.length + 1}
                inicial={inicialNova}
                aoCancelar={() => setAdicionando(false)}
                aoSalvar={async (v) => {
                  await criar(v)
                  setAdicionando(false)
                  await aoMudar()
                }}
              />
            )}

            {!adicionando && (
              <tr>
                <td colSpan={colunas.length + 2} className="px-1.5 py-1">
                  <div className="flex items-center gap-3">
                    <button type="button" aria-label="Adicionar linha" title="Adicionar linha"
                      onClick={() => { setEditandoId(null); setAdicionando(true) }}
                      className="grid h-6 w-6 place-items-center rounded-sm border border-gray-300 bg-white hover:bg-gray-100">
                      <Plus size={16} />
                    </button>
                    {linhas.length === 0 && <span className="text-xs text-gray-600">Nenhum registro.</span>}
                  </div>
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>

      {excluindo && (
        <ConfirmDialog
          titulo="Excluir registro"
          mensagem={`Tem certeza que deseja excluir ${descreverLinha(excluindo.linha, excluindo.numero)}? O histórico é preservado.`}
          pedirMotivo={pedirMotivoExclusao}
          textoConfirmar="Excluir"
          aoCancelar={() => setExcluindo(null)}
          aoConfirmar={async (motivo) => {
            await excluir(excluindo.linha.id, motivo)
            setExcluindo(null)
            await aoMudar()
          }}
        />
      )}
    </>
  )
}