import { createClient } from '@supabase/supabase-js'

const url = process.env.SUPABASE_URL
const chave = process.env.SUPABASE_SERVICE_ROLE_KEY
const senha = process.env.ADMIN_SENHA
const dominio = process.env.EMAIL_DOMINIO ?? '@bco.viaturas'

if (!url || !chave) throw new Error('Faltam SUPABASE_URL e SUPABASE_SERVICE_ROLE_KEY no .env.local')
if (!senha || senha.length < 10) throw new Error('Defina ADMIN_SENHA com 10 ou mais caracteres.')

// Cliente com a chave secreta: ignora o RLS. Por isso só existe no backend.
const db = createClient(url, chave, { auth: { persistSession: false, autoRefreshToken: false } })

const { data: role, error: erroRole } = await db.from('roles').select('id').eq('nome', 'ADMINISTRADOR').single()
if (erroRole) throw erroRole

// 1) cria a conta de login no Supabase Auth
const { data, error } = await db.auth.admin.createUser({
  email: `admin${dominio}`,
  password: senha,
  email_confirm: true,
})
if (error) throw error

// 2) cria o registro correspondente na tabela usuarios
const { error: erroUsuario } = await db.from('usuarios').insert({
  auth_user_id: data.user.id,
  identificador: 'admin',
  nome: 'Administrador',
  role_id: role.id,
  primeiro_acesso: false,
})
if (erroUsuario) {
  await db.auth.admin.deleteUser(data.user.id) // desfaz a conta se a segunda etapa falhar
  throw erroUsuario
}
console.log('Administrador criado. Login: admin')