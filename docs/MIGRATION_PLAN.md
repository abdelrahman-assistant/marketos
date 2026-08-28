# 🚀 Migration Plan: Supabase → PostgreSQL + Prisma + Docker

## 📋 Overview

This document outlines the comprehensive plan to migrate MarketOS from **Supabase** (Authentication + Database) to **PostgreSQL with Prisma ORM** running in **Docker containers**.

---

## 🔍 Current State Analysis

### Supabase Usage in MarketOS

| Component | Usage | Status |
|---------|-------|--------|
| **Supabase Auth** | User authentication (signup, login, password reset, sessions) | ✅ Used |
| **Supabase Database** | 50+ tables (PostgreSQL backend) | ✅ Used |
| **Supabase Storage** | File storage | ❌ Not used (Cloudinary is used) |
| **Supabase Realtime** | Live updates | ❌ Not used |
| **@supabase/supabase-js** | Client library | ✅ Used |
| **@supabase/ssr** | Server-side rendering support | ✅ Used |

### Key Supabase Tables Identified

#### Core Tables
- `profiles` - User profiles with metadata
- `workspaces` - Workspace information
- `workspace_members` - Workspace membership and roles

#### Content & Strategy Tables
- `content` - Content library items
- `strategy` - Strategy documents
- `strategy_templates` - Pre-built strategy templates
- `strategy_comments` - Comments on strategies
- `strategy_shares` - Shared strategy links
- `strategy_versions` - Strategy version history

#### Planning & Calendar Tables
- `planning_documents` - Planning documents
- `planning_items` - Individual planning items
- `planning_shares` - Shared planning links
- `calendar_events` - Calendar events

#### Subscription & Billing Tables
- `subscriptions` - User subscription plans
- `payments` - Payment records
- `subscription_events` - Subscription change history
- `plans` - Available pricing plans

#### Media & Assets
- `media` - Media library items

#### SWOT Analysis
- `swot_cards` - SWOT analysis cards
- `swot_boards` - SWOT boards

#### Admin & System Tables
- `system_settings` - Application configuration
- `admin_audit_log` - Admin action audit trail
- `admin_user_notes` - Admin notes on users

#### Social & Integration Tables
- `connected_accounts` - Social media integrations (X, Meta, TikTok)
- `fcm_tokens` - Firebase Cloud Messaging tokens
- `publish_logs` - Publishing history and logs

#### Task & Campaign Management
- `tasks` - User tasks
- `campaigns` - Marketing campaigns
- `leads` - Lead tracking
- `referrals` - Referral program data

#### Other Tables
- `ai_usage_logs` - AI feature usage tracking
- `shared_links` - Shared content links
- `referrals` - Referral tracking

---

## 🎯 Migration Goals

1. **Replace Supabase Auth** with custom authentication using PostgreSQL + bcrypt
2. **Replace Supabase Client** with Prisma ORM for all database operations
3. **Containerize the application** using Docker with PostgreSQL
4. **Maintain all existing functionality** without breaking changes
5. **Improve type safety** with Prisma's generated types

---

## 📦 Phase 1: Infrastructure Setup

### Step 1.1: Create Docker Configuration

#### Files to Create:
- `docker/Dockerfile` - Application container
- `docker/Dockerfile.db` - Database initialization (optional)
- `docker-compose.yml` - Multi-container orchestration
- `docker-compose.override.yml` - Development overrides
- `.env.docker` - Docker-specific environment variables

#### Docker Architecture:
```
┌─────────────────────────────────────────────────────┐
│                    Docker Network                        │
├─────────────────────────────────────────────────────┤
│  ┌──────────────┐    ┌──────────────┐    ┌─────────┐ │
│  │   Next.js    │───▶│  PostgreSQL  │    │  Redis  │ │
│  │   App        │    │  (Primary)   │    │ (Cache) │ │
│  └──────────────┘    └──────────────┘    └─────────┘ │
│       ▲                                                  │
│       │                                                  │
│  ┌──────────────┐                                       │
│  │   Prisma     │                                       │
│  │   Studio     │                                       │
│  └──────────────┘                                       │
└─────────────────────────────────────────────────────┘
```

### Step 1.2: Initialize Prisma

#### Files to Create:
- `prisma/schema.prisma` - Database schema definition
- `prisma/seed.ts` - Database seeding script
- `prisma/migrations/` - Migration history

#### Prisma Schema Structure:
```
prisma/
├── schema.prisma          # Main schema file
├── seed.ts               # Database seeding
└── migrations/           # Generated migrations
    └── ...
```

---

## 🔧 Phase 2: Database Schema Migration

### Step 2.1: Create Prisma Schema

The Prisma schema will include:

