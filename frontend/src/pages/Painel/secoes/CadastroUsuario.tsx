import { TabelaCadastro } from '../../../components/Tabela/TabelaCadastro'
import type { Coluna, Valores } from '../../../components/Tabela/tipos'
import { atualizarUsuario, criarUsuario, desativarUsuario, listarUsuarios } from '../../../services/cadastros.service'

const colunas: Coluna[] = [
  { chave: 'identificador', rotulo: 'Crachá', maxLength: 4, somenteNovo: true },
  { chave: 'nome', rotulo: 'Nome' },
  {
    chave: 'perfil', rotulo: 'Perfil', tipo: 'select',
    opcoes: [{ valor: 'SUPERVISOR', rotulo: 'Supervisor' }, { valor: 'FISCAL', rotulo: 'Fiscal' }],
  },
]

function validar(v: Valores, novo: boolean) {
  if (novo && !/^\d{4}$/.test(v.identificador.trim())) throw new Error('O crachá deve ter exatamente 4 dígitos.')
  if (!v.nome.trim()) throw new Error('Informe o nome.')
  if (!v.perfil) throw new Error('Selecione o perfil.')
}

export function CadastroUsuario() {
  return (
    <TabelaCadastro
      titulo="Cadastrar usuário"
      entidade="usuario"
      colunas={colunas}
      carregar={async () => ({ linhas: await listarUsuarios() })}
      criar={async (v) => {
        validar(v, true)
        await criarUsuario({ identificador: v.identificador.trim(), nome: v.nome.trim(), perfil: v.perfil })
      }}
      atualizar={async (id, v) => {
        validar(v, false)
        await atualizarUsuario(id, { nome: v.nome.trim(), perfil: v.perfil })
      }}
      excluir={(id) => desativarUsuario(id)}
      descreverLinha={(l) => `o usuário ${l.valores.nome} (crachá ${l.valores.identificador})`}
    />
  )
}