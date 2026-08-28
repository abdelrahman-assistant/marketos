# Phase 1: Infrastructure Setup

## 📋 نظرة عامة

هذه المرحلة هي **أساس** عملية Migration بأكملها. سنقوم بإعداد البنية التحتية اللازمة لتشغيل PostgreSQL + Prisma في بيئة Docker. بدون هذه المرحلة، لن يكون ممكناً تنفيذ أي من المراحل اللاحقة.

في هذه المرحلة، سننشئ:
- هيكلية مجلدات المشروع الجديدة
- إعدادات Docker الأساسية
- بيئة تطوير محلية لاختبار التغيرات

## 🎯 الهدف من المرحلة

بنهاية هذه المرحلة، يجب أن يكون لديك:
1. هيكلية مجلدات `docker/` و `prisma/` جاهزة
2. Docker و Docker Compose مثبتان ومعملان
3. بيئة تطوير محلية تعمل مع PostgreSQL في container
4. القدرة على تشغيل أوامر Prisma الأساسية

## ✅ Prerequisites

- [ ] Docker مثبت على الجهاز (version 20.10+)
- [ ] Docker Compose مثبت (version 2.0+)
- [ ] Node.js مثبت (version 18+)
- [ ] npm أو yarn مثبت
- [ ] الوصول إلى الإنترنت لتنزيل images
- [ ] صلاحيات admin على الجهاز (لتشغيل containers)
- [ ] backup كامل لقاعدة بيانات Supabase الحالية
- [ ] commit جميع التغييرات الحالية في Git

**التحقق من prerequisites:**
```bash
# التحقق من Docker
docker --version
docker-compose --version

# التحقق من Node.js
node --version
npm --version

# التحقق من المساحة المتاحة
 df -h
```

## 📦 المخرجات المتوقعة (Deliverables)

### الملفات الجديدة

| الملف | الغرض |
|-------|--------|
| `docker/Dockerfile` | ملف بناء container للتطبيق |
| `docker/.dockerignore` | قائمة الملفات التي يجب تجاهلها عند بناء container |
| `docker-compose.yml` | إعدادات Docker Compose لبيئة التطوير |
| `docker-compose.override.yml` | إعدادات إضافية لبيئة التطوير |
| `.env.docker` | متغيرات بيئة خاصة بـ Docker |
| `prisma/.gitignore` | قائمة الملفات التي يجب تجاهلها في مجلد prisma |

### الملفات المعدلة

| الملف | التعديل |
|-------|---------|
| `.gitignore` | إضافة `node_modules/`, `.env`, `.env.local`, `prisma/migrations/` |
| `package.json` | إضافة scripts جديدة لـ Docker و Prisma |

### الملفات المحذوفة

| الملف | السبب |
|-------|--------|
| لا يوجد | لا يوجد ملفات محذوفة في هذه المرحلة |

## 🔧 خطوات التنفيذ

### الخطوة 1.1: إنشاء هيكلية المجلدات

**الوصف:** إنشاء المجلدات اللازمة للمigration.

**الكود:**
```bash
# من جذر المشروع
mkdir -p docker
mkdir -p prisma
mkdir -p docs/migration
```

**ملاحظات:**
- تأكد من أنك في جذر المشروع قبل تشغيل الأوامر
- لا تستخدم `sudo` إلا إذا كان ضرورياً
- تحقق من إنشاء المجلدات:
  ```bash
  ls -la docker prisma docs/migration
  ```

### الخطوة 1.2: إعداد ملف .gitignore

**الوصف:** إضافة ملفات Docker و Prisma إلى .gitignore.

**الكود:**
```bash
# إضافة إلى ملف .gitignore الموجود
cat >> .gitignore << 'EOF'

# Docker
.docker/
.dockerignore
.env.docker

# Prisma
prisma/migrations/
prisma/*.db
prisma/*.db-journal

# Docker Compose
.docker/
EOF
```

