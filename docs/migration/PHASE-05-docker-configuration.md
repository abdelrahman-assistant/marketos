# Phase 5: Docker Configuration

## 📋 نظرة عامة

هذه المرحلة هي **إكمال إعداد Docker** لبيئة الإنتاج والتطوير. في Phase 1، قمنا بإعداد أساسيات Docker، ولكن الآن بعد أن أصبح لدينا نظام authentication جديد و Prisma schema كامل، نحتاج إلى تحديث إعدادات Docker لتكون جاهزة للإنتاج.

في هذه المرحلة، سنقوم:
- تحديث docker-compose.yml لبيئة الإنتاج
- إنشاء Dockerfile نهائي
- إعداد متغيرات البيئة
- إعداد health checks
- إعداد networking بين containers

## 🎯 الهدف من المرحلة

بنهاية هذه المرحلة، يجب أن يكون:
1. Docker Compose ready لبيئة الإنتاج
2. جميع services تعمل معاً بشكل صحيح
3. جميع متغيرات البيئة مضبوطة
4. health checks تعمل لجميع services
5. networking بين containers يعمل بشكل صحيح

## ✅ Prerequisites

- [ ] Phase 1: Infrastructure Setup مكتملة
- [ ] Phase 2: Prisma Schema مكتملة
- [ ] Phase 3: Replace Supabase Client مكتملة
- [ ] Phase 4: Custom Auth مكتملة
- [ ] جميع ملفات الكود تعمل بدون errors
- [ ] TypeScript check يمر بدون errors
- [ ] backup كامل لقاعدة بيانات Supabase

**التحقق من prerequisites:**
```bash
# التحقق من أن جميع المراحل السابقة مكتملة
npx prisma validate
npx prisma generate
npm run typecheck
npm run build
```

## 📦 المخرجات المتوقعة (Deliverables)

### الملفات الجديدة

| الملف | الغرض |
|-------|--------|
| `.env.example` | ملف مثال لمتغيرات البيئة |
| `docker/entrypoint.sh` | script لبدء التطبيق |

### الملفات المعدلة

| الملف | التعديل |
|-------|---------|
| `docker-compose.yml` | تحديث لإنتاج |
| `docker/Dockerfile` | تحديث لإنتاج |
| `.env.docker` | تحديث بمتغيرات بيئة إنتاج |
| `docker-compose.override.yml` | تحديث لبيئة تطوير |

### الملفات المحذوفة

| الملف | السبب |
|-------|--------|
| لا يوجد | لا يوجد ملفات محذوفة في هذه المرحلة |

## 🔧 خطوات التنفيذ

### الخطوة 5.1: تحديث docker-compose.yml لبيئة الإنتاج

**الوصف:** إنشاء ملف docker-compose.yml نهائي لبيئة الإنتاج.

