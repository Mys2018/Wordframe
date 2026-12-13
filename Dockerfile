FROM node:24-alpine

WORKDIR /app

COPY package.json package-lock.json ./
RUN npm ci --omit=dev

COPY server.cjs accounts.cjs accounts-pg.cjs custom-ai.cjs deck.cjs gap-batch.cjs glosses.cjs thinking-ai.cjs ./
COPY dist ./dist
COPY scripts ./scripts

RUN mkdir -p /data && chown node:node /data

USER node
EXPOSE 8084
CMD ["node", "server.cjs"]
