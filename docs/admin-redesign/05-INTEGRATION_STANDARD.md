# Integration Standard

## Universal Provider Architecture

**Every external service provider MUST implement the same interface.**

This ensures that switching providers requires **zero code changes** — only configuration changes in Settings.

---

## Provider Interface

All providers implement this base interface:

```typescript
interface ProviderInterface {
  // === Identification ===
  readonly id: string;
  readonly providerName: string;
  readonly displayName: string;
  readonly type: ProviderType;
  readonly description: string;
  
  // === State ===
  isEnabled: boolean;
  isPrimary: boolean;
  sortOrder: number;
  
  // === Health ===
  healthStatus: HealthStatus;
  lastHealthCheck: Date | null;
  lastHealthCheckError: string | null;
  
  // === Configuration ===
  
  /**
   * Get the current configuration (non-sensitive)
   */
  getConfig(): Record<string, unknown>;
  
  /**
   * Update configuration
   */
  setConfig(config: Record<string, unknown>): Promise<void>;
  
  /**
   * Get credentials (decrypted)
   */
  getCredentials(): Record<string, string>;
  
  /**
   * Update credentials (encrypted automatically)
   */
  setCredentials(credentials: Record<string, string>): Promise<void>;
  
  /**
   * Get full configuration (config + credentials)
   */
  getFullConfig(): Promise<Record<string, unknown>>;
  
  // === Lifecycle ===
  
  /**
   * Enable this provider
   */
  enable(): Promise<void>;
  
  /**
   * Disable this provider
   */
  disable(): Promise<void>;
  
  /**
   * Set as primary provider for its type
   */
  setAsPrimary(): Promise<void>;
  
  // === Health & Connection ===
  
  /**
   * Perform a health check
   * Returns status and latency
   */
  healthCheck(): Promise<HealthCheckResult>;
  
  /**
   * Test the connection to the provider
   * Makes a real API call to verify credentials
   */
  testConnection(): Promise<TestConnectionResult>;
  
  // === Metadata ===
  
  /**
   * Get the JSON Schema for this provider's configuration
   */
  getConfigSchema(): JSONSchema;
  
  /**
   * Get the UI form fields for this provider's configuration
   */
  getFormFields(): FormField[];
}
```

---

## Types

```typescript
type ProviderType = 
  | 'payments'
  | 'ai'
  | 'storage'
  | 'social'
  | 'email'
  | 'analytics'
  | 'monitoring';

type HealthStatus = 
  | 'healthy'
  | 'degraded'
  | 'down'
  | 'unconfigured';

interface HealthCheckResult {
  status: HealthStatus;
  latency: number;  // milliseconds
  details?: Record<string, unknown>;
  checkedAt: Date;
}

interface TestConnectionResult {
  success: boolean;
  message: string;
  latency?: number;
  testedAt: Date;
}

interface JSONSchema {
  type: string;
  properties?: Record<string, JSONSchema>;
  required?: string[];
  items?: JSONSchema;
  enum?: unknown[];
  default?: unknown;
  description?: string;
}

interface FormField {
  name: string;
  label: string;
  type: 'text' | 'password' | 'number' | 'boolean' | 'select' | 'multiselect' | 'textarea';
  placeholder?: string;
  required: boolean;
  defaultValue?: unknown;
  options?: { value: string; label: string }[];
  sensitive: boolean;  // If true, value is encrypted
  description?: string;
  validation?: {
    min?: number;
    max?: number;
    pattern?: string;
    minLength?: number;
    maxLength?: number;
  };
}
```

---

## Provider Types

### 1. Payments Provider

Extends base interface with payment-specific methods.

