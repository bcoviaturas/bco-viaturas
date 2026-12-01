import express from 'express'
import { primeiroAcesso } from './routes/auth'
import { atualizarUsuario, criarUsuario, desativarUsuario } from './routes/users'

const app = express()
app.use(express.json())

app.get('/api/saude', (_req, res) => { res.json({ ok: true }) })
app.post('/api/auth/primeiro-acesso', primeiroAcesso)
app.post('/api/users/create', criarUsuario)
app.post('/api/users/update', atualizarUsuario)
app.post('/api/users/deactivate', desativarUsuario)

const porta = Number(process.env.PORT ?? 3000)
app.listen(porta, () => console.log(`Backend rodando em http://localhost:${porta}`))