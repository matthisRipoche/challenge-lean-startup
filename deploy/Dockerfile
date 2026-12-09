# Image de production (sortie standalone de Next.js).
# À construire depuis la racine du dépôt : docker build -f deploy/Dockerfile .
# Les exclusions du contexte sont dans Dockerfile.dockerignore, à côté de ce fichier.
# Cibles :
#   - runner (par défaut) : l'appli, lancée avec `node server.js`
#   - migrate : applique les migrations Prisma, puis s'arrête
#     (lancée avant l'appli au déploiement)

FROM node:24-alpine AS base
WORKDIR /app

# Dépendances complètes (le postinstall génère le client Prisma, d'où le schéma copié avant)
FROM base AS deps
COPY package.json package-lock.json prisma.config.ts ./
COPY prisma ./prisma
# Sans le cache npm : il alourdit l'image « migrate » sur le disque du VPS.
RUN npm ci && npm cache clean --force

FROM deps AS builder
COPY . .
ENV NEXT_TELEMETRY_DISABLED=1
RUN npm run build

# Migrations : garde la CLI Prisma (devDependencies du stage deps), absente de la sortie standalone.
# Pas de seed en production : l'équipe fictive reste réservée au développement local (npm run db:seed).
FROM deps AS migrate
ENV NODE_ENV=production
USER node
CMD ["npx", "prisma", "migrate", "deploy"]

FROM base AS runner
ENV NODE_ENV=production \
    NEXT_TELEMETRY_DISABLED=1 \
    PORT=3000 \
    HOSTNAME=0.0.0.0

COPY --from=builder --chown=node:node /app/public ./public
COPY --from=builder --chown=node:node /app/.next/standalone ./
COPY --from=builder --chown=node:node /app/.next/static ./.next/static

# Dossier du pilote de stockage local : un volume nommé monté dessus en reprend les droits.
RUN mkdir -p /data/fichiers && chown node:node /data/fichiers

USER node
EXPOSE 3000
CMD ["node", "server.js"]
