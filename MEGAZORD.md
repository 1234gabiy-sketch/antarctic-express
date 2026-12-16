# Megazord — Antarctic Express

## Arquitetura

- **IA Chefe:** transforma o pedido em plano JSON (objetivo, passos, restrições).
- **IA Especialista:** produz o resultado solicitado sem texto de conversa.
- **IA Fiscal:** aplica a Regra da Banana Torta; aceita resultados utilizáveis com 70/100 ou mais e rejeita apenas resultados partidos ou totalmente errados.
- **Travão:** máximo de 3 versões por tarefa. No limite, devolve a melhor versão obtida.
- **Fallback:** se a API estiver indisponível ou sem chave, devolve uma resposta segura sem bloquear o jogo.

Os três papéis usam o mesmo modelo configurável para reduzir configuração e manutenção. O ciclo é sequencial: Chefe uma vez; Especialista e Fiscal por tentativa. Uma tarefa aceite termina imediatamente.

## API

### Estado

`GET /api/health`

### Executar tarefa

`POST /api/megazord`

Exemplo:

```json
{
  "task": "Cria uma função JavaScript para validar um código de sala com 6 dígitos.",
  "context": "O jogo Antarctic Express usa JavaScript no browser.",
  "format": "code"
}
```

Formatos aceites: `code`, `text`, `json`.

Resposta inclui `output`, `score`, `attempts`, `maxAttempts`, `plan`, `audit` e `history`.

## Desenvolvimento local

Requer Node.js 20 ou superior.

1. `npm install`
2. Copia `.env.example` para `.env` e define `OPENAI_API_KEY`.
3. `npm start`
4. Abre `http://localhost:3000`.

Sem uma chave, o endpoint devolve HTTP 503 e um fallback. A chave nunca é enviada ao browser.

## Deploy Render

Cria um **Web Service** ligado ao repositório. O ficheiro `render.yaml` configura build, arranque e health check. Em Render → Environment, define `OPENAI_API_KEY` como secret. Não a coloques no GitHub, no HTML, no JavaScript do browser nem no README.

O jogo atual continua a ser servido pelo mesmo serviço nas rotas `/`, `/index.html`, `/style.css`, `/game.js` e `/audio.js`.

## Limites e segurança

- Corpo JSON limitado a 24 KB; tarefa e contexto limitados individualmente.
- Limite simples de 8 pedidos por IP em 10 minutos.
- Sem CORS aberto; browser e API partilham a mesma origem.
- A chave é lida exclusivamente de `process.env.OPENAI_API_KEY`.
- Não há autenticação de utilizador nesta primeira versão; não exponhas o endpoint a tráfego não confiável sem adicionar autenticação e quotas persistentes.
- O rate limit em memória reinicia quando o processo reinicia e não substitui proteção distribuída.
- O sistema não executa nem testa automaticamente o código gerado. A Fiscal avalia a resposta textual e não deve ser confundida com uma sandbox de execução.