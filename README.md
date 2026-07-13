# Poll Service

API backend para gerenciamento de enquetes. NestJS + TypeORM + PostgreSQL. Oferece CRUD, status automático, validação regras negócio.

**Status:** Desenvolvimento | **Node:** 18+ | **DB:** PostgreSQL 13+

---

## Índice

- [Quickstart](#quickstart)
- [Arquitetura](#arquitetura)
- [Regras Negócio](#regras-negócio)
- [Setup Dev](#setup-dev)
- [API Reference](#api-reference)
- [Testes](#testes)
- [Troubleshooting](#troubleshooting)
- [Contribuindo](#contribuindo)

---

## Quickstart

```bash
# Clone repo
git clone <repo-url>
cd poll-service

# Start DB (Docker)
docker compose up -d

# Install deps
npm install

# Run dev server
npm run start:dev

# Visit http://localhost:3000
```

---

## Objetivo

Serviço enquetes com:
- CRUD (Create, Read, Update, Delete)
- Status automático (not_started, started, finished)
- Validação regras negócio
- API REST escalável

---

## Regras Negócio

- **Pergunta obrigatória**
- **Data início, data fim obrigatórias**
- **Mínimo 2 opções**
- **Sem edição após início** (startDate <= agora)
- **Status automático:**
  - `not_started`: startDate > agora
  - `started`: startDate <= agora < endDate
  - `finished`: endDate <= agora

---

## Arquitetura

Inspirada em **arquitetura hexagonal** (ports & adapters):

```
src/
├── main.ts                    # Entry point
├── app.module.ts             # Root module
├── auth/                      # Auth module
│   ├── guards/               # Auth guards
│   └── strategies/           # Passport strategies
│
└── polls/                     # Poll bounded context
    ├── domain/               # Business rules (entities, services)
    │   ├── poll.entity.ts    # Poll domain model
    │   └── poll.service.ts   # Domain services
    │
    ├── application/          # Use cases (interactors)
    │   ├── create-poll.case.ts
    │   ├── update-poll.case.ts
    │   └── list-polls.case.ts
    │
    ├── infrastructure/       # Data access (TypeORM)
    │   ├── poll.repository.ts
    │   └── poll.typeorm-entity.ts
    │
    ├── entities/             # DTO/response types
    │   └── poll.dto.ts
    │
    ├── polls.controller.ts   # HTTP interface
    └── polls.module.ts       # Module definition
```

**Fluxo requisição:**
```
HTTP Request
    ↓
Controller (entrada)
    ↓
Application Service (caso uso)
    ↓
Domain Service (regra negócio)
    ↓
Repository (acesso DB)
    ↓
TypeORM Entity (query)
    ↓
Response
```

**Benefícios:**
- Regras negócio isoladas (domain)
- Fácil testar (sem DB)
- Trocar DB sem afetar lógica
- Escalável estrutura

---

## Tecnologias

| Camada | Tech |
|--------|------|
| **Framework** | NestJS 11 |
| **Linguagem** | TypeScript 5.7 |
| **ORM** | TypeORM 1.0 |
| **DB** | PostgreSQL 13+ |
| **Cache** | Redis (opcional) |
| **HTTP** | Fastify |
| **Build** | SWC |
| **Testes** | Jest 30 |
| **Linter** | ESLint 9 + Prettier |

---

## Setup Dev

### Pré-requisitos

- Node 18+
- Docker + Docker Compose
- Git

### 1. Clone repo

```bash
git clone <repo-url>
cd poll-service
```

### 2. Variáveis ambiente

Criar `.env.dev`:

```env
# Database
DATABASE_HOST=localhost
DATABASE_PORT=5432
DATABASE_NAME=poll_service
DATABASE_USER=postgres
DATABASE_PASSWORD=postgres

# API
PORT=3000
NODE_ENV=development

# Auth (opcional)
JWT_SECRET=your-secret-key-here
JWT_EXPIRES_IN=7d

# Cache (opcional)
REDIS_HOST=localhost
REDIS_PORT=6379
```

### 3. Start DB

```bash
docker compose up -d
```

Verifica:
```bash
docker ps
docker compose logs postgres
```

### 4. Install deps

```bash
npm install
```

### 5. Run dev

```bash
npm run start:dev
```

Output esperado:
```
[Nest] 12345   - 07/13/2026, 8:55:00 PM     LOG [NestFactory] Starting Nest application...
[Nest] 12345   - 07/13/2026, 8:55:01 PM     LOG [InstanceLoader] ... modules loaded
[Nest] 12345   - 07/13/2026, 8:55:01 PM     LOG [RoutesResolver] Mapped routes...
```

Testa:
```bash
curl http://localhost:3000/polls
```

---

## API Reference

### Base URL

```
http://localhost:3000
```

### Headers

```
Content-Type: application/json
Authorization: Bearer <token> (se autenticação ativa)
```

---

### Criar Enquete

**POST** `/polls`

**Request:**
```json
{
  "question": "Qual sua linguagem favorita?",
  "startDate": "2030-01-01T10:00:00Z",
  "endDate": "2030-01-02T10:00:00Z",
  "options": ["Node.js", "Python", "Java"]
}
```

**Response:** `201 Created`
```json
{
  "id": "abc123",
  "question": "Qual sua linguagem favorita?",
  "startDate": "2030-01-01T10:00:00Z",
  "endDate": "2030-01-02T10:00:00Z",
  "options": ["Node.js", "Python", "Java"],
  "status": "not_started",
  "createdAt": "2026-07-13T20:55:00Z",
  "updatedAt": "2026-07-13T20:55:00Z"
}
```

**Erros:**
- `400 Bad Request`: Validação falhou (pergunta vazia, < 2 opções, data inválida)
- `409 Conflict`: startDate >= endDate

---

### Listar Enquetes

**GET** `/polls`

**Query params:**
- `status` (optional): `not_started`, `started`, `finished`
- `page` (optional, default 1): Paginação
- `limit` (optional, default 20): Itens por página

**Examples:**
```bash
# Todas
GET /polls

# Só iniciadas
GET /polls?status=started

# Página 2, 50 itens
GET /polls?page=2&limit=50
```

**Response:** `200 OK`
```json
{
  "data": [
    {
      "id": "abc123",
      "question": "Qual sua linguagem favorita?",
      "status": "not_started",
      "startDate": "2030-01-01T10:00:00Z",
      "endDate": "2030-01-02T10:00:00Z"
    }
  ],
  "total": 1,
  "page": 1,
  "limit": 20
}
```

---

### Obter Enquete

**GET** `/polls/:id`

**Response:** `200 OK`
```json
{
  "id": "abc123",
  "question": "Qual sua linguagem favorita?",
  "startDate": "2030-01-01T10:00:00Z",
  "endDate": "2030-01-02T10:00:00Z",
  "options": ["Node.js", "Python", "Java"],
  "status": "not_started",
  "createdAt": "2026-07-13T20:55:00Z",
  "updatedAt": "2026-07-13T20:55:00Z"
}
```

**Erros:**
- `404 Not Found`: ID inválido

---

### Editar Enquete

**PATCH** `/polls/:id`

**Restrição:** Só pode editar se `status === 'not_started'`

**Request (campos opcionais):**
```json
{
  "question": "Qual seu framework favorito?",
  "options": ["NestJS", "Express", "Fastify"]
}
```

**Response:** `200 OK` (poll atualizado)

**Erros:**
- `400 Bad Request`: Validação falhou
- `409 Conflict`: Tentou editar após iniciar

---

### Deletar Enquete

**DELETE** `/polls/:id`

**Response:** `204 No Content`

---

## Testes

### Run testes

```bash
# Todos testes
npm test

# Watch mode
npm test:watch

# Com coverage
npm test:cov

# Debug
npm run test:debug
```

### Estrutura testes

```bash
src/
├── polls/
│   ├── polls.controller.spec.ts
│   ├── polls.service.spec.ts
│   └── domain/
│       └── poll.service.spec.ts
```

### Example test

```typescript
describe('PollService', () => {
  it('should create poll', async () => {
    const poll = await service.create({
      question: 'Test?',
      startDate: new Date(),
      endDate: new Date(),
      options: ['A', 'B']
    });
    expect(poll.id).toBeDefined();
  });
});
```

---

## Scripts disponíveis

| Script | Comando | Descrição |
|--------|---------|-----------|
| **Desenvolvimento** | `npm run start:dev` | Watch mode com reload |
| | `npm run start:debug` | Debug mode |
| | `npm run build` | Compilar TypeScript |
| | `npm run start:prod` | Prod (dist/) |
| **Qualidade** | `npm run lint` | ESLint + fix |
| | `npm run format` | Prettier reformat |
| **Testes** | `npm test` | Jest uma vez |
| | `npm run test:watch` | Jest watch |
| | `npm run test:cov` | Coverage report |

---

## Troubleshooting

### Erro: "connect ECONNREFUSED 127.0.0.1:5432"

**Problema:** DB não running

**Fix:**
```bash
docker compose up -d postgres
docker compose logs postgres
```

### Erro: "port 3000 already in use"

**Fix:**
```bash
# Kill processo
# macOS/Linux
lsof -i :3000 | awk 'NR!=1 {print $2}' | xargs kill -9

# Windows
netstat -ano | findstr :3000
taskkill /PID <PID> /F
```

Ou muda porta:
```bash
PORT=3001 npm run start:dev
```

### Erro: "Module not found"

**Fix:**
```bash
rm -rf node_modules package-lock.json
npm install
npm run build
```

### Testes falhando

**Fix:**
```bash
npm test -- --clearCache
npm test
```

### Logs vazios ou comportamento estranho

**Fix:**
```bash
# Rebuild
npm run build

# Limpa dist
rm -rf dist

# Reinicia
npm run start:dev
```
---

## Ambiente Produção

### Build

```bash
npm run build
```

Gera `/dist`

### Run

```bash
NODE_ENV=production node dist/main
```

### Docker

```bash
docker build -t poll-service:latest .
docker run -p 3000:3000 poll-service:latest
```

---

## Referências

- [NestJS Docs](https://docs.nestjs.com)
- [TypeORM Docs](https://typeorm.io)
- [PostgreSQL Docs](https://www.postgresql.org/docs/)

---
## Estrutura do projeto

```text
src/
  app.module.ts
  main.ts
  auth/
  polls/
    application/
    domain/
    entities/
    infrastructure/
    polls.controller.ts
    polls.module.ts
```

## Como executar

### 1. Configurar o ambiente

O projeto utiliza PostgreSQL e pode ser executado com Docker Compose.

```bash
docker compose up -d
```

### 2. Instalar dependências

```bash
npm install
```

### 3. Rodar a aplicação

```bash
npm run start:dev
```

## Endpoints principais

### Criar enquete

```http
POST /polls
```

Body exemplo:

```json
{
  "question": "Qual sua linguagem favorita?",
  "startDate": "2030-01-01T10:00:00.000Z",
  "endDate": "2030-01-02T10:00:00.000Z",
  "options": ["Node.js", "Python", "Java"]
}
```

### Editar enquete

```http
PATCH /polls/:id
```

### Excluir enquete

```http
DELETE /polls/:id
```

### Listar enquetes

```http
GET /polls
```

### Listar por status

```http
GET /polls?status=not_started
GET /polls?status=started
GET /polls?status=finished
```

## Testes

```bash
npm test -- --runInBand
```

## Observações

Este projeto funciona como um case backend para demonstrar organização de código, regras de negócio, validação e estrutura escalável para evolução futura.