**الكود:**
```yaml
# docker-compose.yml
version: '3.8'

services:
  # PostgreSQL Database
  db:
    image: postgres:15-alpine
    container_name: marketos-db
    environment:
      POSTGRES_USER: ${POSTGRES_USER:-postgres}
      POSTGRES_PASSWORD: ${POSTGRES_PASSWORD:-postgres}
      POSTGRES_DB: ${POSTGRES_DB:-marketos}
    ports:
      - "${POSTGRES_PORT:-5432}:5432"
    volumes:
      - postgres_data:/var/lib/postgresql/data
    networks:
      - marketos-network
    restart: unless-stopped
    healthcheck:
      test: ["CMD-SHELL", "pg_isready -U ${POSTGRES_USER:-postgres} -d ${POSTGRES_DB:-marketos}"]
      interval: 5s
      timeout: 5s
      retries: 5
      start_period: 10s

  # Application
  app:
    build:
      context: .
      dockerfile: docker/Dockerfile
      args:
        NODE_ENV: production
    container_name: marketos-app
    ports:
      - "${APP_PORT:-3000}:3000"
    environment:
      - NODE_ENV=production
      - DATABASE_URL=postgresql://${POSTGRES_USER:-postgres}:${POSTGRES_PASSWORD:-postgres}@db:5432/${POSTGRES_DB:-marketos}?schema=public
      - JWT_SECRET=${JWT_SECRET:-change-me-in-production}
      - NEXT_PUBLIC_APP_NAME=${APP_NAME:-MarketOS}
      - PORT=3000
      - HOSTNAME=0.0.0.0
    depends_on:
      db:
        condition: service_healthy
    networks:
      - marketos-network
    restart: unless-stopped
    healthcheck:
      test: ["CMD", "wget", "--no-verbose", "--tries=1", "--spider", "http://localhost:3000/api/health"]
      interval: 30s
      timeout: 3s
      retries: 3
      start_period: 10s

  # Prisma Migration Service (for production)
  prisma-migrate:
    image: node:18-alpine
    container_name: marketos-prisma-migrate
    working_dir: /app
    volumes:
      - .:/app
      - /app/node_modules
    environment:
      - DATABASE_URL=postgresql://${POSTGRES_USER:-postgres}:${POSTGRES_PASSWORD:-postgres}@db:5432/${POSTGRES_DB:-marketos}?schema=public
    depends_on:
      db:
        condition: service_healthy
    networks:
      - marketos-network
    command: sh -c "npm install && npx prisma generate && npx prisma migrate deploy"
    profiles:
      - migrate

networks:
  marketos-network:
    driver: bridge

volumes:
  postgres_data:
    driver: local
```

**ملاحظات:**
- يستخدم متغيرات بيئة (environment variables) لتسهيل التخصيص
- service `app`: للتطبيق في بيئة الإنتاج
- service `prisma-migrate`: لتشغيل migrations في بيئة الإنتاج
- healthchecks لجميع services
- profiles للسماح بتشغيل services محددة

### الخطوة 5.2: تحديث docker/Dockerfile لبيئة الإنتاج

**الوصف:** تحديث Dockerfile لبناء image مناسب للإنتاج.

**الكود:**
```dockerfile
# docker/Dockerfile

# Stage 1: Install dependencies
FROM node:18-alpine AS deps

WORKDIR /app

# Install dependencies for building native modules
RUN apk add --no-cache python3 make g++

# Copy package files
COPY package.json package-lock.json* ./

# Install dependencies
RUN npm ci --only=production && \
    npm cache clean --force

# Stage 2: Build the application
FROM node:18-alpine AS builder

WORKDIR /app

# Copy from deps
COPY --from=deps /app/node_modules ./node_modules

# Copy all source files
COPY . .

# Build the Next.js application
RUN npm run build

# Stage 3: Production runtime
FROM node:18-alpine AS runner

WORKDIR /app

# Create non-root user for security
RUN addgroup -g 1001 -S nodejs && \
    adduser -S nodejs -u 1001

# Copy from builder
COPY --from=builder --chown=nodejs:nodejs /app/node_modules ./node_modules
COPY --from=builder --chown=nodejs:nodejs /app/package.json ./
COPY --from=builder --chown=nodejs:nodejs /app/.next ./.next
COPY --from=builder --chown=nodejs:nodejs /app/public ./public
COPY --from=builder --chown=nodejs:nodejs /app/next.config.js ./
COPY --from=builder --chown=nodejs:nodejs /app/tsconfig.json ./
COPY --from=builder --chown=nodejs:nodejs /app/next-env.d.ts ./
COPY --from=builder --chown=nodejs:nodejs /app/prisma ./prisma

# Switch to non-root user
USER nodejs

# Environment variables
ENV NODE_ENV=production
ENV PORT=3000
ENV HOSTNAME=0.0.0.0

# Expose port
EXPOSE 3000

# Health check
HEALTHCHECK --interval=30s --timeout=3s --start-period=5s --retries=3 \
    CMD wget --no-verbose --tries=1 --spider http://localhost:3000/api/health || exit 1

# Start the application
CMD ["npm", "start"]
```

**ملاحظات:**
- multi-stage build لتقليل حجم image
- Stage 1: تثبيت dependencies
- Stage 2: بناء التطبيق
- Stage 3: runtime فقط
- يستخدم user غير root لأمان أفضل
- HEALTHCHECK للتأكد من أن التطبيق يعمل

