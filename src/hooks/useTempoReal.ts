import { useContext } from 'react'
import { TempoRealContext } from '../contexts/tempo-real-context'

export function useTempoReal() {
  const ctx = useContext(TempoRealContext)
  if (!ctx) throw new Error('useTempoReal precisa estar dentro de <TempoRealProvider>')
  return ctx
}