```typescript
interface PaymentsProvider extends ProviderInterface {
  readonly type: 'payments';
  
  // === Capabilities ===
  readonly capabilities: {
    createPaymentIntent: boolean;
    confirmPayment: boolean;
    refundPayment: boolean;
    cancelSubscription: boolean;
    createSubscription: boolean;
    webhooks: boolean;
  };
  
  // === Methods ===
  
  /**
   * Create a payment intent
   */
  createPaymentIntent(params: {
    amount: number;
    currency: string;
    customerId?: string;
    metadata?: Record<string, string>;
    description?: string;
    statementDescriptor?: string;
  }): Promise<{
    clientSecret: string;
    paymentId: string;
    status: string;
  }>;
  
  /**
   * Confirm a payment
   */
  confirmPayment(paymentId: string, paymentMethodId?: string): Promise<{
    status: string;
    amount: number;
    currency: string;
    metadata: Record<string, string>;
  }>;
  
  /**
   * Refund a payment
   */
  refundPayment(paymentId: string, amount?: number): Promise<{
    status: string;
    refundId: string;
    amount: number;
  }>;
  
  /**
   * Get payment status
   */
  getPaymentStatus(paymentId: string): Promise<{
    status: string;
    amount: number;
    currency: string;
    metadata: Record<string, string>;
    createdAt: Date;
    updatedAt: Date;
  }>;
  
  /**
   * Create a subscription
   */
  createSubscription(params: {
    customerId: string;
    planId: string;
    paymentMethodId?: string;
    trialDays?: number;
    metadata?: Record<string, string>;
  }): Promise<{
    subscriptionId: string;
    status: string;
    currentPeriodEnd: Date;
  }>;
  
  /**
   * Cancel a subscription
   */
  cancelSubscription(subscriptionId: string, cancelAtPeriodEnd?: boolean): Promise<{
    status: string;
    canceledAt: Date;
  }>;
  
  /**
   * Get subscription status
   */
  getSubscriptionStatus(subscriptionId: string): Promise<{
    status: string;
    currentPeriodEnd: Date;
    cancelAtPeriodEnd: boolean;
    canceledAt: Date | null;
  }>;
  
  /**
   * Verify webhook signature
   */
  verifyWebhookSignature(
    payload: string | Buffer,
    signature: string,
    secret?: string
  ): Promise<boolean>;
  
  /**
   * Parse webhook event
   */
  parseWebhookEvent(payload: unknown): Promise<{
    type: string;
    data: Record<string, unknown>;
    timestamp: Date;
  }>;
}
```

**Implemented Providers:**
- `PaymobProvider`
- `StripeProvider`
- `LemonSqueezyProvider`
- `PaddleProvider`

---

### 2. AI Provider

Extends base interface with AI-specific methods.

```typescript
interface AIProvider extends ProviderInterface {
  readonly type: 'ai';
  
  // === Capabilities ===
  readonly capabilities: {
    chat: boolean;
    completions: boolean;
    embeddings: boolean;
    images: boolean;
    streaming: boolean;
  };
  
  // === Methods ===
  
  /**
   * Generate a chat completion
   */
  chat(params: {
    messages: Array<{ role: 'system' | 'user' | 'assistant'; content: string }>;
    model?: string;
    temperature?: number;
    maxTokens?: number;
    stream?: boolean;
  }): Promise<{
    text: string;
    model: string;
    tokensUsed: { prompt: number; completion: number; total: number };
    latency: number;
  }>;
  
  /**
   * Generate a text completion
   */
  complete(params: {
    prompt: string;
    model?: string;
    temperature?: number;
    maxTokens?: number;
    stop?: string | string[];
  }): Promise<{
    text: string;
    model: string;
    tokensUsed: number;
    latency: number;
  }>;
  
  /**
   * Generate embeddings
   */
  embed(params: {
    input: string | string[];
    model?: string;
  }): Promise<{
    embeddings: number[][];
    model: string;
    tokensUsed: number;
  }>;
  
  /**
   * List available models
   */
  listModels(): Promise<Array<{
    id: string;
    name: string;
    maxTokens: number;
    pricing: {
      prompt: number;
      completion: number;
    };
    available: boolean;
  }>>;
  
  /**
   * Get model information
   */
  getModel(modelId: string): Promise<{
    id: string;
    name: string;
    maxTokens: number;
    pricing: {
      prompt: number;
      completion: number;
    };
  } | null>;
  
  /**
   * Calculate token count
   */
  countTokens(text: string, modelId?: string): Promise<number>;
}
```

**Implemented Providers:**
- `OpenAIProvider`
- `ClaudeProvider`
- `GeminiProvider`
- `DeepSeekProvider`
- `NaraRouterProvider`
- `OpenRouterProvider`

---

### 3. Storage Provider

Extends base interface with storage-specific methods.

