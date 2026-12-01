import { createContext } from 'react'

export interface Dono {
  nome: string
  meu: boolean // true = o registro está reservado por mim (nesta aba)
}

export interface TempoRealState {
  ouvir: (fn: () => void) => () => void // chama fn quando alguém mudar algo; devolve a função de cancelar
  avisarMudanca: () => void             // avisa os outros que acabei de salvar
  reservar: (id: string) => void        // "estou editando este registro"
  liberar: (id: string) => void
  donoDe: (id: string) => Dono | null   // quem está editando este registro agora
}

export const TempoRealContext = createContext<TempoRealState | null>(null)