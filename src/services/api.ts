import { supabase } from './supabase'

// Vazio no desenvolvimento (o proxy do Vite repassa /api). Em produção: https://seu-backend.vercel.app
const BASE = ((import.meta.env.VITE_API_URL as string | undefined) ?? '').replace(/\/$/, '')

export async function chamarApi<T = unknown>(caminho: string, corpo: unknown): Promise<T> {
  const { data } = await supabase.auth.getSession()
  const resposta = await fetch(`${BASE}${caminho}`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${data.session?.access_token ?? ''}`,
    },
    body: JSON.stringify(corpo),
  })
  const json = (await resposta.json().catch(() => null)) as { erro?: string } | null
  if (!resposta.ok) throw new Error(json?.erro ?? 'Erro no servidor. O backend está rodando?')
  return json as T
}