import { useEffect, useRef } from 'react'
import { useTempoReal } from './useTempoReal'

export function useAoMudar(ativo: boolean, fn: () => void) {
  const { ouvir } = useTempoReal()
  const ref = useRef(fn)

  useEffect(() => {
    ref.current = fn
  })

  useEffect(() => {
    if (!ativo) return
    return ouvir(() => ref.current())
  }, [ativo, ouvir])
}