### الخطوة 5.3: إنشاء docker/entrypoint.sh

**الوصف:** إنشاء script لبدء التطبيق.

**الكود:**
```bash
#!/bin/sh

# docker/entrypoint.sh

set -e

echo "🚀 Starting MarketOS..."

# Wait for database to be ready
echo "🔄 Waiting for database..."
while ! nc -z db 5432; do
  sleep 1
 done
echo "✅ Database is ready!"

# Run Prisma migrations if needed
if [ "$RUN_MIGRATIONS" = "true" ]; then
  echo "🔄 Running Prisma migrations..."
  npx prisma migrate deploy
  echo "✅ Migrations completed!"
fi

# Start the application
echo "🚀 Starting application..."
exec "$@"
```

**ملاحظات:**
- waiting for database قبل بدء التطبيق
- خيار لتشغيل migrations قبل بدء التطبيق
- exec "$@" لنقل control إلى command الرئيسي

**إعطاء صلاحيات التنفيذ:**
```bash
chmod +x docker/entrypoint.sh
```

### الخطوة 5.4: تحديث docker-compose.override.yml لبيئة التطوير

**الوصف:** تحديث ملف override لبيئة التطوير.

**الكود:**
```yaml
# docker-compose.override.yml
version: '3.8'

services:
  # Application for development
  app:
    build:
      context: .
      dockerfile: docker/Dockerfile
    container_name: marketos-app
    ports:
      - "3000:3000"
    environment:
      - NODE_ENV=development
      - DATABASE_URL=postgresql://postgres:postgres@db:5432/marketos?schema=public
      - JWT_SECRET=dev-secret-key-change-in-production
      - NEXT_PUBLIC_APP_NAME=MarketOS
      - HOSTNAME=0.0.0.0
      - RUN_MIGRATIONS=false
    volumes:
      - .:/app
      - /app/node_modules
      - /app/.next
    depends_on:
      db:
        condition: service_healthy
    networks:
      - marketos-network
    restart: unless-stopped
    stdin_open: true
    tty: true
    command: sh -c "npm install && npm run dev"

  # Prisma Studio for development
  prisma-studio:
    image: node:18-alpine
    container_name: marketos-prisma-studio
    working_dir: /app
    volumes:
      - .:/app
      - /app/node_modules
    ports:
      - "5555:5555"
    environment:
      - DATABASE_URL=postgresql://postgres:postgres@db:5432/marketos?schema=public
    depends_on:
      db:
        condition: service_healthy
    networks:
      - marketos-network
    command: sh -c "npm install -g prisma && prisma studio"
    profiles:
      - tools

  # Prisma migration for development
  prisma-migrate:
    image: node:18-alpine
    container_name: marketos-prisma-migrate
    working_dir: /app
    volumes:
      - .:/app
      - /app/node_modules
    environment:
      - DATABASE_URL=postgresql://postgres:postgres@db:5432/marketos?schema=public
    depends_on:
      db:
        condition: service_healthy
    networks:
      - marketos-network
    command: sh -c "npm install && npx prisma generate && npx prisma migrate dev"
    profiles:
      - migrate
```

### الخطوة 5.5: إنشاء .env.example

**الوصف:** إنشاء ملف مثال لمتغيرات البيئة.

**الكود:**
```bash
cat > .env.example << 'EOF'
# Application
NODE_ENV=development
PORT=3000
HOSTNAME=0.0.0.0
NEXT_PUBLIC_APP_NAME=MarketOS

# Database
DATABASE_URL=postgresql://postgres:postgres@localhost:5432/marketos?schema=public

# Authentication
JWT_SECRET=your-super-secret-jwt-key-change-in-production

# PostgreSQL (for Docker)
POSTGRES_USER=postgres
POSTGRES_PASSWORD=postgres
POSTGRES_DB=marketos
POSTGRES_PORT=5432

# Paymob (optional)
PAYMOB_API_KEY=
PAYMOB_HMAC_SECRET=
PAYMOB_INTEGRATION_ID=
PAYMOB_IFRAME_ID=

# Firebase (optional)
NEXT_PUBLIC_FIREBASE_API_KEY=
NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN=
NEXT_PUBLIC_FIREBASE_PROJECT_ID=
NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET=
NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID=
NEXT_PUBLIC_FIREBASE_APP_ID=
NEXT_PUBLIC_FIREBASE_MEASUREMENT_ID=

# Cloudinary (optional)
NEXT_PUBLIC_CLOUDINARY_CLOUD_NAME=
NEXT_PUBLIC_CLOUDINARY_API_KEY=
CLOUDINARY_API_SECRET=
EOF
```

