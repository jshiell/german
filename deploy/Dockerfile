# The build context is the repository root; see compose.yaml.
FROM node:26 AS build
WORKDIR /app
COPY package.json package-lock.json ./
RUN npm ci --no-audit --no-fund
COPY . .
RUN npm run build

FROM nginx:alpine
# For the sync service, which compose runs from this same image; see compose.yaml.
RUN apk add --no-cache nodejs
COPY deploy/sync/main.ts deploy/sync/documents.ts /srv/sync/
# The service's volume takes its owner from this directory.
RUN mkdir /srv/progress && chown nginx:nginx /srv/progress
COPY deploy/nginx.conf /etc/nginx/conf.d/default.conf
COPY --from=build /app/build /srv/german
RUN nginx -t
ARG COMMIT=unknown
LABEL org.infernus.german="true" org.opencontainers.image.revision="$COMMIT"