1. **User Model** (replaces Supabase Auth + profiles)
2. **Session Model** (custom session management)
3. **Workspace Models** (workspaces, workspace_members)
4. **Content Models** (content, media, etc.)
5. **Strategy Models** (strategy, strategy_templates, etc.)
6. **Subscription Models** (subscriptions, payments, plans)
7. **All other existing tables**

### Step 2.2: Key Schema Decisions

#### User Authentication Model
```prisma
model User {
  id            String    @id @default(cuid())
  email         String    @unique
  passwordHash  String?
  displayName   String?
  avatarUrl     String?
  isAdmin       Boolean   @default(false)
  emailVerified Boolean   @default(false)
  createdAt     DateTime  @default(now())
  updatedAt     DateTime  @updatedAt
  lastLoginAt   DateTime?
  
  // Relations
  sessions      Session[]
  workspaces    Workspace[]  @relation("WorkspaceOwner")
  memberships   WorkspaceMember[]
  profiles      Profile?
  
  @@map("users")
}

model Session {
  id        String   @id @default(cuid())
  userId    String
  user      User     @relation(fields: [userId], references: [id], onDelete: Cascade)
  token     String   @unique
  expiresAt DateTime
  createdAt DateTime @default(now())
  
  @@map("sessions")
}
```

#### Workspace Model
```prisma
model Workspace {
  id          String    @id @default(cuid())
  name        String
  ownerId     String
  owner       User     @relation("WorkspaceOwner", fields: [ownerId], references: [id])
  createdAt   DateTime  @default(now())
  updatedAt   DateTime  @updatedAt
  deletedAt   DateTime?
  
  // Relations
  members     WorkspaceMember[]
  content     Content[]
  strategies  Strategy[]
  
  @@map("workspaces")
}

model WorkspaceMember {
  id            String   @id @default(cuid())
  workspaceId   String
  workspace    Workspace @relation(fields: [workspaceId], references: [id], onDelete: Cascade)
  userId       String?
  user         User?    @relation(fields: [userId], references: [id])
  email        String?
  role         String   // admin, manager, employee
  invitedBy    String?
  inviteToken  String?
  invitedAt    DateTime @default(now())
  acceptedAt   DateTime?
  
  @@unique([workspaceId, userId])
  @@map("workspace_members")
}
```

### Step 2.3: Complete Table Mapping

All 50+ Supabase tables will be mapped to Prisma models with:
- Proper relationships
- Indexes for performance
- Default values
- Timestamps

---

## 🔄 Phase 3: Replace Supabase Client with Prisma

### Step 3.1: Create Prisma Client Instance

**File:** `src/lib/prisma.ts`

```typescript
import { PrismaClient } from '@prisma/client'

const globalForPrisma = globalThis as unknown as {
  prisma: PrismaClient | undefined
}

export const prisma = globalForPrisma.prisma ?? new PrismaClient({
  log: process.env.NODE_ENV === 'development' ? ['query', 'error', 'warn'] : ['error'],
})

if (process.env.NODE_ENV !== 'production') globalForPrisma.prisma = prisma

export default prisma
```

### Step 3.2: Replace Supabase Imports

**Before:**
```typescript
import { createClient } from '@/lib/supabase/server'
const supabase = createClient(cookieStore)
const { data: user } = await supabase.auth.getUser()
```

**After:**
```typescript
import { prisma } from '@/lib/prisma'
// For user session, use custom auth
const user = await getCurrentUser()
```

### Step 3.3: Update All Data Access Layers

Files to update:
- `src/lib/actions/*.ts` - All action files (20+ files)
- `src/lib/supabase/*.ts` - Remove or replace
- `src/middleware.ts` - Update auth logic
- All API routes using Supabase

---

## 🔐 Phase 4: Custom Authentication System

### Step 4.1: Create Auth Utilities

**File:** `src/lib/auth.ts`

