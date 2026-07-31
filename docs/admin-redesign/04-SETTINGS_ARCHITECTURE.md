# Settings Architecture

## Philosophy

**Settings is the Operating System of MarketOS.**

After production deployment, the founder should **NEVER** modify code to change:
- Payment providers (Paymob, Stripe, Lemon Squeezy, Paddle)
- AI providers (OpenAI, Claude, Gemini, DeepSeek, NaraRouter, OpenRouter)
- Storage providers (Cloudinary, AWS S3, Cloudflare R2, Tencent COS, Supabase Storage)
- Social APIs (Meta, TikTok, LinkedIn, X, Pinterest, YouTube)
- Email providers (Resend, SMTP, Mailgun)
- Monitoring tools (Sentry, PostHog)
- Analytics (Google Analytics, Meta Pixel)

**Priority Order:**
1. Database Settings (primary source of truth)
2. Encrypted Secrets (for sensitive values)
3. Environment Variables (fallback only)
4. Error (if not found anywhere)

---

## Architecture Overview

```
Settings
├── General
│   ├── Platform Name
│   ├── Support Email
│   ├── Default Language
│   ├── Timezone
│   └── Date Format
├── Platform
│   ├── Max Workspaces per User
│   ├── Default Plan ID
│   ├── Trial Days (default)
│   ├── Content Limits
│   │   ├── Max Posts per Workspace
│   │   ├── Max AI Generations per Month
│   │   └── Max Storage per Workspace
│   └── Feature Defaults
│       ├── Publishing Enabled
│       ├── AI Enabled
│       └── Analytics Enabled
├── Branding
│   ├── Logo URL
│   ├── Favicon URL
│   ├── Primary Color (hex)
│   ├── Secondary Color (hex)
│   ├── Accent Color (hex)
│   ├── Font Family
│   └── Theme (Light/Dark/Auto)
├── Integrations          ← UNIVERSAL PROVIDER ARCHITECTURE
│   ├── Payments
│   │   ├── Provider (Paymob/Stripe/Lemon Squeezy/Paddle/None)
│   │   ├── Configuration (provider-specific fields)
│   │   ├── Credentials (encrypted)
│   │   ├── Enabled (boolean)
│   │   ├── Test Mode (boolean)
│   │   └── Health Check
│   ├── AI Providers
│   │   ├── Primary Provider (OpenAI/Claude/Gemini/DeepSeek/NaraRouter/OpenRouter/None)
│   │   ├── Fallback Providers (ordered list)
│   │   ├── Configuration (per provider)
│   │   ├── Credentials (encrypted, per provider)
│   │   ├── Enabled (per provider)
│   │   ├── Rate Limits (per provider)
│   │   └── Model Mapping
│   ├── Storage
│   │   ├── Provider (Cloudinary/AWS S3/Cloudflare R2/Tencent COS/Supabase Storage/None)
│   │   ├── Configuration (provider-specific fields)
│   │   ├── Credentials (encrypted)
│   │   ├── Enabled (boolean)
│   │   └── Health Check
│   ├── Social APIs
│   │   ├── Meta (Facebook/Instagram)
│   │   │   ├── Enabled
│   │   │   ├── App ID
│   │   │   ├── App Secret (encrypted)
│   │   │   ├── Access Token (encrypted)
│   │   │   └── Permissions
│   │   ├── TikTok
│   │   │   ├── Enabled
│   │   │   ├── Client ID
│   │   │   └── Client Secret (encrypted)
│   │   ├── LinkedIn
│   │   │   ├── Enabled
│   │   │   ├── Client ID
│   │   │   └── Client Secret (encrypted)
│   │   ├── X (Twitter)
│   │   │   ├── Enabled
│   │   │   ├── API Key (encrypted)
│   │   │   └── API Secret (encrypted)
│   │   ├── Pinterest
│   │   │   ├── Enabled
│   │   │   ├── App ID
│   │   │   └── App Secret (encrypted)
│   │   └── YouTube
│   │       ├── Enabled
│   │       └── API Key (encrypted)
│   ├── Email
│   │   ├── Provider (Resend/SMTP/Mailgun/None)
│   │   ├── Configuration (provider-specific)
│   │   ├── Credentials (encrypted)
│   │   ├── From Email
│   │   ├── From Name
│   │   ├── Reply To
│   │   └── Enabled
│   └── Analytics
│       ├── Google Analytics
│       │   ├── Enabled
│       │   └── Measurement ID
│       ├── Meta Pixel
│       │   ├── Enabled
│       │   └── Pixel ID
│       └── Custom Scripts
│           └── Head Scripts (array of script tags)
├── Monitoring
│   ├── Sentry
│   │   ├── Enabled
│   │   ├── DSN (encrypted)
│   │   └── Environment
│   ├── PostHog
│   │   ├── Enabled
│   │   ├── API Key (encrypted)
│   │   └── Instance URL
│   └── Logging
│       ├── Level (debug/info/warn/error)
│       ├── Audit Logs Enabled
│       └── Retention Days
├── Security
│   ├── Authentication
│   │   ├── Session Timeout (minutes)
│   │   ├── Remember Me Enabled
│   │   └── Social Login Enabled
│   ├── Password Policy
│   │   ├── Min Length
│   │   ├── Require Uppercase
│   │   ├── Require Lowercase
│   │   ├── Require Numbers
│   │   ├── Require Special Chars
│   │   └── Max Attempts
│   ├── 2FA
│   │   ├── Enabled
│   │   ├── Required for Admins
│   │   └── Methods (TOTP/SMS)
│   ├── Access Control
│   │   ├── IP Allowlist (array)
│   │   ├── IP Blocklist (array)
│   │   └── Rate Limiting
│   │       ├── Requests per Minute
│   │       └── Burst Limit
│   └── Data
│       ├── Encryption Key (encrypted, auto-generated)
│       ├── Backup Enabled
│       └── GDPR Compliance
├── Feature Flags          ← Moved from standalone page
│   ├── List of all flags
│   │   ├── Key (unique identifier)
│   │   ├── Description
│   │   ├── Value (boolean)
│   │   ├── Default Value
│   │   └── Created At
│   └── Bulk Operations
│       ├── Enable All
│       ├── Disable All
│       └── Reset to Defaults
├── Backups
│   ├── Enabled
│   ├── Provider (AWS S3/Cloudflare R2/Supabase Storage)
│   ├── Schedule (daily/weekly/monthly)
│   ├── Retention (days)
│   ├── Encrypted
│   └── Last Backup
│       ├── Status
│       ├── Size
│       ├── Duration
│       └── Timestamp
└── Danger Zone
    ├── Reset Platform Data
    │   ├── Description
    │   └── Requires re-authentication + confirmation
    ├── Delete All Content
    │   ├── Description
    │   └── Requires re-authentication + confirmation
    ├── Delete All Users
    │   ├── Description
    │   └── Requires re-authentication + confirmation
    └── Self-Destruct
        ├── Description
        └── Requires re-authentication + 24-hour delay
```

