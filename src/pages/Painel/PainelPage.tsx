import { Fragment, type ReactNode } from 'react'
import { useAuth } from '../../hooks/useAuth'
import { CadastroUsuario } from './secoes/CadastroUsuario'
import { CadastroViatura } from './secoes/CadastroViatura'
import { CadastroLocal } from './secoes/CadastroLocal'
import { CadastroDeslocamento } from './secoes/CadastroDeslocamento'

export default function PainelPage() {
  const { user } = useAuth()
  const perfil = user?.roles?.nome

  // Cada perfil vê só as seções dele. A proteção real continua no banco (RLS) e no backend.
  const secoes: { chave: string; conteudo: ReactNode }[] = []
  if (perfil === 'ADMINISTRADOR') {
    secoes.push({ chave: 'usuario', conteudo: <CadastroUsuario /> })
  }
  if (perfil === 'ADMINISTRADOR' || perfil === 'SUPERVISOR') {
    secoes.push({ chave: 'viatura', conteudo: <CadastroViatura /> })
    secoes.push({ chave: 'local', conteudo: <CadastroLocal /> })
  }
  if (perfil) {
    // Fiscal: sempre aberto, sem botão de recolher. Admin e supervisor: fechado, abre ao clicar.
    secoes.push({ chave: 'deslocamento', conteudo: <CadastroDeslocamento fixa={perfil === 'FISCAL'} /> })
  }

  return (
    <main className="mx-auto w-full p-4">
      {secoes.map((s, i) => (
        <Fragment key={s.chave}>
          {i > 0 && <hr className="my-3 border-gray-300" />}
          {s.conteudo}
        </Fragment>
      ))}
    </main>
  )
}