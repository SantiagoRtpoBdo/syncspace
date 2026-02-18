# SyncSpace

Plataforma de edición colaborativa en tiempo real. Proyecto personal para afianzar conocimientos en tecnologías de sincronización, CRDTs y arquitectura monorepo.

## Tecnologías

| Área           | Stack                                                      |
| -------------- | ---------------------------------------------------------- |
| Frontend       | Next.js 16, React 19, TypeScript, Tailwind CSS v4, Zustand |
| Editor         | TipTap v3 con extensiones de colaboración                  |
| Sincronización | Yjs (CRDT), y-websocket, y-indexeddb                       |
| Backend        | Node.js, WebSocket (ws)                                    |
| Infra          | Turborepo, Docker Compose                                  |

## Qué hace

Múltiples usuarios pueden editar un mismo documento a la vez con cursores en vivo, chat integrado, persistencia offline y dark mode. La resolución de conflictos se maneja automáticamente con CRDTs (Yjs).

## Cómo ejecutar

```bash
npm install
npm run dev
```