---

## Database Schema

### 1. `system_settings` Table

Stores non-sensitive configuration values.

```sql
CREATE TABLE public.system_settings (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  key text NOT NULL UNIQUE,
  value jsonb NOT NULL,
  description text,
  category text NOT NULL,  -- 'general', 'platform', 'branding', 'monitoring', 'security'
  is_encrypted boolean DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX idx_system_settings_key ON public.system_settings(key);
CREATE INDEX idx_system_settings_category ON public.system_settings(category);
```

### 2. `encrypted_secrets` Table

Stores sensitive values with encryption.

```sql
CREATE TABLE public.encrypted_secrets (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  key text NOT NULL UNIQUE,
  value text NOT NULL,  -- Encrypted with pgcrypto
  category text NOT NULL,
  provider text,  -- 'paymob', 'openai', 'cloudinary', etc.
  description text,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

-- Enable pgcrypto extension for encryption
CREATE EXTENSION IF NOT EXISTS pgcrypto;

CREATE INDEX idx_encrypted_secrets_key ON public.encrypted_secrets(key);
CREATE INDEX idx_encrypted_secrets_category ON public.encrypted_secrets(category);
CREATE INDEX idx_encrypted_secrets_provider ON public.encrypted_secrets(provider);
```

### 3. `integration_providers` Table