**ملاحظات:**
- هذا الملف هو مثال فقط
- لا يجب وضع قيم حقيقية في هذا الملف
- أضفه إلى .gitignore

### الخطوة 5.6: تحديث .env.docker

**الوصف:** تحديث ملف .env.docker لمتغيرات بيئة Docker.

**الكود:**
```bash
cat > .env.docker << 'EOF'
# Application
NODE_ENV=development
PORT=3000
HOSTNAME=0.0.0.0
NEXT_PUBLIC_APP_NAME=MarketOS

# Database
DATABASE_URL=postgresql://postgres:postgres@db:5432/marketos?schema=public

# Authentication
JWT_SECRET=docker-dev-secret-key-change-in-production

# PostgreSQL
POSTGRES_USER=postgres
POSTGRES_PASSWORD=postgres
POSTGRES_DB=marketos
POSTGRES_PORT=5432
EOF
```

### الخطوة 5.7: تحديث package.json مع scripts جديدة

**الوصف:** إضافة scripts جديدة لـ Docker.

**التعديلات:**
```json
{
  "scripts": {
    "docker:up": "docker-compose up -d",
    "docker:down": "docker-compose down",
    "docker:down:v": "docker-compose down -v",
    "docker:build": "docker-compose build",
    "docker:rebuild": "docker-compose build --no-cache",
    "docker:logs": "docker-compose logs -f",
    "docker:logs:app": "docker-compose logs -f app",
    "docker:logs:db": "docker-compose logs -f db",
    "docker:psql": "docker-compose exec db psql -U postgres -d marketos",
    "docker:bash": "docker-compose exec app sh",
    "docker:bash:db": "docker-compose exec db sh",
    "docker:prisma:studio": "docker-compose --profile tools up -d prisma-studio",
    "docker:prisma:migrate": "docker-compose --profile migrate up prisma-migrate",
    "docker:restart": "docker-compose restart",
    "docker:stop": "docker-compose stop",
    "docker:start": "docker-compose start",
    "docker:pull": "docker-compose pull",
    "docker:exec": "docker-compose exec app sh"
  }
}
```

### الخطوة 5.8: إنشاء API Health Check Endpoint

**الوصف:** إنشاء endpoint للتأكد من أن التطبيق يعمل.

**الكود:**
```typescript
// src/app/api/health/route.ts
import { NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'

export async function GET() {
  try {
    // Check database connection
    await prisma.$queryRaw`SELECT 1`
    
    return NextResponse.json(
      {
        status: 'ok',
        timestamp: new Date().toISOString(),
        database: 'connected',
      },
      { status: 200 }
    )
  } catch (error) {
    return NextResponse.json(
      {
        status: 'error',
        timestamp: new Date().toISOString(),
        database: 'disconnected',
        error: error instanceof Error ? error.message : 'Unknown error',
      },
      { status: 500 }
    )
  }
}
```

**ملاحظات:**
- هذا endpoint يستخدم من قبل healthcheck في Docker
- يتحقق من اتصال قاعدة البيانات
- يعود status 200 إذا كان كل شيء يعمل
- يعود status 500 إذا كان هناك error

## ⚠️ نقاط تحتاج انتباه

