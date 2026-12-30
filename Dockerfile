FROM node:22-bookworm-slim AS build
WORKDIR /app
COPY package*.json ./
RUN npm ci --no-audit --no-fund
COPY . .
ARG VITE_APP_PROTOCOL=https
ARG VITE_PUBLIC_ORIGIN=https://test-counter.tewpaponwit.com
ARG VITE_API_URL=https://test-counter.tewpaponwit.com/api
ARG VITE_APP_TIMEZONE=Asia/Bangkok
RUN npm run build && node configure-nginx.mjs
FROM nginx:alpine
COPY --from=build /app/default.conf /etc/nginx/conf.d/default.conf
COPY --from=build /app/dist /usr/share/nginx/html
EXPOSE 80
