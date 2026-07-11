# Poll Service

Este projeto é uma API backend para gerenciamento de enquetes, construída com NestJS, TypeORM e PostgreSQL. A proposta é oferecer um serviço simples, mas estruturado, para criar, editar, listar e excluir enquetes com regras de negócio claras.

## Objetivo

Implementar um serviço de enquetes com:
- criação de enquetes
- edição antes do início
- remoção de enquetes
- listagem geral
- listagem por status
- validação de regras de negócio

## Regras de negócio

- A enquete deve ter uma pergunta.
- A enquete deve ter uma data de início.
- A enquete deve ter uma data de término.
- A enquete deve ter no mínimo 2 opções.
- A enquete não pode ser editada após iniciar.
- O status é derivado automaticamente com base nas datas:
  - not_started: startDate > agora
  - started: startDate <= agora < endDate
  - finished: endDate <= agora

## Arquitetura

O projeto foi organizado em uma estrutura inspirada em arquitetura hexagonal:
- domain: regras e modelo de domínio
- application: casos de uso
- infrastructure: adaptadores TypeORM
- presentation: controllers da API

## Tecnologias

- NestJS
- TypeScript
- TypeORM
- PostgreSQL
- Docker Compose
- Jest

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
