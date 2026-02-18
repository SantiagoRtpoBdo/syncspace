FROM node:20-alpine AS base

WORKDIR /app

# Install dependencies
COPY package.json package-lock.json ./
COPY apps/server/package.json ./apps/server/
COPY packages/shared/package.json ./packages/shared/
COPY packages/typescript-config/ ./packages/typescript-config/

RUN npm ci --workspace=apps/server --workspace=packages/shared --include-workspace-root

# Copy source
COPY packages/shared/ ./packages/shared/
COPY apps/server/ ./apps/server/

EXPOSE 4000

CMD ["npm", "run", "dev", "--workspace=apps/server"]
