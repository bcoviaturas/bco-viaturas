export type Perfil = 'ADMINISTRADOR' | 'SUPERVISOR' | 'FISCAL'

export interface Usuario {
  id: string
  auth_user_id: string
  identificador: string
  nome: string
  ativo: boolean
  primeiro_acesso: boolean
  roles: { nome: Perfil } | null
}