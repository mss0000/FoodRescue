# TODO: multi-stage build (build then serve with nginx — see infra/nginx/nginx.conf) before deploying
FROM node:20-alpine
WORKDIR /app
COPY package.json ./
RUN npm install
COPY . .
RUN npm run build
CMD ["npm", "run", "preview"]
