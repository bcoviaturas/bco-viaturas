import { useEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { Info } from 'lucide-react'
import { buscarHistorico, type Registro } from '../../services/historico.service'
import { formatarDataHora } from '../../utils/datas'
import type { Entidade } from './tipos'

const VERBO: Record<string, string> = { CRIACAO: 'Criado', EDICAO: 'Editado', EXCLUSAO: 'Excluído' }

const descrever = (r: Registro) =>
  `${VERBO[r.acao] ?? r.acao}${r.nome ? ` por ${r.nome}` : ''} em ${formatarDataHora(r.criado_em)}`

export function InfoHistorico({ entidade, entidadeId }: { entidade: Entidade; entidadeId: string }) {
  const botao = useRef<HTMLButtonElement>(null)
  const painel = useRef<HTMLDivElement>(null)
  const [hover, setHover] = useState(false)
  const [fixo, setFixo] = useState(false)
  const [pos, setPos] = useState<{ top: number; right: number } | null>(null)
  const [itens, setItens] = useState<Registro[] | null>(null)
  const [erro, setErro] = useState('')
  const aberto = hover || fixo

  function abrir() {
    const r = botao.current?.getBoundingClientRect()
    if (r) setPos({ top: r.bottom, right: Math.max(8, window.innerWidth - r.right) })
    setItens(null)
    setErro('')
    buscarHistorico(entidade, entidadeId).then(setItens).catch((e: Error) => setErro(e.message))
  }

  function fechar() {
    setHover(false)
    setFixo(false)
  }

  // Fecha ao clicar fora, apertar Esc, rolar ou redimensionar
  useEffect(() => {
    if (!aberto) return
    const aoClicarFora = (e: PointerEvent) => {
      const alvo = e.target as Node
      if (botao.current?.contains(alvo) || painel.current?.contains(alvo)) return
      fechar()
    }
    const aoTeclar = (e: KeyboardEvent) => { if (e.key === 'Escape') fechar() }
    document.addEventListener('pointerdown', aoClicarFora)
    document.addEventListener('keydown', aoTeclar)
    window.addEventListener('scroll', fechar, true)
    window.addEventListener('resize', fechar)
    return () => {
      document.removeEventListener('pointerdown', aoClicarFora)
      document.removeEventListener('keydown', aoTeclar)
      window.removeEventListener('scroll', fechar, true)
      window.removeEventListener('resize', fechar)
    }
  }, [aberto])

  return (
    <>
      <button
        ref={botao}
        type="button"
        aria-label="Histórico do registro"
        title="Histórico"
        onMouseEnter={() => { if (!aberto) abrir(); setHover(true) }}
        onMouseLeave={() => setHover(false)}
        onClick={() => { if (!aberto) abrir(); setFixo((f) => !f) }}
        className="grid h-6 w-6 place-items-center rounded-full text-gray-700 hover:bg-gray-200"
      >
        <Info size={18} />
      </button>

      {aberto && pos &&
        createPortal(
          <div
            ref={painel}
            style={{ top: pos.top, right: pos.right }}
            className="fixed z-50 pt-1.5"
            onMouseEnter={() => setHover(true)}
            onMouseLeave={() => setHover(false)}
          >
            <div role="dialog" aria-label="Histórico do registro"
              className="w-80 max-w-[calc(100vw-1rem)] rounded-lg border border-gray-300 bg-white p-3 text-sm text-black shadow-xl">
              {erro && <p className="text-red-700">{erro}</p>}
              {!itens && !erro && <p className="text-gray-600">Carregando…</p>}
              {itens && itens.length === 0 && <p className="text-gray-600">Sem histórico registrado.</p>}
              {itens && itens.length > 0 && (
                <ul className="space-y-1.5">
                  {itens.map((r) => <li key={r.id}>{descrever(r)}</li>)}
                </ul>
              )}
            </div>
          </div>,
          document.body,
        )}
    </>
  )
}