**ملاحظات:**
- إذا لم يوجد ملف .gitignore، أنشئه:
  ```bash
  touch .gitignore
  ```
- تحقق من المحتوى:
  ```bash
  cat .gitignore
  ```

### الخطوة 1.3: إنشاء ملف docker/.dockerignore

**الوصف:** تحديد الملفات التي يجب تجاهلها عند بناء Docker image.

**الكود:**
```bash
cat > docker/.dockerignore << 'EOF'
# Dependencies
node_modules/

# Git
.git/
.gitignore

# Environment files
.env*
!.env.example

# Documentation
docs/
*.md

# IDE
.idea/
.vscode/
*.swp
*.swo

# OS
.DS_Store
Thumbs.db

# Logs
*.log
npm-debug.log*

# Test coverage
coverage/

# Build outputs
dist/
build/
.next/

# Prisma
prisma/

# Docker
Dockerfile
docker-compose*.yml
.dockerignore
EOF
```

**ملاحظات:**
- هذا الملف يمنع نقل الملفات غير الضرورية إلى Docker image
- يقلل حجم image ويسرع عملية البناء

### الخطوة 1.4: إنشاء ملف docker/Dockerfile

**الوصف:** إنشاء ملف Dockerfile لبناء container للتطبيق.

**الكود:**
```dockerfile
# Stage 1: Build the application
FROM node:18-alpine AS builder

# Set working directory
WORKDIR /app

# Install dependencies for building native modules
RUN apk add --no-cache python3 make g++

# Copy package files
COPY package.json package-lock.json* ./

# Install dependencies
RUN npm ci --only=production && \
    npm cache clean --force

# Copy all source files
COPY . .

# Build the Next.js application
RUN npm run build

# Stage 2: Production runtime
FROM node:18-alpine AS runner

# Set working directory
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
- يستخدم multi-stage build لتقليل حجم image
- Stage 1: لبناء التطبيق
- Stage 2: للruntime فقط
- يستخدم user غير root لأمان أفضل
- HEALTHCHECK للتأكد من أن التطبيق يعمل

**التحقق:**
```bash
# التحقق من syntax
 docker run --rm -i hadolint/hadolint < docker/Dockerfile
```

### الخطوة 1.5: إنشاء ملف docker-compose.yml

**الوصف:** إنشاء ملف Docker Compose لإدارة بيئة التطوير.

**الكود:**
```yaml
version: '3.8'

services:
  # PostgreSQL Database
  db:
    image: postgres:15-alpine
    container_name: marketos-db
    environment:
      POSTGRES_USER: postgres
      POSTGRES_PASSWORD: postgres
      POSTGRES_DB: marketos
    ports:
      - "5432:5432"
    volumes:
      - postgres_data:/var/lib/postgresql/data
    networks:
      - marketos-network
    restart: unless-stopped
    healthcheck:
      test: ["CMD-SHELL", "pg_isready -U postgres -d marketos"]
      interval: 5s
      timeout: 5s
      retries: 5
      start_period: 10s

  # Prisma Studio (Optional for development)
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
    command: sh -c "npm install -g prisma && prisma studio"
    depends_on:
      db:
        condition: service_healthy
    networks:
      - marketos-network
    profiles:
      - tools

networks:
  marketos-network:
    driver: bridge

volumes:
  postgres_data:
    driver: local
```

**ملاحظات:**
- service `db`: PostgreSQL 15 على Alpine (خفيف)
- service `prisma-studio`: اختياري لتشغيل Prisma Studio
- network مخصص للاتصال بين services
- volume لحفظ بيانات PostgreSQL
- healthcheck للتأكد من أن قاعدة البيانات جاهزة

**التحقق:**
```bash
# التحقق من syntax
 docker-compose config
