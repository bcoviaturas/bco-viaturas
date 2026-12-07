import { useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import type { RealtimeChannel } from '@supabase/supabase-js'
import { supabase } from '../services/supabase'
import { useAuth } from '../hooks/useAuth'
import { TempoRealContext, type Dono, type TempoRealState } from './tempo-real-context'

type Reserva = { id: string; desde: number }
type Presenca = { nome: string; reservas: Reserva[] }

const TABELAS = ['deslocamentos', 'viaturas', 'locais', 'usuarios']
const ESPERA_MS = 250 // junta várias mudanças seguidas em uma só atualização

export function TempoRealProvider({ children }: { children: ReactNode }) {
  const { user } = useAuth()
  const userId = user?.id
  const nome = user?.nome ?? ''

  const chaveAba = useRef(crypto.randomUUID()) // cada aba do navegador tem a sua chave
  const colab = useRef<RealtimeChannel | null>(null)
  const ouvintes = useRef(new Set<() => void>())
  const reservas = useRef(new Map<string, number>()) // id do registro -> quando reservei
  const nomeRef = useRef(nome)
  const timer = useRef<number | undefined>(undefined)
  const [presentes, setPresentes] = useState<Record<string, Presenca>>({})

  useEffect(() => {
    nomeRef.current = nome
  })

  const publicar = useCallback(() => {
    const lista = [...reservas.current.entries()].map(([id, desde]) => ({ id, desde }))
    void colab.current?.track({ nome: nomeRef.current, reservas: lista })
  }, [])

  const disparar = useCallback(() => {
    window.clearTimeout(timer.current)
    timer.current = window.setTimeout(() => ouvintes.current.forEach((f) => f()), ESPERA_MS)
  }, [])

  useEffect(() => {
    if (!userId) return
    let cancelado = false
    const canais: RealtimeChannel[] = []

    void (async () => {
      await supabase.realtime.setAuth() // usa a sessão de quem está logado
      if (cancelado) return

      // 1) O banco avisa quando as tabelas mudam (o RLS decide quem recebe cada aviso)
      let tabelas = supabase.channel('bco-tabelas')
      for (const tabela of TABELAS) {
        tabelas = tabelas.on('postgres_changes', { event: '*', schema: 'public', table: tabela }, disparar)
      }
      tabelas.subscribe()
      canais.push(tabelas)

      // 2) Canal privado: "salvei" (broadcast) e "estou editando" (presence)
      const c = supabase.channel('bco-colaboracao', {
        config: { private: true, presence: { key: chaveAba.current } },
      })
      c.on('broadcast', { event: 'mudou' }, disparar)
      c.on('presence', { event: 'sync' }, () => {
        const mapa: Record<string, Presenca> = {}
        for (const [chave, lista] of Object.entries(c.presenceState<Presenca>())) {
          const ultimo = lista[lista.length - 1]
          if (ultimo) mapa[chave] = ultimo
        }
        setPresentes(mapa)
      })
      c.subscribe((status) => {
        if (status === 'SUBSCRIBED') {
          colab.current = c
          publicar() // reentrando (ex.: internet voltou), republica o que eu estava editando
        }
      })
      canais.push(c)
    })()

    return () => {
      cancelado = true
      window.clearTimeout(timer.current)
      colab.current = null
      canais.forEach((c) => void supabase.removeChannel(c))
    }
  }, [userId, nome, disparar, publicar])

  const ouvir = useCallback((fn: () => void) => {
    ouvintes.current.add(fn)
    return () => {
      ouvintes.current.delete(fn)
    }
  }, [])

  const avisarMudanca = useCallback(() => {
    void colab.current?.send({ type: 'broadcast', event: 'mudou', payload: {} })
  }, [])

  const reservar = useCallback((id: string) => {
    reservas.current.set(id, Date.now())
    publicar()
  }, [publicar])

  const liberar = useCallback((id: string) => {
    reservas.current.delete(id)
    publicar()
  }, [publicar])

  // Dono = quem reservou primeiro (em empate, a chave menor)
  const donoDe = useCallback((id: string): Dono | null => {
    let melhor: { chave: string; nome: string; desde: number } | null = null
    for (const [chave, p] of Object.entries(presentes)) {
      const r = p.reservas?.find((x) => x.id === id)
      if (!r) continue
      if (!melhor || r.desde < melhor.desde || (r.desde === melhor.desde && chave < melhor.chave)) {
        melhor = { chave, nome: p.nome, desde: r.desde }
      }
    }
    return melhor ? { nome: melhor.nome, meu: melhor.chave === chaveAba.current } : null
  }, [presentes])

  const valor = useMemo<TempoRealState>(
    () => ({ ouvir, avisarMudanca, reservar, liberar, donoDe }),
    [ouvir, avisarMudanca, reservar, liberar, donoDe],
  )

  return <TempoRealContext.Provider value={valor}>{children}</TempoRealContext.Provider>
}