Stores provider configurations with type safety.

```sql
CREATE TYPE provider_type AS ENUM (
  'payments',
  'ai',
  'storage',
  'social',
  'email',
  'analytics',
  'monitoring'
);

CREATE TABLE public.integration_providers (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  type provider_type NOT NULL,
  provider_name text NOT NULL,  -- 'paymob', 'stripe', 'openai', 'cloudinary', etc.
  display_name text NOT NULL,
  description text,
  config_schema jsonb NOT NULL,  -- JSON Schema for configuration
  is_enabled boolean DEFAULT false,
  is_primary boolean DEFAULT false,
  sort_order integer DEFAULT 0,
  health_status text,  -- 'healthy', 'degraded', 'down', 'unconfigured'
  last_health_check timestamptz,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX idx_integration_providers_type ON public.integration_providers(type);
CREATE INDEX idx_integration_providers_name ON public.integration_providers(provider_name);
CREATE INDEX idx_integration_providers_enabled ON public.integration_providers(is_enabled);
```

### 4. `integration_configs` Table

Stores actual configuration values for each provider instance.

```sql
CREATE TABLE public.integration_configs (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  provider_id uuid NOT NULL REFERENCES public.integration_providers(id) ON DELETE CASCADE,
  workspace_id uuid,  -- NULL for platform-wide, or specific workspace
  config jsonb NOT NULL,
  credentials jsonb,  -- Encrypted separately
  is_active boolean DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX idx_integration_configs_provider ON public.integration_configs(provider_id);
CREATE INDEX idx_integration_configs_workspace ON public.integration_configs(workspace_id);
```

---

## Provider Configuration Schema

Each provider type has a defined configuration schema.

### Payments Providers

#### Paymob

```typescript
interface PaymobConfig {
  // Configuration (non-sensitive)
  integrationId: string;
  iframeId: string;
  currency: string;  // 'EGP', 'USD', etc.
  defaultPaymentMethod: string;
  
  // Credentials (encrypted)
  apiKey: string;
  hmacSecret: string;
  
  // Settings
  testMode: boolean;
  enabled: boolean;
}
```

#### Stripe

```typescript
interface StripeConfig {
  // Configuration
  publishableKey: string;  // Public key, not sensitive
  
  // Credentials (encrypted)
  secretKey: string;
  webhookSecret: string;
  
  // Settings
  testMode: boolean;
  enabled: boolean;
}
```

### AI Providers

#### OpenAI

```typescript
interface OpenAIConfig {
  // Configuration
  baseUrl: string;  // Default: 'https://api.openai.com/v1'
  defaultModel: string;  // 'gpt-4', 'gpt-3.5-turbo', etc.
  
  // Credentials (encrypted)
  apiKey: string;
  
  // Settings
  rateLimit: number;  // Requests per minute
  timeout: number;  // Seconds
  enabled: boolean;
}
```

#### NaraRouter

```typescript
interface NaraRouterConfig {
  // Configuration
  routerUrl: string;
  
  // Credentials (encrypted)
  apiKey: string;
  
  // Settings
  enabled: boolean;
}
```

### Storage Providers

#### Cloudinary

```typescript
interface CloudinaryConfig {
  // Configuration (public-safe)
  cloudName: string;
  uploadPreset: string;
  
  // Credentials (encrypted)
  apiKey: string;
  apiSecret: string;
  
  // Settings
  folder: string;  // Default upload folder
  enabled: boolean;
}
```

#### AWS S3