```

### الخطوة 1.6: إنشاء ملف docker-compose.override.yml

**الوصف:** إعدادات إضافية لبيئة التطوير.

**الكود:**
```yaml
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
    volumes:
      - .:/app
      - /app/node_modules
    depends_on:
      db:
        condition: service_healthy
    networks:
      - marketos-network
    restart: unless-stopped
    stdin_open: true
    tty: true
    command: sh -c "npm install && npm run dev"

  # Prisma migration service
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

**ملاحظات:**
- service `app`: للتطوير مع hot-reload
- service `prisma-migrate`: لتشغيل migrations
- volumes mounted للسماح بتعديل الكود بدون rebuild
- profiles للسماح بتشغيل services محددة

### الخطوة 1.7: إنشاء ملف .env.docker

**الوصف:** متغيرات بيئة خاصة بـ Docker.

**الكود:**
```bash
cat > .env.docker << 'EOF'
# Database
DATABASE_URL=postgresql://postgres:postgres@db:5432/marketos?schema=public

# Authentication
JWT_SECRET=docker-dev-secret-key-change-in-production
NEXTAUTH_SECRET=docker-dev-secret-key-change-in-production

# Application
NODE_ENV=development
NEXT_PUBLIC_APP_NAME=MarketOS
PORT=3000
HOSTNAME=0.0.0.0

# Supabase (for migration only)
NEXT_PUBLIC_SUPABASE_URL=
NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY=
SUPABASE_SERVICE_ROLE_KEY=
EOF
```

**ملاحظات:**
- لا تضف هذا الملف إلى Git
- أضفه إلى .gitignore
- قم بتعديل القيم حسب بيئتك

### الخطوة 1.8: إنشاء ملف prisma/.gitignore

**الوصف:** تجاهل ملفات Prisma غير ضرورية.

**الكود:**
```bash
cat > prisma/.gitignore << 'EOF'
# Prisma migrations
migrations/

# Prisma database files
*.db
*.db-journal

# Prisma studio cache
**/prisma/cache

# Environment variables
.env
EOF
```

### الخطوة 1.9: تحديث package.json

**الوصف:** إضافة scripts جديدة لـ Docker و Prisma.

**الكود:**
```json
{
  "scripts": {
    "dev": "next dev",
    "build": "next build",
    "start": "next start",
    "lint": "eslint",
    "typecheck": "tsc --noEmit",
    "test": "vitest run",
    "deploy": "opennextjs-cloudflare build && opennextjs-cloudflare deploy",
    "preview": "opennextjs-cloudflare build && opennextjs-cloudflare preview",
    "cf:build": "opennextjs-cloudflare build",
    "cf:typegen": "wrangler types --env-interface CloudflareEnv cloudflare-env.d.ts",
    "db:generate": "prisma generate",
    "db:push": "prisma db push",
    "db:migrate": "prisma migrate dev",
    "db:studio": "prisma studio",
    "db:seed": "tsx prisma/seed.ts",
    "db:reset": "prisma migrate reset --force",
    "db:validate": "prisma validate",
    "docker:up": "docker-compose up -d",
    "docker:down": "docker-compose down",
    "docker:build": "docker-compose build",
    "docker:logs": "docker-compose logs -f",
    "docker:logs:app": "docker-compose logs -f app",
    "docker:logs:db": "docker-compose logs -f db",
    "docker:psql": "docker-compose exec db psql -U postgres -d marketos",
    "docker:bash": "docker-compose exec app sh",
    "docker:prisma": "docker-compose --profile migrate up prisma-migrate",
    "docker:studio": "docker-compose --profile tools up -d prisma-studio"
  }
}
```

**ملاحظات:**
- أضف هذه scripts إلى ملف package.json الموجود
- لا تحذف scripts الموجودة
- استخدم `--profile` لتشغيل services محددة

## ⚠️ نقاط تحتاج انتباه