```typescript
interface StorageProvider extends ProviderInterface {
  readonly type: 'storage';
  
  // === Capabilities ===
  readonly capabilities: {
    upload: boolean;
    download: boolean;
    delete: boolean;
    list: boolean;
    signedUrls: boolean;
    publicUrls: boolean;
  };
  
  // === Methods ===
  
  /**
   * Upload a file
   */
  upload(params: {
    file: Buffer | ReadableStream | Blob;
    path: string;
    contentType?: string;
    metadata?: Record<string, string>;
    public?: boolean;
  }): Promise<{
    url: string;
    path: string;
    size: number;
    contentType: string;
    etag?: string;
  }>;
  
  /**
   * Download a file
   */
  download(path: string): Promise<{
    buffer: Buffer;
    contentType: string;
    size: number;
    etag?: string;
  }>;
  
  /**
   * Delete a file
   */
  delete(path: string): Promise<void>;
  
  /**
   * Delete multiple files
   */
  deleteMany(paths: string[]): Promise<void>;
  
  /**
   * List files
   */
  list(params: {
    prefix?: string;
    delimiter?: string;
    maxKeys?: number;
    continuationToken?: string;
  }): Promise<{
    files: Array<{
      path: string;
      size: number;
      contentType: string;
      lastModified: Date;
      etag?: string;
    }>;
    prefixes: string[];
    nextContinuationToken?: string;
  }>;
  
  /**
   * Get file metadata
   */
  getMetadata(path: string): Promise<{
    size: number;
    contentType: string;
    lastModified: Date;
    etag?: string;
    metadata: Record<string, string>;
  } | null>;
  
  /**
   * Get public URL for a file
   */
  getPublicUrl(path: string): string;
  
  /**
   * Generate a signed URL for private file access
   */
  getSignedUrl(path: string, options?: {
    expiresIn?: number;  // seconds, default: 3600
  }): Promise<string>;
  
  /**
   * Check if a file exists
   */
  exists(path: string): Promise<boolean>;
}
```

**Implemented Providers:**
- `CloudinaryProvider`
- `S3Provider`
- `CloudflareR2Provider`
- `TencentCOSProvider`
- `SupabaseStorageProvider`

---

### 4. Social API Provider

Extends base interface with social media-specific methods.

```typescript
interface SocialProvider extends ProviderInterface {
  readonly type: 'social';
  
  // === Platform ===
  readonly platform: 'facebook' | 'instagram' | 'tiktok' | 'linkedin' | 'twitter' | 'pinterest' | 'youtube';
  
  // === Capabilities ===
  readonly capabilities: {
    auth: boolean;
    publish: boolean;
    mediaUpload: boolean;
    insights: boolean;
    comments: boolean;
    webhooks: boolean;
  };
  
  // === Methods ===
  
  /**
   * Authenticate with the platform
   */
  authenticate(params: {
    code: string;
    redirectUri: string;
  }): Promise<{
    accessToken: string;
    refreshToken: string;
    expiresIn: number;
    userId: string;
  }>;
  
  /**
   * Refresh access token
   */
  refreshToken(refreshToken: string): Promise<{
    accessToken: string;
    expiresIn: number;
  }>;
  
  /**
   * Publish a post
   */
  publishPost(params: {
    content: string;
    mediaUrls?: string[];
    scheduleTime?: Date;
    metadata?: Record<string, string>;
  }): Promise<{
    postId: string;
    url: string;
    status: string;
  }>;
  
  /**
   * Upload media
   */
  uploadMedia(params: {
    file: Buffer;
    contentType: string;
    caption?: string;
  }): Promise<{
    mediaId: string;
    url: string;
  }>;
  
  /**
   * Get post insights
   */
  getInsights(postId: string): Promise<{
    impressions: number;
    reach: number;
    engagement: number;
    likes: number;
    comments: number;
    shares: number;
  }>;
  
  /**
   * Get user profile
   */
  getProfile(userId: string): Promise<{
    id: string;
    name: string;
    username: string;
    avatar: string;
    bio: string;
    followerCount: number;
    followingCount: number;
  }>;
  
  /**
   * Get connected accounts (pages, groups, etc.)
   */
  getAccounts(): Promise<Array<{
    id: string;
    name: string;
    type: 'page' | 'group' | 'profile';
    avatar: string;
    accessToken: string;
  }>>;
  
  /**
   * Verify webhook signature
   */
  verifyWebhookSignature(
    payload: string | Buffer,
    signature: string
  ): Promise<boolean>;
  
  /**
   * Parse webhook event
   */
  parseWebhookEvent(payload: unknown): Promise<{
    type: string;
    data: Record<string, unknown>;
    accountId: string;
  }>;
}
```