```typescript
interface S3Config {
  // Configuration
  region: string;
  bucketName: string;
  endpoint: string;  // For custom endpoints
  forcePathStyle: boolean;
  
  // Credentials (encrypted)
  accessKeyId: string;
  secretAccessKey: string;
  
  // Settings
  publicUrl: string;  // CDN URL if different
  enabled: boolean;
}
```

### Social APIs

#### Meta (Facebook/Instagram)

```typescript
interface MetaConfig {
  // Configuration
  appId: string;
  appName: string;
  
  // Credentials (encrypted)
  appSecret: string;
  accessToken: string;
  
  // Settings
  permissions: string[];  // ['pages_manage_posts', 'instagram_basic', ...]
  enabled: boolean;
}
```

### Email Providers

#### Resend

```typescript
interface ResendConfig {
  // Credentials (encrypted)
  apiKey: string;
  
  // Configuration
  fromEmail: string;
  fromName: string;
  replyTo: string;
  
  // Settings
  enabled: boolean;
}
```

#### SMTP

```typescript
interface SmtpConfig {
  // Configuration
  host: string;
  port: number;
  secure: boolean;  // TLS
  
  // Credentials (encrypted)
  username: string;
  password: string;
  
  // Configuration (continued)
  fromEmail: string;
  fromName: string;
  replyTo: string;
  
  // Settings
  enabled: boolean;
}
```

---

## Service Layer

### Settings Service

Centralized service for accessing settings with fallback chain.

```typescript
// src/lib/services/SettingsService.ts

class SettingsService {
  private static instance: SettingsService;
  private supabase: SupabaseClient;
  private cache: Map<string, unknown> = new Map();
  
  private constructor(supabase: SupabaseClient) {
    this.supabase = supabase;
  }
  
  public static getInstance(supabase: SupabaseClient): SettingsService {
    if (!SettingsService.instance) {
      SettingsService.instance = new SettingsService(supabase);
    }
    return SettingsService.instance;
  }
  
  // Get a setting with full fallback chain
  async get<T>(key: string, defaultValue?: T): Promise<T> {
    // 1. Check cache
    if (this.cache.has(key)) {
      return this.cache.get(key) as T;
    }
    
    // 2. Check database settings
    const { data: dbSetting, error } = await this.supabase
      .from('system_settings')
      .select('value')
      .eq('key', key)
      .single();
    
    if (dbSetting && !error) {
      const value = dbSetting.value as T;
      this.cache.set(key, value);
      return value;
    }
    
    // 3. Check encrypted secrets
    const { data: secret, error: secretError } = await this.supabase
      .from('encrypted_secrets')
      .select('value')
      .eq('key', key)
      .single();
    
    if (secret && !secretError) {
      // Decrypt the value
      const decrypted = this.decrypt(secret.value);
      this.cache.set(key, decrypted);
      return decrypted as T;
    }
    
    // 4. Check environment variables
    const envValue = process.env[key];
    if (envValue !== undefined) {
      this.cache.set(key, envValue);
      return this.parseValue(envValue) as T;
    }
    
    // 5. Return default or throw
    if (defaultValue !== undefined) {
      return defaultValue;
    }
    
    throw new Error(`Setting '${key}' not found in database, secrets, or environment`);
  }
  
  // Set a setting (admin only)
  async set(key: string, value: unknown, category: string = 'general'): Promise<void> {
    const { error } = await this.supabase
      .from('system_settings')
      .upsert({
        key,
        value,
        category,
        updated_at: new Date().toISOString(),
      });
    
    if (error) throw error;
    this.cache.set(key, value);
  }
  
  // Set an encrypted secret (admin only)
  async setSecret(key: string, value: string, category: string, provider?: string): Promise<void> {
    const encrypted = this.encrypt(value);
    const { error } = await this.supabase
      .from('encrypted_secrets')
      .upsert({
        key,
        value: encrypted,
        category,
        provider,
        updated_at: new Date().toISOString(),
      });
    
    if (error) throw error;
    this.cache.delete(key);  // Clear cache to force re-fetch
  }
  
  // Get provider configuration
  async getProviderConfig<T>(providerName: string): Promise<T | null> {
    const { data: provider, error } = await this.supabase
      .from('integration_providers')
      .select('id')
      .eq('provider_name', providerName)
      .eq('is_enabled', true)
      .single();
    
    if (error || !provider) return null;
    
    const { data: config } = await this.supabase
      .from('integration_configs')
      .select('config, credentials')
      .eq('provider_id', provider.id)
      .eq('workspace_id', null)  // Platform-wide
      .eq('is_active', true)
      .single();
    
    if (!config) return null;
    
    return {
      ...config.config,
      ...this.decryptObject(config.credentials),
    } as T;
  }
  
  // Health check for a provider
  async healthCheck(providerName: string): Promise<{
    status: 'healthy' | 'degraded' | 'down' | 'unconfigured';
    latency?: number;
    error?: string;
  }> {
    // Implementation depends on provider
    // Returns health status and updates the database
  }
  
  // Test connection for a provider
  async testConnection(providerName: string): Promise<{
    success: boolean;
    message: string;
  }> {
    // Implementation depends on provider
    // Attempts to make a real API call
  }
  
  // Encryption/decryption helpers
  private encrypt(value: string): string {
    // Use pgcrypto or Node.js crypto
    // In Supabase, use pgp_sym_encrypt
    return value;  // Simplified
  }
  
  private decrypt(encrypted: string): string {
    // Use pgcrypto or Node.js crypto
    // In Supabase, use pgp_sym_decrypt
    return encrypted;  // Simplified
  }
  
  private decryptObject(obj: Record<string, string>): Record<string, string> {
    const result: Record<string, string> = {};
    for (const [key, value] of Object.entries(obj)) {
      result[key] = this.decrypt(value);
    }
    return result;
  }
  
  private parseValue(value: string): unknown {
    try {
      return JSON.parse(value);
    } catch {
      return value;
    }
  }
}
```

