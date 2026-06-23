# Incident Flow

Sistema de gestão de ocorrências escolares multi-escola e multi-professor. Permite que professores registrem ocorrências de alunos (disciplinares ou de conduta exemplar), acompanhem notas, atividades e gerem relatórios/exportações por turma.

> Este repositório é uma versão de portfólio do projeto original. Os dados de exemplo (escola, professor e alunos) são fictícios — veja [Dados de demonstração](#dados-de-demonstração).

## Screenshots

| Login (WebAuthn/Passkey) | Dashboard |
|---|---|
| ![Login](screenshots/login.png) | ![Dashboard](screenshots/dashboard.png) |

| Atividades | Ofertas |
|---|---|
| ![Atividades](screenshots/atividades.png) | ![Ofertas](screenshots/ofertas.png) |

## Principais funcionalidades

- Autenticação com **WebAuthn (passkeys)** além de login com senha (`@simplewebauthn`)
- Modelo de dados multi-tenant: `School → User → Class → Student → Occurrence`
- Lançamento de notas, atividades e avaliação atitudinal por turma/disciplina
- Dashboard com gráficos (Recharts) por turma e por avaliação
- Exportação de dados de turma
- Histórico de ocorrências por aluno, com ordenação e filtros
- PWA (instalável, com cache offline via `next-pwa`)
- Headers de segurança (CSP, HSTS, X-Frame-Options, etc.) configurados em `next.config.ts`

## Stack

- [Next.js 16](https://nextjs.org) (App Router)
- [Prisma](https://www.prisma.io) + PostgreSQL
- [NextAuth v5](https://authjs.dev) + WebAuthn
- [TanStack Query](https://tanstack.com/query)
- [Tailwind CSS](https://tailwindcss.com) + [Radix UI](https://www.radix-ui.com)
- [Recharts](https://recharts.org)
- [Zod](https://zod.dev) para validação

## Rodando localmente

1. Instale as dependências:
   ```bash
   npm install
   ```
2. Copie `.env.example` para `.env` e preencha com suas próprias credenciais (banco PostgreSQL, ex: [Neon](https://neon.tech), e secrets gerados localmente):
   ```bash
   cp .env.example .env
   ```
3. Rode as migrations e popule o banco com dados fictícios:
   ```bash
   npx prisma migrate dev
   npm run db:seed
   ```
4. Inicie o servidor de desenvolvimento:
   ```bash
   npm run dev
   ```

Abra [http://localhost:3000](http://localhost:3000).

## Dados de demonstração

O comando `npm run db:seed` cria um cenário fictício para testar a aplicação:

- Escola: "Escola Modelo Demonstração"
- Login do professor: `professor.demo@example.com` / senha: `demo12345`
- 1 turma, 1 disciplina, 5 alunos fictícios e 1 ocorrência de exemplo

Nenhum dado real de escola, professor ou aluno está presente neste repositório.

## Licença

Distribuído sob a licença MIT. Veja [LICENSE](LICENSE).
