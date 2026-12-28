FROM node:22-alpine AS build
WORKDIR /app
COPY package.json package-lock.json ./
RUN npm ci
COPY . .
RUN npm run build

FROM nginx:1.27-alpine
ENV DEFAULT_UPSTREAM=api:8000 \
    AUTH_UPSTREAM=api:8000 \
    PLANT_UPSTREAM=api:8000 \
    MODULE_REGISTRY_UPSTREAM=api:8000 \
    RBAC_UPSTREAM=api:8000 \
    USER_MANAGEMENT_UPSTREAM=api:8000
COPY proxy_params.conf /etc/nginx/proxy_params.conf
COPY nginx.conf.template /etc/nginx/templates/default.conf.template
COPY --from=build /app/dist /usr/share/nginx/html
EXPOSE 80
