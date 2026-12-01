import { Navigate, useParams } from 'react-router-dom'
import { CadastroDeslocamento } from '../Painel/secoes/CadastroDeslocamento'
import NotFoundPage from '../NotFound/NotFoundPage'
import { hoje } from '../../utils/datas'

// Aceita só datas reais no formato AAAA-MM-DD (rejeita, por exemplo, 2026-02-31)
function dataValida(s: string) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(s)) return false
  const d = new Date(`${s}T00:00:00Z`)
  return !Number.isNaN(d.getTime()) && d.toISOString().slice(0, 10) === s
}

export default function DeslocamentosDiaPage() {
  const { data = '' } = useParams()

  if (!dataValida(data)) return <NotFoundPage />
  if (data === hoje()) return <Navigate to="/painel" replace /> // hoje é sempre o painel

  return (
    <main className="mx-auto w-full max-w-[1600px] p-4">
      {/* key: ao trocar de dia, a tela é recarregada do zero */}
      <CadastroDeslocamento key={data} data={data} aberta />
    </main>
  )
}