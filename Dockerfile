# The frontend as a static site behind nginx, for running the whole demo
# locally (docker-compose.demo.yml in the API repo). The live demo itself is
# served by GitHub Pages, not from this image.
#
#   docker build --build-arg VITE_API_URL=http://localhost:18100 -t bs-demo-web .

FROM node:26.15.0-alpine AS build
WORKDIR /app
COPY package.json package-lock.json ./
RUN npm ci --no-audit --no-fund
COPY . .
# The API's address is built into the bundle and its Content-Security-Policy.
ARG VITE_API_URL
RUN test -n "$VITE_API_URL" || (echo "VITE_API_URL build argument is required" >&2; exit 1)
ENV VITE_API_URL=$VITE_API_URL
RUN npm run build

FROM nginx:1.30.9-alpine
COPY docker/nginx.conf /etc/nginx/conf.d/default.conf
COPY --from=build /app/dist /usr/share/nginx/html
EXPOSE 8080