---

## Provider Interface

All providers implement a common interface for consistency.

```typescript
// src/types/providers.ts

interface ProviderConfig {
  // Common to all providers
  id: string;
  providerName: string;
  displayName: string;
  type: 'payments' | 'ai' | 'storage' | 'social' | 'email' | 'analytics' | 'monitoring';
  isEnabled: boolean;
  isPrimary: boolean;
  sortOrder: number;
  
  // Health
  healthStatus: 'healthy' | 'degraded' | 'down' | 'unconfigured';
  lastHealthCheck: string | null;
  
  // Configuration (provider-specific)
  config: Record<string, unknown>;
  
  // Credentials (decrypted)
  credentials: Record<string, string>;
}

interface ProviderInterface {
  // Configuration
  getConfig(): Record<string, unknown>;
  setConfig(config: Record<string, unknown>): Promise<void>;
  
  // Credentials
  getCredentials(): Record<string, string>;
  setCredentials(credentials: Record<string, string>): Promise<void>;
  
  // Lifecycle
  enable(): Promise<void>;
  disable(): Promise<void>;
  setAsPrimary(): Promise<void>;
  
  // Health
  healthCheck(): Promise<{
    status: 'healthy' | 'degraded' | 'down' | 'unconfigured';
    latency: number;
    details?: Record<string, unknown>;
  }>;
  
  // Connection
  testConnection(): Promise<{ success: boolean; message: string }>;
  
  // Provider-specific methods
  // (Defined by each provider type)
}

// Example: Payments Provider
interface PaymentsProvider extends ProviderInterface {
  createPaymentIntent(amount: number, currency: string, metadata: Record<string, string>): Promise<{
    clientSecret: string;
    paymentId: string;
  }>;
  
  confirmPayment(paymentId: string): Promise<{
    status: string;
    amount: number;
    currency: string;
  }>;
  
  getPaymentStatus(paymentId: string): Promise<{
    status: string;
    amount: number;
    currency: string;
    metadata: Record<string, string>;
  }>;
}

// Example: AI Provider
interface AIProvider extends ProviderInterface {
  generate(prompt: string, options: {
    model?: string;
    temperature?: number;
    maxTokens?: number;
  }): Promise<{
    text: string;
    model: string;
    tokensUsed: number;
    latency: number;
  }>;
  
  getModels(): Promise<{
    id: string;
    name: string;
    maxTokens: number;
    pricing: {
      prompt: number;
      completion: number;
    };
  }[]>;
}

// Example: Storage Provider
interface StorageProvider extends ProviderInterface {
  upload(file: Buffer, path: string, options: {
    contentType?: string;
    public?: boolean;
  }): Promise<{
    url: string;
    path: string;
    size: number;
  }>;
  
  download(path: string): Promise<Buffer>;
  
  delete(path: string): Promise<void>;
  
  list(prefix?: string): Promise<{
    files: {
      path: string;
      size: number;
      createdAt: string;
    }[];
  }>;
  
  getPublicUrl(path: string): string;
}
```

