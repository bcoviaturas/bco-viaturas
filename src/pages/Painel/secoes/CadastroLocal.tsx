import { TabelaCadastro } from '../../../components/Tabela/TabelaCadastro'
import type { Coluna, Valores } from '../../../components/Tabela/tipos'
import { atualizarLocal, criarLocal, desativarLocal, listarLocaisCadastro } from '../../../services/cadastros.service'

const colunas: Coluna[] = [{ chave: 'nome', rotulo: 'Nome do local' }]

function nomeValido(v: Valores) {
  if (!v.nome.trim()) throw new Error('Informe o nome do local.')
  return v.nome.trim()
}

export function CadastroLocal() {
  return (
    <TabelaCadastro
      titulo="Cadastrar locais"
      entidade="local"
      colunas={colunas}
      carregar={async () => ({ linhas: await listarLocaisCadastro() })}
      criar={(v) => criarLocal(nomeValido(v))}
      atualizar={(id, v) => atualizarLocal(id, nomeValido(v))}
      excluir={(id) => desativarLocal(id)}
      descreverLinha={(l) => `o local ${l.valores.nome}`}
    />
  )
}