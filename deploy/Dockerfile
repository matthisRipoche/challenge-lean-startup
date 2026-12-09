# Image de production (sortie standalone de Next.js).
# À construire depuis la racine du dépôt : docker build -f deploy/Dockerfile .
# Les exclusions du contexte sont dans Dockerfile.dockerignore, à côté de ce fichier.
# Cibles :
#   - runner (par défaut) : l'appli, lancée avec `node server.js`
#   - migrate : applique les migrations Prisma, rejoue le seed des données de démo, puis s'arrête
#     (lancée avant l'appli au déploiement)

FROM node:24-alpine AS base
WORKDIR /app

# Dépendances complètes (le postinstall génère le client Prisma, d'où le schéma copié avant)
FROM base AS deps
COPY package.json package-lock.json prisma.config.ts ./
COPY prisma ./prisma
RUN npm ci

FROM deps AS builder
COPY . .
ENV NEXT_TELEMETRY_DISABLED=1
RUN npm run build

# Migrations et seed : garde la CLI Prisma et tsx (devDependencies du stage deps), absents de la sortie standalone.
# Le seed ne remplace que les comptes @demo.lucidd.test et l'équipe de démo (voir prisma/seed.ts).
FROM deps AS migrate
COPY src/lib/demo-data.ts src/lib/legal.ts src/lib/stat-templates.ts ./src/lib/
ENV NODE_ENV=production
USER node
CMD ["sh", "-c", "npx prisma migrate deploy && npx tsx prisma/seed.ts"]

FROM base AS runner
ENV NODE_ENV=production \
    NEXT_TELEMETRY_DISABLED=1 \
    PORT=3000 \
    HOSTNAME=0.0.0.0

COPY --from=builder --chown=node:node /app/public ./public
COPY --from=builder --chown=node:node /app/.next/standalone ./
COPY --from=builder --chown=node:node /app/.next/static ./.next/static

USER node
EXPOSE 3000
CMD ["node", "server.js"]