**Implemented Providers:**
- `MetaProvider` (Facebook + Instagram)
- `TikTokProvider`
- `LinkedInProvider`
- `TwitterProvider`
- `PinterestProvider`
- `YouTubeProvider`

---

### 5. Email Provider

Extends base interface with email-specific methods.

```typescript
interface EmailProvider extends ProviderInterface {
  readonly type: 'email';
  
  // === Capabilities ===
  readonly capabilities: {
    send: boolean;
    templates: boolean;
    batch: boolean;
    attachments: boolean;
  };
  
  // === Methods ===
  
  /**
   * Send an email
   */
  send(params: {
    to: string | string[];
    subject: string;
    html?: string;
    text?: string;
    cc?: string | string[];
    bcc?: string | string[];
    replyTo?: string;
    attachments?: Array<{
      filename: string;
      content: Buffer | string;
      contentType?: string;
    }>;
    metadata?: Record<string, string>;
  }): Promise<{
    messageId: string;
    status: string;
  }>;
  
  /**
   * Send a templated email
   */
  sendTemplate(params: {
    to: string | string[];
    templateId: string;
    templateData: Record<string, unknown>;
    subjectData?: Record<string, string>;
    cc?: string | string[];
    bcc?: string | string[];
    replyTo?: string;
  }): Promise<{
    messageId: string;
    status: string;
  }>;
  
  /**
   * Create a template
   */
  createTemplate(params: {
    id: string;
    name: string;
    subject: string;
    html: string;
    text?: string;
  }): Promise<void>;
  
  /**
   * Get a template
   */
  getTemplate(templateId: string): Promise<{
    id: string;
    name: string;
    subject: string;
    html: string;
    text: string;
    createdAt: Date;
    updatedAt: Date;
  } | null>;
  
  /**
   * List templates
   */
  listTemplates(): Promise<Array<{
    id: string;
    name: string;
    subject: string;
    createdAt: Date;
  }>>;
  
  /**
   * Delete a template
   */
  deleteTemplate(templateId: string): Promise<void>;
  
  /**
   * Verify webhook signature (if supported)
   */
  verifyWebhookSignature?(
    payload: string | Buffer,
    signature: string
  ): Promise<boolean>;
}
```

**Implemented Providers:**
- `ResendProvider`
- `SmtpProvider`
- `MailgunProvider`

---

### 6. Analytics Provider

Extends base interface with analytics-specific methods.

```typescript
interface AnalyticsProvider extends ProviderInterface {
  readonly type: 'analytics';
  
  // === Platform ===
  readonly platform: 'google-analytics' | 'meta-pixel' | 'custom';
  
  // === Methods ===
  
  /**
   * Track an event
   */
  track(params: {
    event: string;
    userId?: string;
    properties?: Record<string, unknown>;
    context?: Record<string, unknown>;
  }): Promise<void>;
  
  /**
   * Identify a user
   */
  identify(params: {
    userId: string;
    traits?: Record<string, unknown>;
  }): Promise<void>;
  
  /**
   * Get tracking script
   */
  getTrackingScript(): Promise<string>;
  
  /**
   * Get analytics data
   */
  getAnalytics(params: {
    from: Date;
    to: Date;
    metrics: string[];
    dimensions?: string[];
    filters?: Record<string, string | number>;
  }): Promise<Record<string, unknown>>;
}
```

**Implemented Providers:**
- `GoogleAnalyticsProvider`
- `MetaPixelProvider`
- `CustomScriptProvider`

---

### 7. Monitoring Provider

Extends base interface with monitoring-specific methods.

```typescript
interface MonitoringProvider extends ProviderInterface {
  readonly type: 'monitoring';
  
  // === Platform ===
  readonly platform: 'sentry' | 'posthog' | 'custom';
  
  // === Methods ===
  
  /**
   * Capture an error
   */
  captureError(error: Error, context?: Record<string, unknown>): Promise<string>;
  
  /**
   * Capture a message
   */
  captureMessage(message: string, level: 'debug' | 'info' | 'warning' | 'error', context?: Record<string, unknown>): Promise<string>;
  
  /**
   * Identify a user for monitoring
   */
  identifyUser(userId: string, traits?: Record<string, unknown>): Promise<void>;
  
  /**
   * Get client SDK configuration
   */
  getClientConfig(): Promise<Record<string, unknown>>;
  
  /**
   * Get project/team statistics
   */
  getStats(params: {
    from?: Date;
    to?: Date;
  }): Promise<{
    errors: number;
    messages: number;
    users: number;
    sessions: number;
  }>;
}
```

