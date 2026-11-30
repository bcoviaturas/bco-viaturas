import { useEffect, useRef, useState, type KeyboardEvent } from 'react'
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
  classe: string
}

const ATRASO_MS = 350 // tempo parado de digitar até buscar no banco
const chave = (s: string) => semAcento(s).trim().toLowerCase()

export function CampoSugestao({ rotulo, valor, aoMudar, sugerir, fixas = [], decimal, classe }: Props) {
  const entrada = useRef<HTMLInputElement>(null)
  const sugerirRef = useRef(sugerir)
  const [aberto, setAberto] = useState(false)
  const [doBanco, setDoBanco] = useState<string[]>([])
  const [destaque, setDestaque] = useState(-1)
  const [pos, setPos] = useState<{ left: number; top: number; width: number } | null>(null)
  const termo = useDebounce(valor, ATRASO_MS)

  useEffect(() => {
    sugerirRef.current = sugerir
  })

  // Busca no banco só depois que a digitação pausa
  useEffect(() => {
    if (!aberto || !sugerirRef.current) return
    let cancelado = false
    sugerirRef.current(termo.trim())
      .then((l) => { if (!cancelado) setDoBanco(l) })
      .catch(() => { if (!cancelado) setDoBanco([]) })
    return () => { cancelado = true }
  }, [termo, aberto])

  // Fecha a lista se a página rolar ou mudar de tamanho (ela é posicionada na tela)
  useEffect(() => {
    if (!aberto) return
    const fechar = () => setAberto(false)
    window.addEventListener('scroll', fechar, true)
    window.addEventListener('resize', fechar)
    return () => {
      window.removeEventListener('scroll', fechar, true)
      window.removeEventListener('resize', fechar)
    }
  }, [aberto])

  const digitado = chave(valor)
  const vistos = new Set<string>()
  const lista = [...fixas, ...doBanco].filter((s) => {
    const k = chave(s)
    if (vistos.has(k) || k === digitado) return false
    vistos.add(k)
    return k.includes(digitado)
  })

  function abrir() {
    const r = entrada.current?.getBoundingClientRect()
    if (r) setPos({ left: r.left, top: r.bottom + 2, width: Math.max(r.width, 176) })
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
          setDestaque(-1)
          abrir()
        }}
        onFocus={abrir}
        onBlur={() => setAberto(false)}
        onKeyDown={aoTeclar}
      />
      {aberto && pos && lista.length > 0 &&
        createPortal(
          <ul
            role="listbox"
            style={{ left: pos.left, top: pos.top, width: pos.width }}
            className="fixed z-50 max-h-60 overflow-auto rounded border border-gray-300 bg-white text-sm text-black shadow-lg"
          >
            {lista.map((s, i) => (
              <li key={s}>
                <button
                  type="button"
                  tabIndex={-1}
                  onMouseDown={(e) => {
                    e.preventDefault() // mantém o foco no campo
                    escolher(s)
                  }}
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