```typescript
import { prisma } from './prisma'
import bcrypt from 'bcryptjs'
import crypto from 'crypto'
import jwt from 'jsonwebtoken'

// Configuration
const JWT_SECRET = process.env.JWT_SECRET || 'change-me-in-production'
const JWT_EXPIRES_IN = '7d'
const PASSWORD_SALT_ROUNDS = 12

// Session management
export async function createSession(userId: string): Promise<string> {
  const token = crypto.randomUUID()
  const expiresAt = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000)
  
  await prisma.session.create({
    data: {
      userId,
      token,
      expiresAt,
    },
  })
  
  return token
}

export async function validateSession(token: string) {
  const session = await prisma.session.findUnique({
    where: { token },
    include: { user: true },
  })
  
  if (!session || session.expiresAt < new Date()) {
    return null
  }
  
  return session.user
}

export async function deleteSession(token: string) {
  await prisma.session.deleteMany({
    where: { token },
  })
}

// User management
export async function createUser(email: string, password: string, metadata: Record<string, any> = {}) {
  const passwordHash = await bcrypt.hash(password, PASSWORD_SALT_ROUNDS)
  
  return prisma.user.create({
    data: {
      email,
      passwordHash,
      displayName: metadata.displayName || email.split('@')[0],
      isAdmin: metadata.isAdmin || false,
    },
  })
}

export async function verifyPassword(password: string, hash: string) {
  return bcrypt.compare(password, hash)
}

// JWT for API authentication
export function generateJWT(userId: string) {
  return jwt.sign({ userId }, JWT_SECRET, { expiresIn: JWT_EXPIRES_IN })
}

export function verifyJWT(token: string) {
  try {
    return jwt.verify(token, JWT_SECRET) as { userId: string }
  } catch {
    return null
  }
}
```

### Step 4.2: Update Auth Actions

**File:** `src/lib/actions/auth.ts` (updated)

Replace Supabase auth methods with custom implementations:
- `signup()` - Create user + session
- `login()` - Verify credentials + create session
- `signout()` - Delete session
- `resetPassword()` - Update password hash
- `updatePassword()` - Update password hash

---

## 📁 Phase 5: File Structure Changes

### New Files to Create:
```
MarketOS/
├── prisma/
│   ├── schema.prisma          # Prisma schema
│   ├── seed.ts               # Database seeding
│   └── migrations/           # Generated migrations
│
├── docker/
│   ├── Dockerfile            # App container
│   └── entrypoint.sh         # Entrypoint script
│
├── docker-compose.yml        # Docker Compose config
├── docker-compose.override.yml
│
├── src/
│   ├── lib/
│   │   ├── prisma.ts         # Prisma client singleton
│   │   ├── auth.ts           # Custom auth utilities
│   │   └── ...
│   │
│   └── ...
│
├── .env.docker               # Docker environment
├── .env.local                # Local development
└── ...
```

### Files to Remove:
- `src/lib/supabase/` - Entire directory
- Remove `@supabase/supabase-js` and `@supabase/ssr` from package.json

### Files to Update:
- `package.json` - Add Prisma dependencies
- `src/middleware.ts` - Update auth logic
- All files importing from `@/lib/supabase/*`
- All files using `supabase.from()` or `supabase.auth.*`

---

## 📦 Phase 6: Package.json Updates

### Add Dependencies:
```json
{
  "dependencies": {
    "@prisma/client": "^5.7.0",
    "bcryptjs": "^2.4.3",
    "jsonwebtoken": "^9.0.2",
    "jose": "^5.1.3"
  },
  "devDependencies": {
    "prisma": "^5.7.0"
  }
}
```

### Add Scripts:
```json
{
  "scripts": {
    "db:generate": "prisma generate",
    "db:push": "prisma db push",
    "db:migrate": "prisma migrate dev",
    "db:studio": "prisma studio",
    "db:seed": "tsx prisma/seed.ts",
    "db:reset": "prisma migrate reset --force",
    "docker:up": "docker-compose up -d",
    "docker:down": "docker-compose down",
    "docker:build": "docker-compose build",
    "docker:logs": "docker-compose logs -f"
  }
}
```

---

## 🐳 Phase 7: Docker Configuration

### docker-compose.yml
```yaml
version: '3.8'

services:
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
      - JWT_SECRET=super-secret-key-change-in-production
    volumes:
      - .:/app
      - /app/node_modules
    depends_on:
      - db
    networks:
      - marketos-network
    restart: unless-stopped

  db:
    image: postgres:15-alpine
    container_name: marketos-db
    environment:
      - POSTGRES_USER=postgres
      - POSTGRES_PASSWORD=postgres
      - POSTGRES_DB=marketos
    ports:
      - "5432:5432"
    volumes:
      - postgres_data:/var/lib/postgresql/data
    networks:
      - marketos-network
    restart: unless-stopped
    healthcheck:
      test: ["CMD-SHELL", "pg_isready -U postgres"]
      interval: 5s
      timeout: 5s
      retries: 5

  prisma:
    image: node:18-alpine
    container_name: marketos-prisma
    working_dir: /app
    volumes:
      - .:/app
    command: sh -c "npm install && npx prisma generate && npx prisma migrate dev && npx prisma db seed"
    environment:
      - DATABASE_URL=postgresql://postgres:postgres@db:5432/marketos?schema=public
    depends_on:
      db:
        condition: service_healthy
    networks:
      - marketos-network

volumes:
  postgres_data:

networks:
  marketos-network:
    driver: bridge
```

