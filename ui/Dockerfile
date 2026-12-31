FROM node:22-alpine

WORKDIR /app

COPY package.json package-lock.json ./
RUN npm ci

COPY . .
RUN npm run build

# The evaluation API is the `api` service in docker-compose.yml (port 8000 inside the network).
ENV API_PROXY_TARGET=http://api:8000
EXPOSE 18042

CMD ["npx", "vite", "preview", "--host", "0.0.0.0", "--port", "18042"]
