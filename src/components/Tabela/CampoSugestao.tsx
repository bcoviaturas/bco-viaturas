import { useCallback, useEffect, useRef, useState, type KeyboardEvent } from 'react'
import { createPortal } from 'react-dom'
import { useDebounce } from '../../hooks/useDebounce'
import { semAcento } from '../../utils/texto'

interface Props {
  rotulo: string
  valor: string
  aoMudar: (valor: string) => void
  sugerir?: (termo: string) => Promise<string[]>
  fixas?: string[]
  decimal?: boolean
  abrirAoFocar?: boolean // true = mostra as opções assim que o campo ganha foco
  classe: string
}

const ATRASO_MS = 350 // tempo parado de digitar até buscar no banco
const ALTURA_MAX = 240
const chave = (s: string) => semAcento(s).trim().toLowerCase()

interface Posicao {
  left: number
  width: number
  top?: number
  bottom?: number
  alturaMax: number
}

export function CampoSugestao({ rotulo, valor, aoMudar, sugerir, fixas = [], decimal, abrirAoFocar = false, classe }: Props) {
  const entrada = useRef<HTMLInputElement>(null)
  const caixa = useRef<HTMLUListElement>(null)
  const sugerirRef = useRef(sugerir)
  const [aberto, setAberto] = useState(false)
  const [filtrando, setFiltrando] = useState(false) // só filtra depois que a pessoa digita
  const [doBanco, setDoBanco] = useState<string[]>([])
  const [destaque, setDestaque] = useState(-1)
  const [pos, setPos] = useState<Posicao | null>(null)
  const termo = useDebounce(valor, ATRASO_MS)
  const termoBusca = filtrando ? termo.trim() : '' // ao focar, busca tudo

  useEffect(() => {
    sugerirRef.current = sugerir
  })

  // Busca no banco: ao focar na hora, ao digitar só depois que a digitação pausa
  useEffect(() => {
    if (!aberto || !sugerirRef.current) return
    let cancelado = false
    sugerirRef.current(termoBusca)
      .then((l) => { if (!cancelado) setDoBanco(l) })
      .catch(() => { if (!cancelado) setDoBanco([]) })
    return () => { cancelado = true }
  }, [termoBusca, aberto])

  // Posiciona a lista junto ao campo: embaixo, ou em cima se faltar espaço
  const posicionar = useCallback(() => {
    const r = entrada.current?.getBoundingClientRect()
    if (!r) return
    if (r.bottom < 0 || r.top > window.innerHeight) {
      setAberto(false) // o campo saiu da tela
      return
    }
    const abaixo = window.innerHeight - r.bottom - 8
    const acima = r.top - 8
    const width = Math.max(r.width, 176)
    const left = Math.max(8, Math.min(r.left, window.innerWidth - width - 8))
    if (abaixo < 140 && acima > abaixo) {
      setPos({ left, width, bottom: window.innerHeight - r.top + 2, alturaMax: Math.min(ALTURA_MAX, acima) })
    } else {
      setPos({ left, width, top: r.bottom + 2, alturaMax: Math.min(ALTURA_MAX, abaixo) })
    }
  }, [])

  // A página rola: a lista acompanha o campo. Rolar a própria lista não faz nada.
  useEffect(() => {
    if (!aberto) return
    const aoRolar = (e: Event) => {
      if (caixa.current?.contains(e.target as Node)) return
      posicionar()
    }
    window.addEventListener('scroll', aoRolar, true)
    window.addEventListener('resize', posicionar)
    return () => {
      window.removeEventListener('scroll', aoRolar, true)
      window.removeEventListener('resize', posicionar)
    }
  }, [aberto, posicionar])

  const digitado = filtrando ? chave(valor) : ''
  const vistos = new Set<string>()
  const lista = [...fixas, ...doBanco].filter((s) => {
    const k = chave(s)
    if (vistos.has(k)) return false
    vistos.add(k)
    return digitado === '' || (k !== digitado && k.includes(digitado))
  })

  // Com as setas, mantém o item destacado visível dentro da lista
  useEffect(() => {
    if (destaque >= 0) (caixa.current?.children[destaque] as HTMLElement | undefined)?.scrollIntoView({ block: 'nearest' })
  }, [destaque])

  function abrir() {
    posicionar()
    setAberto(true)
  }

  function escolher(s: string) {
    aoMudar(s)
    setAberto(false)
    setDestaque(-1)
  }

  function aoTeclar(e: KeyboardEvent<HTMLInputElement>) {
    if (!aberto || lista.length === 0) return
    if (e.key === 'ArrowDown') {
      e.preventDefault()
      setDestaque((d) => (d + 1) % lista.length)
    } else if (e.key === 'ArrowUp') {
      e.preventDefault()
      setDestaque((d) => (d <= 0 ? lista.length - 1 : d - 1))
    } else if (e.key === 'Enter' && destaque >= 0) {
      e.preventDefault()
      e.stopPropagation() // não salva a linha: só escolhe a sugestão
      escolher(lista[destaque])
    } else if (e.key === 'Escape') {
      e.stopPropagation() // fecha a lista sem cancelar a linha
      setAberto(false)
    }
  }

  return (
    <>
      <input
        ref={entrada}
        aria-label={rotulo}
        className={classe}
        autoComplete="off"
        inputMode={decimal ? 'decimal' : undefined}
        value={valor}
        onChange={(e) => {
          aoMudar(e.target.value)
          setFiltrando(true)
          setDestaque(-1)
          abrir()
        }}
        onFocus={() => {
          setFiltrando(false)
          if (abrirAoFocar) abrir()
        }}
        onBlur={() => setAberto(false)}
        onKeyDown={aoTeclar}
      />
      {aberto && pos && lista.length > 0 &&
        createPortal(
          <ul
            ref={caixa}
            role="listbox"
            // Clicar ou arrastar a barra de rolagem não pode tirar o foco do campo (senão a lista fecharia)
            onMouseDown={(e) => e.preventDefault()}
            style={{ left: pos.left, width: pos.width, top: pos.top, bottom: pos.bottom, maxHeight: pos.alturaMax }}
            className="fixed z-50 overflow-y-auto overscroll-contain rounded border border-gray-300 bg-white text-sm text-black shadow-lg"
          >
            {lista.map((s, i) => (
              <li key={s} role="option" aria-selected={i === destaque}>
                <button
                  type="button"
                  tabIndex={-1}
                  onClick={() => escolher(s)}
                  className={`block w-full px-2 py-1.5 text-left hover:bg-gray-100 ${i === destaque ? 'bg-gray-100' : ''}`}
                >
                  {s}
                </button>
              </li>
            ))}
          </ul>,
          document.body,
        )}
    </>
  )
}