# The build context is the repository root; see compose.yaml.
FROM node:26 AS build
WORKDIR /app
COPY package.json package-lock.json ./
RUN npm ci --no-audit --no-fund
COPY . .
RUN npm run build

FROM nginx:alpine
COPY deploy/nginx.conf /etc/nginx/conf.d/default.conf
COPY --from=build /app/build /srv/german
RUN nginx -t
ARG COMMIT=unknown
LABEL org.infernus.german="true" org.opencontainers.image.revision="$COMMIT"