**Implemented Providers:**
- `SentryProvider`
- `PostHogProvider`

---

## Provider Configuration Schema

Each provider defines its configuration schema for validation and UI generation.

### Example: Paymob Configuration Schema

```typescript
const paymobConfigSchema: JSONSchema = {
  type: 'object',
  properties: {
    // Non-sensitive configuration
    integrationId: {
      type: 'string',
      description: 'Paymob Integration ID',
      minLength: 1,
    },
    iframeId: {
      type: 'string',
      description: 'Paymob Iframe ID',
      minLength: 1,
    },
    currency: {
      type: 'string',
      description: 'Default currency',
      enum: ['EGP', 'USD', 'EUR', 'GBP'],
      default: 'EGP',
    },
    defaultPaymentMethod: {
      type: 'string',
      description: 'Default payment method',
      enum: ['card', 'wallet', 'valU', 'fawry'],
      default: 'card',
    },
    // Sensitive credentials (encrypted)
    apiKey: {
      type: 'string',
      description: 'Paymob API Key',
      minLength: 1,
      sensitive: true,
    },
    hmacSecret: {
      type: 'string',
      description: 'Paymob HMAC Secret',
      minLength: 1,
      sensitive: true,
    },
    // Settings
    testMode: {
      type: 'boolean',
      description: 'Use test/sandbox environment',
      default: false,
    },
  },
  required: ['integrationId', 'iframeId', 'apiKey', 'hmacSecret'],
};

const paymobFormFields: FormField[] = [
  {
    name: 'integrationId',
    label: 'Integration ID',
    type: 'text',
    placeholder: 'Enter your Paymob Integration ID',
    required: true,
    sensitive: false,
    description: 'Found in your Paymob dashboard',
  },
  {
    name: 'iframeId',
    label: 'Iframe ID',
    type: 'text',
    placeholder: 'Enter your Paymob Iframe ID',
    required: true,
    sensitive: false,
    description: 'Found in your Paymob dashboard',
  },
  {
    name: 'apiKey',
    label: 'API Key',
    type: 'password',
    placeholder: 'Enter your Paymob API Key',
    required: true,
    sensitive: true,
    description: 'Keep this secret! Never share it.',
  },
  {
    name: 'hmacSecret',
    label: 'HMAC Secret',
    type: 'password',
    placeholder: 'Enter your Paymob HMAC Secret',
    required: true,
    sensitive: true,
    description: 'Keep this secret! Never share it.',
  },
  {
    name: 'currency',
    label: 'Currency',
    type: 'select',
    required: true,
    sensitive: false,
    options: [
      { value: 'EGP', label: 'Egyptian Pound (EGP)' },
      { value: 'USD', label: 'US Dollar (USD)' },
      { value: 'EUR', label: 'Euro (EUR)' },
      { value: 'GBP', label: 'British Pound (GBP)' },
    ],
    defaultValue: 'EGP',
  },
  {
    name: 'testMode',
    label: 'Test Mode',
    type: 'boolean',
    required: false,
    sensitive: false,
    defaultValue: false,
    description: 'Enable to use Paymob sandbox environment',
  },
];
```

---

## Provider Factory Implementation

