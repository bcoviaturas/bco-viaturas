
import { useEffect, useRef, useState } from 'react'
import { Lock, Pencil, Plus, X } from 'lucide-react'
import type { Coluna, Entidade, Linha, Status, Valores } from './tipos'
import { LinhaFormulario } from './LinhaFormulario'
import { ConfirmDialog } from './ConfirmDialog'
import { InfoHistorico } from './InfoHistorico'
import { TextoTruncado } from './TextoTruncado'
import { useTempoReal } from '../../hooks/useTempoReal'
import '../../index.css'

interface Props {
  colunas: Coluna[]
  linhas: Linha[]
  entidade: Entidade
  criar: (valores: Valores) => Promise<void>
  atualizar: (id: string, valores: Valores) => Promise<void>
  excluir: (id: string, motivo: string) => Promise<void>
  descreverLinha: (linha: Linha, numero: number) => string
  aoMudar: () => Promise<unknown>
  pedirMotivoExclusao?: boolean
  abrirSeVazia?: boolean
}

const corDaLinha = (s?: Status) =>
  s === 'COMPLETO' ? 'bg-green-500' : s === 'PENDENTE' ? 'bg-red-500' : 'hover:bg-gray-50'

const celula = 'border-r border-gray-300 px-1.5 py-0.5 text-center align-middle font-semibold'

export function TabelaLinhas({
  colunas, linhas, entidade, criar, atualizar, excluir, descreverLinha, aoMudar, pedirMotivoExclusao, abrirSeVazia,
}: Props) {
  const { donoDe, reservar, liberar, avisarMudanca } = useTempoReal()
  const [adicionando, setAdicionando] = useState(!!abrirSeVazia && linhas.length === 0)
  const [editandoId, setEditandoId] = useState<string | null>(null)
  const [excluindo, setExcluindo] = useState<{ linha: Linha; numero: number } | null>(null)
  const [aviso, setAviso] = useState('')
  const editandoRef = useRef<string | null>(null)

  useEffect(() => {
    editandoRef.current = editandoId
  })

  useEffect(() => () => {
    if (editandoRef.current) liberar(editandoRef.current)
  }, [liberar])

  useEffect(() => {
    if (!editandoId) return
    const dono = donoDe(editandoId)
    if (dono && !dono.meu) {
      liberar(editandoId)
      setEditandoId(null)
      setAviso(`${dono.nome} começou a editar este registro antes de você.`)
    }
  }, [donoDe, editandoId, liberar])

  function iniciarEdicao(id: string) {
    setAviso('')
    if (editandoId) liberar(editandoId)
    reservar(id)
    setEditandoId(id)
  }

  function encerrarEdicao() {
    if (editandoId) liberar(editandoId)
    setEditandoId(null)
  }

  const inicialNova = Object.fromEntries(colunas.map((c) => [c.chave, c.inicial ?? '']))
  const larga = colunas.length > 5

  return (
    <>
      {aviso && (
        <p role="alert" className="border-b border-gray-300 bg-amber-100 px-2 py-1 text-xs font-medium text-black">
          {aviso}
        </p>
      )}

      <div className="overflow-x-auto">
        <table className={`w-max min-w-full table-fixed border-collapse text-xs`}>
          <thead>
            <tr className="bg-gray-100 text-black">
              <th className="col-id w-10 border-b border-r border-gray-300 px-1 py-1.5 text-center align-middle font-bold">
                ID
              </th>

              {colunas.map((c) => (
                <th
                  key={c.chave}
                  className={`col-${c.chave} overflow-hidden whitespace-nowrap border-b border-r border-gray-300 px-1.5 py-1.5 text-center align-middle font-bold ${c.largura ?? ''}`}
                >
                  {c.rotulo}
                </th>
              ))}

              <th className="col-acoes w-28 border-b border-gray-300 px-1 py-1.5 text-center align-middle font-bold">
                Ações
              </th>
            </tr>
          </thead>

          <tbody>
            {linhas.map((l, i) => {
              const dono = donoDe(l.id)
              const outro = dono && !dono.meu ? dono : null

              return editandoId === l.id ? (
                <LinhaFormulario
                  key={l.id}
                  colunas={colunas}
                  numero={i + 1}
                  inicial={l.valores}
                  exibir={l.exibir}
                  edicao
                  aoCancelar={encerrarEdicao}
                  aoSalvar={async (v) => {
                    await atualizar(l.id, v)
                    encerrarEdicao()
                    await aoMudar()
                    avisarMudanca()
                  }}
                />
              ) : (
                <tr key={l.id} className={`border-b border-gray-300 text-black ${corDaLinha(l.status)}`}>
                  <td className={`${celula} text-black`}>{i + 1}</td>

                  {colunas.map((c) => (
                    <td key={c.chave} className={`col-${c.chave} ${celula}`}>
                      <TextoTruncado texto={l.exibir[c.chave] || '—'} />
                    </td>
                  ))}

                  <td className="col-acoes bg-white px-1 py-0.5 align-middle">
                    <div className="flex items-center justify-center gap-1">
                      {l.protegida ? (
                        <span className="px-1 text-[11px] text-gray-500">Protegido</span>
                      ) : outro ? (
                        <div className="flex min-w-0 flex-1 items-center gap-1 text-left text-[11px] font-semibold text-black">
                          <Lock size={12} className="shrink-0" />
                          <div className="min-w-0 flex-1">
                            <TextoTruncado texto={`${outro.nome} está editando`} />
                          </div>
                        </div>
                      ) : (
                        <>
                          <button
                            type="button"
                            aria-label="Editar"
                            title="Editar"
                            onClick={() => iniciarEdicao(l.id)}
                            className="grid h-6 w-6 place-items-center rounded-sm border border-gray-300 bg-white text-black hover:bg-gray-100"
                          >
                            <Pencil size={14} />
                          </button>

                          <button
                            type="button"
                            aria-label="Excluir"
                            title="Excluir"
                            onClick={() => setExcluindo({ linha: l, numero: i + 1 })}
                            className="grid h-6 w-6 place-items-center rounded-sm bg-red-600 text-white hover:bg-red-700"
                          >
                            <X size={16} />
                          </button>
                        </>
                      )}

                      <InfoHistorico entidade={entidade} entidadeId={l.id} />
                    </div>
                  </td>
                </tr>
              )
            })}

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
                  avisarMudanca()
                }}
              />
            )}

            {!adicionando && (
              <tr>
                <td colSpan={colunas.length + 2} className="px-1.5 py-1">
                  <div className="flex items-center gap-3">
                    <button
                      type="button"
                      aria-label="Adicionar linha"
                      title="Adicionar linha"
                      onClick={() => {
                        setAviso('')
                        setAdicionando(true)
                      }}
                      className="grid h-6 w-6 place-items-center rounded-sm border border-gray-300 bg-white hover:bg-gray-100"
                    >
                      <Plus size={16} />
                    </button>

                    {linhas.length === 0 && (
                      <span className="text-xs text-gray-600">Nenhum registro.</span>
                    )}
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
            avisarMudanca()
          }}
        />
      )}
    </>
  )
}
