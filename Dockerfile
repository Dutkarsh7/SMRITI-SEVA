# Stage 1: Build the Vite React TypeScript production bundle
FROM node:22-alpine AS builder

WORKDIR /app

# Install dependencies cleanly using the lockfile (no API keys or .env needed)
COPY package.json package-lock.json ./
RUN npm ci

# Copy application source and TypeScript/Vite configuration
COPY index.html tsconfig.json vite.config.ts ./
COPY src ./src

# Run the repository's actual production build script (tsc -b && vite build)
RUN npm run build

# Stage 2: Serve static assets using lightweight Nginx with SPA routing
FROM nginx:1.27-alpine AS runner

COPY nginx.conf /etc/nginx/conf.d/default.conf
COPY --from=builder /app/dist /usr/share/nginx/html

EXPOSE 80

CMD ["nginx", "-g", "daemon off;"]
