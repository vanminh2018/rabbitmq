FROM node:24-alpine AS builder
WORKDIR /app
COPY package*.json ./
RUN npm install --omit=dev && npm cache clean --force


FROM node:24-alpine
WORKDIR /app
USER node
COPY --from=builder /app/node_modules ./node_modules
COPY . .
ENV PORT=3000
EXPOSE 3000
CMD ["node", "server.js"]