```typescript
// src/lib/providers/ProviderFactory.ts

import { PaymobProvider } from './payments/PaymobProvider';
import { StripeProvider } from './payments/StripeProvider';
import { OpenAIProvider } from './ai/OpenAIProvider';
import { CloudinaryProvider } from './storage/CloudinaryProvider';
import { S3Provider } from './storage/S3Provider';
import { MetaProvider } from './social/MetaProvider';
import { ResendProvider } from './email/ResendProvider';
import { SmtpProvider } from './email/SmtpProvider';
import { SentryProvider } from './monitoring/SentryProvider';
import { PostHogProvider } from './monitoring/PostHogProvider';
import type { ProviderInterface, ProviderType } from '@/types/providers';

const providerRegistry: Record<string, new (config: Record<string, unknown>) => ProviderInterface> = {
  // Payments
  'paymob': PaymobProvider,
  'stripe': StripeProvider,
  
  // AI
  'openai': OpenAIProvider,
  'claude': ClaudeProvider,
  'gemini': GeminiProvider,
  'nara-router': NaraRouterProvider,
  
  // Storage
  'cloudinary': CloudinaryProvider,
  'aws-s3': S3Provider,
  'cloudflare-r2': CloudflareR2Provider,
  
  // Social
  'meta': MetaProvider,
  'tiktok': TikTokProvider,
  'linkedin': LinkedInProvider,
  
  // Email
  'resend': ResendProvider,
  'smtp': SmtpProvider,
  
  // Monitoring
  'sentry': SentryProvider,
  'posthog': PostHogProvider,
};

export class ProviderFactory {
  private static instances: Map<string, ProviderInterface> = new Map();
  private static supabase: SupabaseClient | null = null;
  
  static initialize(supabase: SupabaseClient): void {
    ProviderFactory.supabase = supabase;
  }
  
  static async getProvider(providerName: string): Promise<ProviderInterface | null> {
    if (!ProviderFactory.supabase) {
      throw new Error('ProviderFactory not initialized. Call initialize() first.');
    }
    
    // Check cache
    if (ProviderFactory.instances.has(providerName)) {
      return ProviderFactory.instances.get(providerName)!;
    }
    
    // Get config from database
    const config = await ProviderFactory.getProviderConfig(providerName);
    
    if (!config) {
      console.warn(`Provider '${providerName}' not configured or disabled`);
      return null;
    }
    
    // Get provider class
    const ProviderClass = providerRegistry[providerName];
    
    if (!ProviderClass) {
      console.warn(`Provider '${providerName}' not registered`);
      return null;
    }
    
    // Create instance
    const provider = new ProviderClass(config);
    
    // Cache and return
    ProviderFactory.instances.set(providerName, provider);
    return provider;
  }
  
  static async getPrimaryProvider(type: ProviderType): Promise<ProviderInterface | null> {
    if (!ProviderFactory.supabase) {
      throw new Error('ProviderFactory not initialized');
    }
    
    const { data: provider, error } = await ProviderFactory.supabase
      .from('integration_providers')
      .select('provider_name')
      .eq('type', type)
      .eq('is_enabled', true)
      .eq('is_primary', true)
      .single();
    
    if (error || !provider) {
      return null;
    }
    
    return ProviderFactory.getProvider(provider.provider_name);
  }
  
  static async getAllProviders(type: ProviderType): Promise<ProviderInterface[]> {
    if (!ProviderFactory.supabase) {
      throw new Error('ProviderFactory not initialized');
    }
    
    const { data: providers, error } = await ProviderFactory.supabase
      .from('integration_providers')
      .select('provider_name')
      .eq('type', type)
      .eq('is_enabled', true)
      .order('sort_order', { ascending: true });
    
    if (error || !providers) {
      return [];
    }
    
    const results: ProviderInterface[] = [];
    for (const { provider_name } of providers) {
      const provider = await ProviderFactory.getProvider(provider_name);
      if (provider) {
        results.push(provider);
      }
    }
    
    return results;
  }
  
  static clearCache(): void {
    ProviderFactory.instances.clear();
  }
  
  static clearProvider(providerName: string): void {
    ProviderFactory.instances.delete(providerName);
  }
  
  private static async getProviderConfig(providerName: string): Promise<Record<string, unknown> | null> {
    if (!ProviderFactory.supabase) {
      throw new Error('ProviderFactory not initialized');
    }
    
    const { data: provider, error } = await ProviderFactory.supabase
      .from('integration_providers')
      .select('id, is_enabled')
      .eq('provider_name', providerName)
      .single();
    
    if (error || !provider || !provider.is_enabled) {
      return null;
    }
    
    const { data: config, error: configError } = await ProviderFactory.supabase
      .from('integration_configs')
      .select('config, credentials')
      .eq('provider_id', provider.id)
      .eq('workspace_id', null)
      .eq('is_active', true)
      .single();
    
    if (configError || !config) {
      return null;
    }
    
    return {
      ...config.config,
      ...config.credentials,  // Already decrypted by the query
    };
  }
}
```