---

## Provider Factory

Factory pattern to get the correct provider implementation.

```typescript
// src/lib/providers/ProviderFactory.ts

class ProviderFactory {
  private static providers: Map<string, ProviderInterface> = new Map();
  
  static async getProvider(providerName: string): Promise<ProviderInterface | null> {
    // Check cache
    if (ProviderFactory.providers.has(providerName)) {
      return ProviderFactory.providers.get(providerName)!;
    }
    
    // Get config from database
    const settingsService = SettingsService.getInstance(supabase);
    const config = await settingsService.getProviderConfig(providerName);
    
    if (!config) {
      return null;
    }
    
    // Create provider instance based on type
    let provider: ProviderInterface;
    
    switch (config.type) {
      case 'payments':
        switch (providerName) {
          case 'paymob':
            provider = new PaymobProvider(config);
            break;
          case 'stripe':
            provider = new StripeProvider(config);
            break;
          default:
            return null;
        }
        break;
        
      case 'ai':
        switch (providerName) {
          case 'openai':
            provider = new OpenAIProvider(config);
            break;
          case 'claude':
            provider = new ClaudeProvider(config);
            break;
          case 'nara-router':
            provider = new NaraRouterProvider(config);
            break;
          default:
            return null;
        }
        break;
        
      case 'storage':
        switch (providerName) {
          case 'cloudinary':
            provider = new CloudinaryProvider(config);
            break;
          case 'aws-s3':
            provider = new S3Provider(config);
            break;
          default:
            return null;
        }
        break;
        
      // ... other types
      
      default:
        return null;
    }
    
    // Cache and return
    ProviderFactory.providers.set(providerName, provider);
    return provider;
  }
  
  static async getPrimaryProvider(type: string): Promise<ProviderInterface | null> {
    const settingsService = SettingsService.getInstance(supabase);
    const { data: providers, error } = await settingsService.supabase
      .from('integration_providers')
      .select('provider_name')
      .eq('type', type)
      .eq('is_enabled', true)
      .eq('is_primary', true)
      .single();
    
    if (error || !providers) return null;
    
    return ProviderFactory.getProvider(providers.provider_name);
  }
  
  static async getAllProviders(type: string): Promise<ProviderInterface[]> {
    const settingsService = SettingsService.getInstance(supabase);
    const { data: providerNames, error } = await settingsService.supabase
      .from('integration_providers')
      .select('provider_name')
      .eq('type', type)
      .eq('is_enabled', true)
      .order('sort_order', { ascending: true });
    
    if (error || !providerNames) return [];
    
    const providers: ProviderInterface[] = [];
    for (const { provider_name } of providerNames) {
      const provider = await ProviderFactory.getProvider(provider_name);
      if (provider) providers.push(provider);
    }
    
    return providers;
  }
  
  static clearCache(): void {
    ProviderFactory.providers.clear();
  }
}
```

---

## Usage Examples

