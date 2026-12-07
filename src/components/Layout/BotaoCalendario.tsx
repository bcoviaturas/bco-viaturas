import { useEffect, useRef, useState } from 'react'
import { CalendarDays, ChevronLeft, ChevronRight } from 'lucide-react'
import { useHoje } from '../../hooks/useHoje'

const MESES = ['Janeiro', 'Fevereiro', 'Março', 'Abril', 'Maio', 'Junho', 'Julho', 'Agosto', 'Setembro', 'Outubro', 'Novembro', 'Dezembro']
const SEMANA = ['D', 'S', 'T', 'Q', 'Q', 'S', 'S']

const pad = (n: number) => String(n).padStart(2, '0')
const montar = (ano: number, mes: number, dia: number) => `${ano}-${pad(mes + 1)}-${pad(dia)}`

// Células do mês: espaços vazios até o primeiro dia da semana, depois os dias 1..N
function celulasDoMes(ano: number, mes: number): (number | null)[] {
  const primeiro = new Date(Date.UTC(ano, mes, 1)).getUTCDay()
  const total = new Date(Date.UTC(ano, mes + 1, 0)).getUTCDate()
  return [...Array<null>(primeiro).fill(null), ...Array.from({ length: total }, (_, i) => i + 1)]
}

interface Props {
  inicial: string // dia que já aparece selecionado (AAAA-MM-DD)
  aoEscolher: (data: string) => void
}

export function BotaoCalendario({ inicial, aoEscolher }: Props) {
  const raiz = useRef<HTMLDivElement>(null)
  const [aberto, setAberto] = useState(false)
  const [selecionada, setSelecionada] = useState(inicial)
  const [ano, setAno] = useState(Number(inicial.slice(0, 4)))
  const [mes, setMes] = useState(Number(inicial.slice(5, 7)) - 1)

  function alternar() {
    if (!aberto) {
      setSelecionada(inicial)
      setAno(Number(inicial.slice(0, 4)))
      setMes(Number(inicial.slice(5, 7)) - 1)
    }
    setAberto((a) => !a)
  }

  function mover(delta: number) {
    const d = new Date(Date.UTC(ano, mes + delta, 1))
    setAno(d.getUTCFullYear())
    setMes(d.getUTCMonth())
  }

  // Fecha ao clicar fora ou apertar Esc
  useEffect(() => {
    if (!aberto) return
    const aoClicar = (e: PointerEvent) => {
      if (!raiz.current?.contains(e.target as Node)) setAberto(false)
    }
    const aoTeclar = (e: KeyboardEvent) => { if (e.key === 'Escape') setAberto(false) }
    document.addEventListener('pointerdown', aoClicar)
    document.addEventListener('keydown', aoTeclar)
    return () => {
      document.removeEventListener('pointerdown', aoClicar)
      document.removeEventListener('keydown', aoTeclar)
    }
  }, [aberto])

  const hojeIso = useHoje()
  // AAAA-MM-DD compara certo como texto. O mês seguinte só vale se já começou.
  const primeiroDoProximoMes = new Date(Date.UTC(ano, mes + 1, 1)).toISOString().slice(0, 10)
  const semProximoMes = primeiroDoProximoMes > hojeIso
  const selecionadaFutura = selecionada > hojeIso

  return (
    <div ref={raiz} className="relative">
      <button
        type="button"
        aria-label="Calendário"
        title="Escolher data"
        aria-expanded={aberto}
        onClick={alternar}
        className="rounded p-2 text-black hover:bg-black/10 focus-visible:outline-2 focus-visible:outline-black"
      >
        <CalendarDays size={24} />
      </button>

      {aberto && (
        <div
          role="dialog"
          aria-label="Escolher data"
          className="absolute left-0 top-full z-40 mt-1 w-72 rounded-lg border border-gray-300 bg-white p-3 text-black shadow-xl"
        >
          <div className="mb-2 flex items-center justify-between">
            <button type="button" aria-label="Mês anterior" onClick={() => mover(-1)} className="rounded p-1 hover:bg-gray-100">
              <ChevronLeft size={20} />
            </button>
            <span className="text-sm font-semibold">{MESES[mes]} de {ano}</span>
            <button
              type="button"
              aria-label="Próximo mês"
              onClick={() => mover(1)}
              disabled={semProximoMes}
              className="rounded p-1 hover:bg-gray-100 disabled:cursor-not-allowed disabled:opacity-30 disabled:hover:bg-transparent"
            >
              <ChevronRight size={20} />
            </button>
          </div>

          <div className="grid grid-cols-7 gap-0.5 text-center text-xs">
            {SEMANA.map((d, i) => (
              <span key={i} className="py-1 font-semibold text-gray-500">{d}</span>
            ))}
            {celulasDoMes(ano, mes).map((dia, i) => {
              if (dia === null) return <span key={i} />
              const iso = montar(ano, mes, dia)
              const futuro = iso > hojeIso
              const escolhido = iso === selecionada
              return (
                <button
                  key={i}
                  type="button"
                  disabled={futuro}
                  title={futuro ? 'Data futura não permitida' : undefined}
                  aria-pressed={escolhido}
                  onClick={() => setSelecionada(iso)}
                  onDoubleClick={() => { if (!futuro) { setAberto(false); aoEscolher(iso) } }}
                  className={`h-8 rounded text-sm ${
                    futuro
                      ? 'cursor-not-allowed text-gray-500'
                      : escolhido
                        ? 'bg-black font-semibold text-white'
                        : 'hover:bg-gray-100'
                  } ${iso === hojeIso && !escolhido ? 'border border-black font-semibold' : ''}`}
                >
                  {dia}
                </button>
              )
            })}
          </div>

          <div className="mt-3 flex justify-end">
            <button
              type="button"
              disabled={selecionadaFutura}
              onClick={() => { setAberto(false); aoEscolher(selecionada) }}
              className="rounded bg-black px-4 py-1.5 text-sm font-medium text-white hover:bg-gray-800 disabled:opacity-50"
            >
              OK
            </button>
          </div>
        </div>
      )}
    </div>
  )
}