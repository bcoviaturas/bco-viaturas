import { Link } from 'react-router-dom'

export default function NotFoundPage() {
  return (
    <main className="flex min-h-screen flex-col items-center justify-center gap-3 bg-gray-100 p-4 text-center text-black">
      <h1 className="text-5xl font-bold">404</h1>
      <p>Página não encontrada.</p>
      <Link to="/" className="underline">Voltar ao início</Link>
    </main>
  )
}