### Using Payments Provider

```typescript
// In a server action
import { ProviderFactory } from '@/lib/providers/ProviderFactory';

export async function createPayment(amount: number, currency: string) {
  const provider = await ProviderFactory.getPrimaryProvider('payments');
  
  if (!provider || !(provider instanceof PaymobProvider)) {
    throw new Error('No payments provider configured');
  }
  
  const { clientSecret, paymentId } = await provider.createPaymentIntent(
    amount,
    currency,
    { customerId: 'cust_123' }
  );
  
  return { clientSecret, paymentId };
}
```

### Using AI Provider

```typescript
// In an AI service
import { ProviderFactory } from '@/lib/providers/ProviderFactory';

export async function generateContent(prompt: string) {
  const provider = await ProviderFactory.getPrimaryProvider('ai');
  
  if (!provider || !(provider instanceof OpenAIProvider)) {
    throw new Error('No AI provider configured');
  }
  
  const result = await provider.generate(prompt, {
    model: 'gpt-4',
    temperature: 0.7,
    maxTokens: 2000,
  });
  
  return result;
}
```

### Using Storage Provider

```typescript
// In a file upload service
import { ProviderFactory } from '@/lib/providers/ProviderFactory';

export async function uploadFile(file: File) {
  const provider = await ProviderFactory.getPrimaryProvider('storage');
  
  if (!provider || !(provider instanceof CloudinaryProvider)) {
    throw new Error('No storage provider configured');
  }
  
  const buffer = await file.arrayBuffer();
  const result = await provider.upload(
    Buffer.from(buffer),
    `uploads/${Date.now()}-${file.name}`,
    { contentType: file.type, public: true }
  );
  
  return result;
}
```

---

## Settings UI Structure

The Settings page uses a **vertical navigation** pattern with sections:

```
┌─────────────────────────────────────────────────────────┐
│  ⚙️  Settings                                             │
├─────────────────────────────────────────────────────────┤
│  General    Platform    Branding    Integrations    ...   │
├─────────────────────────────────────────────────────────┤
│                                                         │
│  [Section content area]                                 │
│                                                         │
│  ┌─────────────────────────────────────────────────┐   │
│  │  Section Header                                    │   │
│  │  ┌─────────────────┐  ┌─────────────────────────┐ │   │
│  │  │  Setting Name    │  │  Setting Value / Input   │ │   │
│  │  └─────────────────┘  └─────────────────────────┘ │   │
│  │  Description text...                              │   │
│  └─────────────────────────────────────────────────┘   │
│                                                         │
└─────────────────────────────────────────────────────────┘
```

### Section Navigation

```typescript
const settingsSections = [
  {
    key: 'general',
    label: 'General',
    icon: Settings,
    description: 'Basic platform configuration',
  },
  {
    key: 'platform',
    label: 'Platform',
    icon: Building2,
    description: 'Platform-level settings',
  },
  {
    key: 'branding',
    label: 'Branding',
    icon: Palette,
    description: 'Visual identity and theming',
  },
  {
    key: 'integrations',
    label: 'Integrations',
    icon: Plug,
    description: 'External service connections',
    children: [
      { key: 'payments', label: 'Payments', icon: CreditCard },
      { key: 'ai', label: 'AI Providers', icon: Brain },
      { key: 'storage', label: 'Storage', icon: HardDrive },
      { key: 'social', label: 'Social APIs', icon: Share2 },
      { key: 'email', label: 'Email', icon: Mail },
      { key: 'analytics', label: 'Analytics', icon: BarChart3 },
    ],
  },
  {
    key: 'monitoring',
    label: 'Monitoring',
    icon: HeartPulse,
    description: 'Observability and error tracking',
  },
  {
    key: 'security',
    label: 'Security',
    icon: Shield,
    description: 'Authentication and access control',
  },
  {
    key: 'feature-flags',
    label: 'Feature Flags',
    icon: Flag,
    description: 'Toggle platform features',
  },
  {
    key: 'backups',
    label: 'Backups',
    icon: Archive,
    description: 'Data backup configuration',
  },
  {
    key: 'danger-zone',
    label: 'Danger Zone',
    icon: AlertTriangle,
    description: 'Irreversible actions',
    danger: true,
  },
];
```

