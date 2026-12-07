import { useEffect, useState } from 'react'

interface Props {
  titulo: string
  mensagem: string
  pedirMotivo?: boolean
  textoConfirmar?: string
  aoConfirmar: (motivo: string) => Promise<void>
  aoCancelar: () => void
}

export function ConfirmDialog({ titulo, mensagem, pedirMotivo, textoConfirmar = 'Confirmar', aoConfirmar, aoCancelar }: Props) {
  const [motivo, setMotivo] = useState('')
  const [erro, setErro] = useState('')
  const [enviando, setEnviando] = useState(false)

  useEffect(() => {
    const aoTeclar = (e: KeyboardEvent) => { if (e.key === 'Escape') aoCancelar() }
    window.addEventListener('keydown', aoTeclar)
    return () => window.removeEventListener('keydown', aoTeclar)
  }, [aoCancelar])

  async function confirmar() {
    if (pedirMotivo && !motivo.trim()) { setErro('Informe a justificativa.'); return }
    setEnviando(true)
    setErro('')
    try {
      await aoConfirmar(motivo.trim()) // em caso de sucesso, quem chamou fecha a caixa
    } catch (e) {
      setErro(e instanceof Error ? e.message : 'Erro inesperado.')
      setEnviando(false)
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
      <div role="alertdialog" aria-modal="true" aria-labelledby="titulo-dialogo" className="w-full max-w-md rounded-lg bg-white p-5 text-black shadow-xl">
        <h2 id="titulo-dialogo" className="text-lg font-semibold">{titulo}</h2>
        <p className="mt-2 text-sm text-gray-700">{mensagem}</p>
        {pedirMotivo && (
          <textarea
            aria-label="Justificativa"
            className="mt-3 w-full rounded border border-gray-300 px-2 py-1.5 text-sm focus:border-gray-500 focus:outline-none"
            rows={3}
            placeholder="Justificativa (obrigatória)"
            value={motivo}
            onChange={(e) => setMotivo(e.target.value)}
            autoFocus
          />
        )}
        {erro && <p role="alert" className="mt-2 text-sm text-red-700">{erro}</p>}
        <div className="mt-4 flex justify-end gap-2">
          <button type="button" onClick={aoCancelar} className="rounded border border-gray-300 px-4 py-2 text-sm hover:bg-gray-100">
            Cancelar
          </button>
          <button type="button" onClick={confirmar} disabled={enviando} className="rounded bg-red-600 px-4 py-2 text-sm font-medium text-white hover:bg-red-700 disabled:opacity-50">
            {textoConfirmar}
          </button>
        </div>
      </div>
    </div>
  )
}