---

## Health Check System

All providers automatically run health checks on a schedule.

```typescript
// src/lib/providers/HealthCheckService.ts

class HealthCheckService {
  private static instance: HealthCheckService;
  private interval: NodeJS.Timeout | null = null;
  private checkInterval: number = 300000; // 5 minutes
  
  private constructor() {}
  
  public static getInstance(): HealthCheckService {
    if (!HealthCheckService.instance) {
      HealthCheckService.instance = new HealthCheckService();
    }
    return HealthCheckService.instance;
  }
  
  public start(): void {
    if (this.interval) return;
    
    // Run immediately
    this.runHealthChecks();
    
    // Then on interval
    this.interval = setInterval(() => {
      this.runHealthChecks();
    }, this.checkInterval);
  }
  
  public stop(): void {
    if (this.interval) {
      clearInterval(this.interval);
      this.interval = null;
    }
  }
  
  private async runHealthChecks(): Promise<void> {
    try {
      const providers = Object.keys(providerRegistry);
      
      for (const providerName of providers) {
        try {
          const provider = await ProviderFactory.getProvider(providerName);
          if (provider && provider.isEnabled) {
            const result = await provider.healthCheck();
            await this.updateHealthStatus(providerName, result);
          }
        } catch (error) {
          console.error(`Health check failed for ${providerName}:`, error);
          await this.updateHealthStatus(providerName, {
            status: 'down',
            latency: 0,
            checkedAt: new Date(),
            error: error instanceof Error ? error.message : 'Unknown error',
          });
        }
      }
    } catch (error) {
      console.error('Health check service error:', error);
    }
  }
  
  private async updateHealthStatus(providerName: string, result: HealthCheckResult): Promise<void> {
    if (!ProviderFactory.supabase) return;
    
    await ProviderFactory.supabase
      .from('integration_providers')
      .update({
        health_status: result.status,
        last_health_check: result.checkedAt.toISOString(),
        last_health_check_error: result.error || null,
      })
      .eq('provider_name', providerName);
  }
}
```

---

## Error Handling

All providers implement consistent error handling.

### Provider Errors

```typescript
class ProviderError extends Error {
  constructor(
    message: string,
    public readonly providerName: string,
    public readonly code: ProviderErrorCode,
    public readonly details?: Record<string, unknown>
  ) {
    super(message);
    this.name = 'ProviderError';
  }
}

type ProviderErrorCode = 
  | 'PROVIDER_DISABLED'
  | 'PROVIDER_NOT_CONFIGURED'
  | 'INVALID_CREDENTIALS'
  | 'RATE_LIMITED'
  | 'NETWORK_ERROR'
  | 'API_ERROR'
  | 'VALIDATION_ERROR'
  | 'NOT_IMPLEMENTED'
  | 'UNKNOWN_ERROR';
```

### Error Handling in Methods

```typescript
async createPaymentIntent(params: CreatePaymentIntentParams): Promise<CreatePaymentIntentResult> {
  if (!this.isEnabled) {
    throw new ProviderError(
      'Provider is disabled',
      this.providerName,
      'PROVIDER_DISABLED'
    );
  }
  
  if (!this.config.integrationId || !this.credentials.apiKey) {
    throw new ProviderError(
      'Provider not configured',
      this.providerName,
      'PROVIDER_NOT_CONFIGURED'
    );
  }
  
  try {
    // Make API call
    const response = await this.makeApiCall('/payment_intent', {
      method: 'POST',
      body: params,
    });
    
    if (!response.ok) {
      throw new ProviderError(
        `API returned error: ${response.statusText}`,
        this.providerName,
        'API_ERROR',
        { status: response.status, body: await response.text() }
      );
    }
    
    return await response.json();
  } catch (error) {
    if (error instanceof ProviderError) {
      throw error;
    }
    
    if (error instanceof Error) {
      if (error.message.includes('ECONNREFUSED') || error.message.includes('ETIMEDOUT')) {
        throw new ProviderError(
          'Network error',
          this.providerName,
          'NETWORK_ERROR',
          { originalError: error.message }
        );
      }
      
      if (error.message.includes('429')) {
        throw new ProviderError(
          'Rate limited',
          this.providerName,
          'RATE_LIMITED'
        );
      }
    }
    
    throw new ProviderError(
      'Unknown error',
      this.providerName,
      'UNKNOWN_ERROR',
      { originalError: error }
    );
  }
}
```

