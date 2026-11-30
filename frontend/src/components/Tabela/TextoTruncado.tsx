import { useEffect, useState } from 'react'
import { createPortal } from 'react-dom'

// Mostra o texto em uma linha só. Se não couber, aparece "…" e,
// ao passar o mouse, uma caixa preta com o texto completo.
export function TextoTruncado({ texto }: { texto: string }) {
  const [dica, setDica] = useState<{ left: number; top: number } | null>(null)

  useEffect(() => {
    if (!dica) return
    const fechar = () => setDica(null)
    window.addEventListener('scroll', fechar, true)
    return () => window.removeEventListener('scroll', fechar, true)
  }, [dica])

  return (
    <>
      <span
        className="block truncate"
        onMouseEnter={(e) => {
          const el = e.currentTarget
          if (el.scrollWidth <= el.clientWidth) return // cabe inteiro: sem caixa
          const r = el.getBoundingClientRect()
          setDica({ left: Math.max(8, Math.min(r.left, window.innerWidth - 336)), top: r.bottom + 4 })
        }}
        onMouseLeave={() => setDica(null)}
      >
        {texto}
      </span>
      {dica &&
        createPortal(
          <div
            role="tooltip"
            style={{ left: dica.left, top: dica.top }}
            className="pointer-events-none fixed z-50 max-w-80 break-words rounded bg-black px-2 py-1 text-xs text-white shadow-lg"
          >
            {texto}
          </div>,
          document.body,
        )}
    </>
  )
}