| المشكلة | السبب | الحل |
|---------|--------|------|
| **Database not ready** | PostgreSQL يستغرق وقتاً للبدء | استخدام healthcheck و depends_on |
| **Migration not applied** | Migrations لم يتم تطبيقها | تشغيل prisma migrate قبل بدء التطبيق |
| **Port conflicts** | port مستخدم من قبل service آخر | تغيير port في docker-compose.yml |
| **Volume permissions** | صلاحيات غير صحيحة على volumes | استخدام chown أو تغيير user في container |
| **Memory limits** | Docker لا يجد memory كاف | زيادة Docker memory allocation |
| **Build cache issues** | Build cache يسبب مشاكل | استخدام --no-cache |
| **Environment variables missing** | متغيرات بيئة مفقودة | التأكد من أن جميع المتغيرات مضبوطة |

## 🧪 الاختبارات

### Unit Tests

لا يوجد unit tests لهذه المرحلة - إنها إعداد Docker.

### Integration Tests

**اختبار 1: التحقق من Docker Compose configuration**
```bash
# التحقق من syntax
docker-compose config
```

**اختبار 2: التحقق من Dockerfile syntax**
```bash
# باستخدام hadolint
docker run --rm -i hadolint/hadolint < docker/Dockerfile
```

### Manual Verification Steps

- [ ] حاول بناء images:
  ```bash
  docker-compose build
  ```

- [ ] حاول تشغيل containers:
  ```bash
  docker-compose up -d
  ```

- [ ] تحقق من أن جميع containers تعمل:
  ```bash
  docker-compose ps
  ```

- [ ] تحقق من logs:
  ```bash
  docker-compose logs
  ```

- [ ] تحقق من health status:
  ```bash
  docker inspect --format='{{json .State.Health}}' marketos-app
  docker inspect --format='{{json .State.Health}}' marketos-db
  ```

- [ ] تحقق من الاتصال بقاعدة البيانات:
  ```bash
  docker-compose exec db psql -U postgres -d marketos -c "SELECT 1;"
  ```

- [ ] تحقق من health check endpoint:
  ```bash
  curl http://localhost:3000/api/health
  ```

- [ ] تحقق من أن التطبيق يعمل:
  ```bash
  curl http://localhost:3000/
  ```

- [ ] توقف containers:
  ```bash
  docker-compose down
  ```

- [ ] حذف volumes:
  ```bash
  docker-compose down -v
  ```

## ✔️ Definition of Done

- [ ] ملف `docker-compose.yml` محدث لبيئة الإنتاج
- [ ] ملف `docker/Dockerfile` محدث لبيئة الإنتاج
- [ ] ملف `docker/entrypoint.sh` موجود
- [ ] ملف `.env.example` موجود
- [ ] ملف `.env.docker` محدث
- [ ] ملف `docker-compose.override.yml` محدث
- [ ] endpoint `/api/health` يعمل
- [ ] جميع containers يمكن بناؤها
- [ ] جميع containers تعمل بشكل صحيح
- [ ] health checks تعمل لجميع services
- [ ] networking بين containers يعمل
- [ ] جميع scripts في package.json تعمل
- [ ] backup لقاعدة بيانات Supabase لا يزال موجود
- [ ] commit جميع التغييرات في Git

## ⏱️ الوقت المتوقع

| Task | الوقت |
|------|-------|
| تحديث docker-compose.yml | 30 دقيقة |
| تحديث Dockerfile | 30 دقيقة |
| إنشاء entrypoint.sh | 15 دقيقة |
| إنشاء .env.example | 15 دقيقة |
| تحديث .env.docker | 10 دقائق |
| تحديث package.json | 15 دقيقة |
| إنشاء health endpoint | 15 دقيقة |
| الاختبارات والتحقق | 1 ساعة |
| **الإجمالي** | **2-4 ساعات** |

## 🔗 المرحلة التالية

**المرحلة التالية:** [Phase 6: Data Migration](PHASE-06-data-migration.md)

**أول خطوة:** إعداد backup لقاعدة بيانات Supabase

**Prerequisites من هذه المرحلة:**
- Docker Compose ready لبيئة الإنتاج
- جميع services تعمل معاً بشكل صحيح
- جميع متغيرات البيئة مضبوطة
- health checks تعمل لجميع services