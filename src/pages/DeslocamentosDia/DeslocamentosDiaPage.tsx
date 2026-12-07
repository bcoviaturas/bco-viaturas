import { Navigate, useParams } from 'react-router-dom'
import { CadastroDeslocamento } from '../Painel/secoes/CadastroDeslocamento'
import NotFoundPage from '../NotFound/NotFoundPage'
import { useHoje } from '../../hooks/useHoje'

// Aceita só datas reais no formato AAAA-MM-DD (rejeita, por exemplo, 2026-02-31)
function dataValida(s: string) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(s)) return false
  const d = new Date(`${s}T00:00:00Z`)
  return !Number.isNaN(d.getTime()) && d.toISOString().slice(0, 10) === s
}

export default function DeslocamentosDiaPage() {
  const { data = '' } = useParams()
  const hojeIso = useHoje() // troca sozinho à meia-noite

  if (!dataValida(data)) return <NotFoundPage />
  if (data > hojeIso) return <NotFoundPage /> // datas futuras não existem no sistema
  if (data === hojeIso) return <Navigate to="/painel" replace /> // hoje é sempre o painel

  return (
    <main className="mx-auto w-full p-4">
      {/* key: ao trocar de dia, a tela é recarregada do zero */}
      <CadastroDeslocamento key={data} data={data} fixa />
    </main>
  )
}