### Settings Form Components

Each setting type has a corresponding form component:

| Type | Component | Example |
|------|-----------|---------|
| Text | `TextSetting` | Platform Name |
| Number | `NumberSetting` | Max Workspaces |
| Boolean | `ToggleSetting` | Feature Enabled |
| Select | `SelectSetting` | Default Plan |
| Color | `ColorSetting` | Primary Color |
| Textarea | `TextareaSetting` | Description |
| Array | `ArraySetting` | IP Allowlist |
| Encrypted | `EncryptedSetting` | API Key |
| Provider | `ProviderSetting` | Payments Provider |

---

## Encrypted Secrets Management

### Encryption Strategy

1. **At Rest**: All secrets encrypted in database using `pgcrypto`
2. **In Transit**: HTTPS everywhere
3. **In Memory**: Decrypted only when needed, cleared after use
4. **Audit**: All secret access logged in `admin_audit_logs`

### Encryption in Supabase

```sql
-- Encrypt a value
INSERT INTO encrypted_secrets (key, value, category)
VALUES ('paymob.api_key', pgp_sym_encrypt('sk_test_123', 'secret_key_here'), 'payments');

-- Decrypt a value
SELECT pgp_sym_decrypt(value, 'secret_key_here') FROM encrypted_secrets WHERE key = 'paymob.api_key';
```

### Key Management

The encryption key should be:
1. Stored in a secure secrets manager (AWS Secrets Manager, etc.)
2. Or in environment variables (not in code)
3. Rotated periodically
4. Never committed to version control

---

## Environment Variable Fallback

If a setting is not found in the database or encrypted secrets, fall back to environment variables.

**Priority:**
1. Database (`system_settings`)
2. Encrypted Secrets (`encrypted_secrets`)
3. Environment Variables
4. Default Value
5. Error

**Example:**

```typescript
// In SettingsService.get()
const value = await this.getFromDB(key);
if (value !== undefined) return value;

const secret = await this.getFromSecrets(key);
if (secret !== undefined) return secret;

const envValue = process.env[key];
if (envValue !== undefined) return envValue;

if (defaultValue !== undefined) return defaultValue;

throw new Error(`Setting '${key}' not found`);
```

---

## Migration Plan

### Step 1: Database Schema
- Create `system_settings` table
- Create `encrypted_secrets` table
- Create `integration_providers` table
- Create `integration_configs` table

### Step 2: Settings Service
- Implement `SettingsService` with fallback chain
- Add encryption/decryption helpers
- Add caching layer

### Step 3: Provider Implementations
- Implement `PaymobProvider`
- Implement `StripeProvider`
- Implement `OpenAIProvider`
- Implement `CloudinaryProvider`
- Implement `S3Provider`
- Implement `ResendProvider`
- Implement `SmtpProvider`
- Implement `MetaProvider`

### Step 4: Provider Factory
- Implement factory pattern
- Add caching
- Add health check scheduling

### Step 5: Update Server Actions
- Replace hardcoded values with `SettingsService.get()`
- Replace direct API calls with provider interfaces
- Add error handling for missing configuration

### Step 6: Settings UI
- Build Settings page with vertical navigation
- Create form components for each setting type
- Add provider configuration forms
- Add health check and test connection buttons

---

## Success Criteria

Settings architecture is complete when:

1. ✅ All hardcoded provider values removed from code
2. ✅ All configuration stored in database
3. ✅ All secrets encrypted at rest
4. ✅ Switching providers requires only Settings changes
5. ✅ Health checks run automatically
6. ✅ Test connection works for all providers
7. ✅ Fallback chain works (DB → Secrets → ENV → Default → Error)
8. ✅ Audit logs track all configuration changes