### docker/Dockerfile
```dockerfile
# Stage 1: Build
FROM node:18-alpine AS builder

WORKDIR /app

# Copy package files
COPY package.json package-lock.json* ./

# Install dependencies
RUN npm ci

# Copy source files
COPY . .

# Build the application
RUN npm run build

# Stage 2: Runtime
FROM node:18-alpine AS runner

WORKDIR /app

# Copy from builder
COPY --from=builder /app/node_modules ./node_modules
COPY --from=builder /app/package.json ./
COPY --from=builder /app/.next ./.next
COPY --from=builder /app/public ./public
COPY --from=builder /app/next.config.js ./
COPY --from=builder /app/tsconfig.json ./

# Environment variables
ENV NODE_ENV=production
ENV PORT=3000

# Expose port
EXPOSE 3000

# Health check
HEALTHCHECK --interval=30s --timeout=3s --start-period=5s --retries=3 \
  CMD wget --no-verbose --tries=1 --spider http://localhost:3000/api/health || exit 1

# Start the application
CMD ["npm", "start"]
```

---

## 🔄 Phase 8: Data Migration Strategy

### Option A: Direct Database Dump (Recommended)

1. **Export from Supabase:**
   ```bash
   # Use Supabase CLI or pg_dump
   pg_dump -h your-supabase-url -U postgres -d postgres -n public > supabase_dump.sql
   ```

2. **Import to Docker PostgreSQL:**
   ```bash
   # Copy dump to container
   docker cp supabase_dump.sql marketos-db:/tmp/dump.sql
   
   # Import
   docker exec -it marketos-db psql -U postgres -d marketos -f /tmp/dump.sql
   ```

3. **Apply Prisma Migrations:**
   ```bash
   npx prisma migrate dev --name init
   npx prisma db seed
   ```

### Option B: Manual Data Migration

Create migration scripts to:
1. Export data from Supabase using the client
2. Transform data to match Prisma schema
3. Import into PostgreSQL

---

## 🧪 Phase 9: Testing Strategy

### Unit Tests
- Test custom auth functions
- Test Prisma queries
- Test data relationships

### Integration Tests
- Test user signup/login flow
- Test workspace creation
- Test content CRUD operations
- Test subscription management

### End-to-End Tests
- Test complete user journeys
- Test admin functionality
- Test API endpoints

---

## 📅 Timeline & Milestones

| Phase | Task | Estimated Time | Status |
|-------|------|---------------|--------|
| 1 | Infrastructure Setup | 2-4 hours | ⏳ Pending |
| 2 | Prisma Schema Creation | 4-6 hours | ⏳ Pending |
| 3 | Replace Supabase Client | 8-12 hours | ⏳ Pending |
| 4 | Custom Auth Implementation | 4-6 hours | ⏳ Pending |
| 5 | Update All Data Access | 12-16 hours | ⏳ Pending |
| 6 | Docker Configuration | 2-4 hours | ⏳ Pending |
| 7 | Data Migration | 2-4 hours | ⏳ Pending |
| 8 | Testing & Bug Fixes | 8-12 hours | ⏳ Pending |
| **Total** | **All Phases** | **42-64 hours** | ⏳ Pending |

---

## ⚠️ Risks & Mitigations

| Risk | Impact | Mitigation |
|------|--------|------------|
| **Data Loss** | High | Backup Supabase before migration |
| **Downtime** | Medium | Perform migration during low-traffic periods |
| **Breaking Changes** | High | Comprehensive testing before deployment |
| **Performance Issues** | Medium | Optimize Prisma queries, add indexes |
| **Auth Compatibility** | High | Ensure all auth flows work with custom implementation |

---

## ✅ Success Criteria

- [ ] All Supabase dependencies removed from package.json
- [ ] All `supabase.from()` calls replaced with Prisma queries
- [ ] All `supabase.auth.*` calls replaced with custom auth
- [ ] Docker containers run successfully
- [ ] All existing functionality works
- [ ] All tests pass
- [ ] Data successfully migrated

---

## 📚 Resources

- [Prisma Documentation](https://www.prisma.io/docs)
- [Docker Documentation](https://docs.docker.com/)
- [PostgreSQL Documentation](https://www.postgresql.org/docs/)
- [bcrypt.js Documentation](https://github.com/dcodeIO/bcrypt.js)
- [jsonwebtoken Documentation](https://github.com/auth0/node-jsonwebtoken)

---

## 🔧 Next Steps

1. **Review this plan** and provide feedback
2. **Approve the approach** or suggest modifications
3. **Begin implementation** starting with Phase 1
4. **Track progress** using the todo list

---

*Document created: Thu Aug 27 2026*
*Last updated: Thu Aug 27 2026*