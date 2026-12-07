import { useEffect, useState } from 'react'
import { hoje } from '../utils/datas'

// Milissegundos que faltam para a próxima meia-noite no horário de Brasília
export function msAteMeiaNoite(agora: Date = new Date()): number {
  const partes = new Intl.DateTimeFormat('en-GB', {
    timeZone: 'America/Sao_Paulo',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
    hourCycle: 'h23',
  }).formatToParts(agora)
  const valor = (tipo: string) => Number(partes.find((p) => p.type === tipo)?.value ?? 0)
  const passados = ((valor('hour') * 60 + valor('minute')) * 60 + valor('second')) * 1000 + agora.getMilliseconds()
  return 24 * 60 * 60 * 1000 - passados
}

// Devolve o dia de hoje (AAAA-MM-DD, Brasília) e troca sozinho quando vira o dia.
// Também confere ao voltar para a aba, porque computador em repouso pode atrasar o relógio interno.
export function useHoje(): string {
  const [dia, setDia] = useState(hoje)

  useEffect(() => {
    let timer: number | undefined

    function agendar() {
      window.clearTimeout(timer)
      timer = window.setTimeout(verificar, msAteMeiaNoite() + 1000) // 1 s de folga depois da virada
    }
    function verificar() {
      setDia(hoje()) // se o dia não mudou, o React não redesenha nada
      agendar()
    }

    agendar()
    document.addEventListener('visibilitychange', verificar)
    window.addEventListener('focus', verificar)
    return () => {
      window.clearTimeout(timer)
      document.removeEventListener('visibilitychange', verificar)
      window.removeEventListener('focus', verificar)
    }
  }, [])

  return dia
}