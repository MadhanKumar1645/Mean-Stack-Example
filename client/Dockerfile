FROM node:20-alpine AS build

WORKDIR /app
COPY package*.json ./
RUN npm install
COPY . .
# Build production assets (Angular 17 defaults to production build)
RUN npm run build

FROM nginx:alpine
# Use your custom nginx config (listens on 80)
COPY nginx.conf /etc/nginx/nginx.conf
# Serve the built Angular app
COPY --from=build /app/dist/client/browser /usr/share/nginx/html
EXPOSE 80
CMD ["nginx", "-g", "daemon off;"]