---

## Fallback System

When a primary provider fails, automatically fall back to secondary providers.

```typescript
// src/lib/providers/FallbackService.ts

class FallbackService {
  private static instance: FallbackService;
  
  private constructor() {}
  
  public static getInstance(): FallbackService {
    if (!FallbackService.instance) {
      FallbackService.instance = new FallbackService();
    }
    return FallbackService.instance;
  }
  
  async executeWithFallback<T>(
    type: ProviderType,
    method: string,
    args: unknown[],
    options?: {
      maxRetries?: number;
      retryDelay?: number;
    }
  ): Promise<T> {
    const { maxRetries = 3, retryDelay = 1000 } = options || {};
    
    // Get all enabled providers of this type, ordered by priority
    const providers = await ProviderFactory.getAllProviders(type);
    
    if (providers.length === 0) {
      throw new Error(`No providers available for type: ${type}`);
    }
    
    let lastError: Error | undefined;
    
    for (let attempt = 0; attempt < maxRetries; attempt++) {
      for (const provider of providers) {
        try {
          // @ts-ignore - Dynamic method call
          const methodFn = provider[method];
          if (typeof methodFn !== 'function') {
            throw new Error(`Method '${method}' not implemented by provider '${provider.providerName}'`);
          }
          
          // @ts-ignore
          return await methodFn(...args);
        } catch (error) {
          lastError = error instanceof Error ? error : new Error(String(error));
          console.warn(`Provider '${provider.providerName}' failed:`, lastError);
          
          // If this was the last provider, wait before retrying
          if (provider === providers[providers.length - 1] && attempt < maxRetries - 1) {
            await new Promise((resolve) => setTimeout(resolve, retryDelay * (attempt + 1)));
          }
        }
      }
    }
    
    throw lastError || new Error(`All providers failed for method '${method}'`);
  }
}
```

---

## Usage Examples

### Payments with Fallback

```typescript
import { FallbackService } from '@/lib/providers/FallbackService';

export async function createPayment(amount: number, currency: string) {
  const fallback = FallbackService.getInstance();
  
  return fallback.executeWithFallback<{
    clientSecret: string;
    paymentId: string;
  }>(
    'payments',
    'createPaymentIntent',
    [{ amount, currency, metadata: { source: 'marketos' } }]
  );
}
```

### AI Generation with Fallback

```typescript
import { FallbackService } from '@/lib/providers/FallbackService';

export async function generateText(prompt: string) {
  const fallback = FallbackService.getInstance();
  
  return fallback.executeWithFallback<{
    text: string;
    model: string;
    tokensUsed: number;
  }>(
    'ai',
    'complete',
    [{ prompt, temperature: 0.7 }]
  );
}
```

### Storage with Fallback

```typescript
import { FallbackService } from '@/lib/providers/FallbackService';

export async function uploadFile(file: Buffer, path: string) {
  const fallback = FallbackService.getInstance();
  
  return fallback.executeWithFallback<{
    url: string;
    path: string;
    size: number;
  }>(
    'storage',
    'upload',
    [{ file, path, contentType: 'image/jpeg', public: true }]
  );
}
```

---

## Provider Implementation Checklist

Each new provider implementation must:

- [ ] Extend the correct provider interface (PaymentsProvider, AIProvider, etc.)
- [ ] Implement all required methods
- [ ] Define configuration schema (JSONSchema)
- [ ] Define form fields (FormField[])
- [ ] Implement healthCheck()
- [ ] Implement testConnection()
- [ ] Handle errors with ProviderError
- [ ] Support encryption for sensitive fields
- [ ] Be registered in ProviderFactory
- [ ] Have unit tests
- [ ] Have documentation

---

## Success Criteria

The Integration Standard is complete when:

1. ✅ All existing providers (Paymob, Meta, Cloudinary, etc.) implement the interface
2. ✅ All provider configurations are stored in database
3. ✅ All sensitive values are encrypted
4. ✅ Health checks run automatically
5. ✅ Test connection works for all providers
6. ✅ Fallback system works across all provider types
7. ✅ Switching providers requires only Settings changes
8. ✅ Error handling is consistent across all providers
9. ✅ New providers can be added without modifying existing code
