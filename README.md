# Street Dice API (NestJS)

Backend autoritaire pour jeu de plateau (MVP solo vs IA), basé sur NestJS + Socket.IO + Prisma/PostgreSQL.

## Stack

- Node.js >= 20
- NestJS (TypeScript strict)
- WebSocket: Socket.IO (`/game`)
- DB: PostgreSQL + Prisma
- Validation payload realtime: Zod
- Validation REST DTO: class-validator / class-transformer

## Prerequisites

- Docker + Docker Compose
- Node.js >= 20
- npm

## Setup local

1. Démarrer PostgreSQL:

```bash
cd api
docker-compose up -d
```

2. Préparer les variables d'environnement:

```bash
cp .env.example .env
```

3. Installer les dépendances:

```bash
npm i
```

4. Générer Prisma client + migrations + seed:

```bash
npx prisma generate
npx prisma migrate dev
npm run prisma:seed
```

5. Lancer l'API:

```bash
npm run start:dev
```

API sur `http://localhost:3001`, CORS autorisé pour `http://localhost:3000`.

## Scripts

- `npm run start:dev`
- `npm run build`
- `npm run start:prod`
- `npm run test`
- `npm run lint`
- `npm run format`
- `npm run prisma:migrate`
- `npm run prisma:seed`

## WebSocket (`/game`)

### Client -> server

- `solo:create` payload `{ difficulty: 'EASY' | 'NORMAL' | 'HARD' }`
- `game:join` payload `{ gameId }` (bonus reconnexion)
- `game:action` payload `{ gameId, action }`
  - actions: `ROLL`, `BUY`, `UPGRADE`, `END_TURN`, `USE_CARD`, `PAY_BAIL`

### Server -> client

- `game:state` payload `{ state }`
- `game:error` payload `{ code, message }`

## REST

- `GET /health`
- `GET /games/:id` (debug)

## Persistance

MVP choisi:

- Source de vérité: serveur (`applyAction` côté backend)
- `Game.currentState` (JSON) mis à jour à chaque action
- `EventLog` append-only pour historique des intentions appliquées
- `Snapshot` optionnel créé toutes les 5 actions

## Moteur de jeu

- `src/game/types.ts`: types d'état/actions
- `src/game/rng.ts`: RNG seedé
- `src/game/rules.ts`: résolution de tuiles, cartes, loyers, upgrades
- `src/game/reducer.ts`: state machine autoritaire `applyAction(state, action)`
- `src/ai/ai.service.ts`: IA heuristique simple

## Tests

Tests unitaires reducer dans:

- `src/game/reducer.spec.ts`

## Docker services

- `postgres` sur `localhost:5432`
- `pgadmin` sur `http://localhost:5050`
  - email: `admin@local.test`
  - password: `admin`
