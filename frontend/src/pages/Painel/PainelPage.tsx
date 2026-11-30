import { useAuth } from '../../hooks/useAuth'
import { CadastroUsuario } from './secoes/CadastroUsuario'
import { CadastroViatura } from './secoes/CadastroViatura'
import { CadastroLocal } from './secoes/CadastroLocal'
import { CadastroDeslocamento } from './secoes/CadastroDeslocamento'

export default function PainelPage() {
  const { user } = useAuth()

  if (user?.roles?.nome !== 'ADMINISTRADOR') {
    return <main className="p-4 text-gray-600">Seu painel ainda está em construção.</main>
  }

  return (
    <main className="mx-auto w-full max-w-[1600px] p-4">
      <CadastroUsuario />
      <hr className="my-3 border-gray-300" />
      <CadastroViatura />
      <hr className="my-3 border-gray-300" />
      <CadastroLocal />
      <hr className="my-3 border-gray-300" />
      <CadastroDeslocamento />
    </main>
  )
}