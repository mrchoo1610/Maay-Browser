FROM node:24-alpine
WORKDIR /app
COPY server/ ./server/
COPY public/ ./public/
USER node
ENV HOST=0.0.0.0
CMD ["node","server/server.mjs"]