| المشكلة | السبب | الحل |
|---------|--------|------|
| **Docker not running** | Docker daemon غير نشط | `sudo systemctl start docker` |
| **Port 5432 in use** | PostgreSQL محلي يعمل | `sudo systemctl stop postgresql` أو تغيير port في docker-compose.yml |
| **Permission denied on volumes** | صلاحيات غير صحيحة | `sudo chown -R $USER:$USER .` |
| **Node modules missing** | node_modules غير mounted | تأكد من وجود `/app/node_modules` في volumes |
| **Database connection failed** | قاعدة البيانات غير جاهزة | انتظر حتى يتم passing healthcheck |
| **Out of memory** | Docker لا يجد memory كاف | زيادة Docker memory allocation في settings |
| **Build fails** | missing dependencies | `npm install` قبل بناء Docker |

## 🧪 الاختبارات

### Unit Tests

لا يوجد unit tests لهذه المرحلة - إنها إعداد بنية تحتية.

### Integration Tests

**اختبار 1: التحقق من Docker installation**
```bash
# التحقق من Docker
assert docker --version
assert docker-compose --version

# التحقق من القدرة على تشغيل container
assert docker run hello-world
```

**اختبار 2: التحقق من Node.js installation**
```bash
# التحقق من Node.js
assert node --version
assert npm --version
```

### Manual Verification Steps

- [ ] تحقق من إنشاء جميع الملفات:
  ```bash
  ls -la docker/
  ls -la prisma/
  ```

- [ ] تحقق من syntax جميع ملفات Docker:
  ```bash
  docker-compose config
  docker run --rm -i hadolint/hadolint < docker/Dockerfile
  ```

- [ ] حاول بناء Docker image:
  ```bash
  docker-compose build
  ```

- [ ] حاول تشغيل containers:
  ```bash
  docker-compose up -d db
  ```

- [ ] تحقق من أن container يعمل:
  ```bash
  docker ps
  docker-compose ps
  ```

- [ ] تحقق من logs:
  ```bash
  docker-compose logs db
  ```

- [ ] تحقق من الاتصال بقاعدة البيانات:
  ```bash
  docker-compose exec db psql -U postgres -d marketos -c "SELECT 1;"
  ```

- [ ] توقف containers:
  ```bash
  docker-compose down
  ```

## ✔️ Definition of Done

- [ ] جميع الملفات الجديدة قد تم إنشاؤها
- [ ] جميع التعديلات على الملفات الموجودة قد تم تطبيقها
- [ ] Docker و Docker Compose يعملان بشكل صحيح
- [ ] يمكن بناء Docker image بدون errors
- [ ] يمكن تشغيل PostgreSQL container بنجاح
- [ ] يمكن الاتصال بقاعدة البيانات من داخل container
- [ ] جميع أوامر التحقق تمر بنجاح
- [ ] جميع scripts في package.json تعمل
- [ ] backup لقاعدة بيانات Supabase موجود
- [ ] commit جميع التغييرات في Git

## ⏱️ الوقت المتوقع

| Task | الوقت |
|------|-------|
| إنشاء هيكلية المجلدات | 15 دقيقة |
| إعداد ملفات .gitignore | 15 دقيقة |
| إنشاء Dockerfile | 30 دقيقة |
| إنشاء docker-compose.yml | 30 دقيقة |
| إنشاء docker-compose.override.yml | 20 دقيقة |
| إنشاء ملفات البيئة | 15 دقيقة |
| تحديث package.json | 15 دقيقة |
| الاختبارات والتحقق | 30 دقيقة |
| **الإجمالي** | **2-4 ساعة** |

## 🔗 المرحلة التالية

**المرحلة التالية:** [Phase 2: Prisma Schema](PHASE-02-prisma-schema.md)

**أول خطوة:** إنشاء ملف `prisma/schema.prisma` مع جميع models اللازمة

**Prerequisites من هذه المرحلة:**
- Docker و Docker Compose يعملان
- PostgreSQL container يعمل
- القدرة على الاتصال بقاعدة البيانات
- جميع ملفات البنية التحتية موجودة