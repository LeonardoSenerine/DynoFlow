# Dyno Flow

Agendamento e testes de dinamômetro para oficina. Monorepo com:

| Pasta | O que é |
|---|---|
| `apps/web` | Front-end em **React + Vite + TypeScript (TSX)** |
| `apps/api` | API em **NestJS**, com Firebase Admin (Auth + Firestore) |

O Firebase continua sendo o banco e o login (projeto `motorart-26fa4`), mas
agora **só a API acessa o banco**. O navegador usa o Firebase apenas para
entrar na conta e manda o token para a API, que confere login, status e papel
(admin, operador, cliente) em cada requisição.

## Requisitos

- Node.js 22 ou mais novo
- Credencial de administrador do Firebase (conta de serviço) para usar dados
  reais, **ou** os emuladores locais (precisam de Java 21+)

## Instalação

```powershell
npm install
```

## Rodar com o Firebase real

1. No console do Firebase: Configurações do projeto › Contas de serviço ›
   **Gerar nova chave privada**. Guarde o JSON fora do repositório.
2. Copie `apps/api/.env.example` para `apps/api/.env` e aponte
   `GOOGLE_APPLICATION_CREDENTIALS` para o JSON.
3. Suba API e front-end juntos:

   ```powershell
   npm run dev
   ```

   - Front-end: http://localhost:5173
   - API: http://localhost:3000/api (o Vite repassa `/api` para ela)

## Rodar só com dados locais (emuladores)

```powershell
npm run emulators
```

Em outro terminal, prepare contas e dados de exemplo:

```powershell
npm run seed -w @dyno-flow/api
```

Depois configure os dois lados para os emuladores:

- `apps/api/.env`: `FIREBASE_PROJECT_ID=demo-dyno-flow`,
  `FIREBASE_AUTH_EMULATOR_HOST=127.0.0.1:9099`,
  `FIRESTORE_EMULATOR_HOST=127.0.0.1:8080`
- `apps/web/.env.local`: `VITE_USE_FIREBASE_EMULATORS=true`

e rode `npm run dev`. O seed mostra os e-mails e a senha das contas locais.

## Comandos

| Comando | O que faz |
|---|---|
| `npm run dev` | API + front-end em modo desenvolvimento |
| `npm run build` | Compila a API (`apps/api/dist`) e o site (`apps/web/dist`) |
| `npm test` | Testes da API e do front-end (Vitest) |
| `npm run typecheck` | Checagem de tipos nos dois projetos |

## Rotas da API

Todas começam com `/api` e exigem `Authorization: Bearer <token do Firebase>`,
exceto as marcadas como públicas.

| Método | Rota | Quem |
|---|---|---|
| GET | `/health` | público |
| POST | `/auth/register` | público (conta nasce pendente) |
| GET | `/users/me` | logado (mesmo pendente) |
| GET | `/users/pending`, `/users/pending/count` | admin |
| PATCH | `/users/:uid/review` | admin |
| POST | `/orders` · GET `/orders/mine` | cliente, admin |
| GET | `/orders?status=` · `/orders/:id` | operador, admin |
| PATCH | `/orders/:id/status` | operador, admin |
| PUT | `/orders/:id/budget` | operador, admin (o total é calculado no servidor) |
| GET | `/budgets` · PATCH `/budgets/:id/send` | admin |
| GET/POST | `/dyno-reports` | operador, admin |

## Telas

| Endereço | Tela | Quem |
|---|---|---|
| `/login`, `/cadastro` | Entrar e criar conta | todos |
| `/painel` | Visão geral com números reais (agenda, status, testes) | operador, admin |
| `/operador` | Agendamentos (pendentes/aprovados/recusados) | operador, admin |
| `/operador/ordens/:id` | Detalhe da ordem e orçamento | operador, admin |
| `/operador/dinamometro` | Teste de dinamômetro (simulação ou arquivo CSV/TXT) | operador, admin |
| `/operador/historico` | Histórico de testes | operador, admin |
| `/admin/pendentes` | Cadastros aguardando liberação | admin |
| `/admin/orcamentos` | Orçamentos | admin |
| `/admin/financeiro` | Financeiro (dados de exemplo) | admin |
| `/cliente` | Novo agendamento | cliente |
| `/cliente/agendamentos` | Meus agendamentos | cliente |

As telas internas ficam dentro de um menu lateral (gaveta no celular). Cada
tela é baixada sob demanda e os dados de uma tela já visitada aparecem na hora
enquanto são atualizados em segundo plano.

## Publicar

```powershell
npm run build
firebase deploy --only hosting,firestore:rules
```

O site estático vai para o Firebase Hosting. **A API precisa de um servidor
Node próprio** (ex.: Cloud Run, Render, Railway) com a credencial de serviço;
defina `VITE_API_URL` no build do site com o endereço dela e `WEB_ORIGIN` na
API com o endereço do site.

## Pendências conhecidas

- **Painel gerencial com dados de exemplo**: faturamento, gráficos e fluxo de
  caixa ainda são fixos no código (`AdminDashboardPage.tsx`), como no app
  Flutter. Não há coleção de financeiro no Firestore.
- **Regras do Firestore fechadas**: `firestore.rules` bloqueia todo acesso
  direto do navegador. Publique as regras **junto** com a nova versão; o app
  Flutter antigo para de funcionar com elas.
- **Histórico do dinamômetro** agora é salvo na coleção `dyno_reports` (antes
  ficava só na memória e sumia ao fechar o app).
