import { PrismaClient } from '@prisma/client'
import bcrypt from 'bcryptjs'

const prisma = new PrismaClient()

async function main() {
  const adminEmail = process.env.ADMIN_EMAIL || 'admin@marketos.local'
  const adminPassword = process.env.ADMIN_PASSWORD || 'changeme123'

  const existing = await prisma.user.findUnique({ where: { email: adminEmail } })

  let adminId: string

  if (!existing) {
    const passwordHash = await bcrypt.hash(adminPassword, 12)
    const user = await prisma.user.create({
      data: {
        email: adminEmail,
        passwordHash,
        displayName: 'System Admin',
        isAdmin: true,
        emailVerified: true,
        metadata: {},
      },
    })
    adminId = user.id

    await prisma.profile.create({
      data: { userId: user.id, displayName: 'System Admin', isAdmin: true },
    })

    console.log(`Created admin user: ${adminEmail}`)
  } else {
    adminId = existing.id
    console.log(`Admin user already exists: ${adminEmail}`)
  }

  const plans = [
    {
      name: 'free',
      priceEgp: 0,
      workspaceLimit: 3,
      postsPerMonth: 30,
      storageMb: 500, channelsLimit: 100,
      isActive: true,
      trialDays: 0,
      sortOrder: 0,
      features: { workspaces: 3, storageMb: 500, channelsLimit: 100 },
    },
    {
      name: 'pro',
      priceEgp: 150,
      priceEgpAnnual: 999,
      workspaceLimit: 10,
      postsPerMonth: 500,
      storageMb: 10240, channelsLimit: 100,
      isActive: true,
      trialDays: 14,
      sortOrder: 1,
      features: { workspaces: 10, storageMb: 10240, channelsLimit: 100 },
    },
    {
      name: 'team',
      priceEgp: 900,
      workspaceLimit: 25,
      postsPerMonth: 5000,
      storageMb: 5120, channelsLimit: 1000,
      isActive: false,
      trialDays: 14,
      sortOrder: 2,
      features: { workspaces: 25, storageMb: 5120, channelsLimit: 1000 },
    },
  ]

  for (const plan of plans) {
    const existingPlan = await prisma.plan.findFirst({ where: { name: plan.name } })
    if (existingPlan) {
      await prisma.plan.update({
        where: { id: existingPlan.id },
        data: plan,
      })
    } else {
      await prisma.plan.create({ data: plan })
    }
  }
  console.log(`Synchronized ${plans.length} plans`)

  const settings = [
    { key: 'site_name', value: { name: 'MarketOS' }, type: 'json', description: 'Site name' },
    {
      key: 'signups_enabled',
      value: { enabled: true },
      type: 'json',
      description: 'Signups enabled',
    },
    {
      key: 'maintenance_mode',
      value: { enabled: false },
      type: 'json',
      description: 'Maintenance mode',
    },
    {
      key: 'subscription.auto_create_free',
      value: { enabled: true },
      type: 'json',
      description: 'Auto create free subscription for workspace',
    },
    {
      key: 'billing.grace_period_days',
      value: { days: 7 },
      type: 'json',
      description: 'Grace period days for billing',
    },
    {
      key: 'whatsapp.upgrade_number',
      value: { number: '' },
      type: 'json',
      description: 'WhatsApp number for manual upgrade requests',
    },
    {
      key: 'billing.annual_discount_pct',
      value: { pct: 44 },
      type: 'json',
      description: 'Annual discount percentage',
    },
    {
      key: 'WHATSAPP_NUMBER',
      value: { number: '201223789179' },
      type: 'json',
      description: 'WhatsApp number for manual Pro subscription requests',
    },
    {
      key: 'PLAN_PRO_MONTHLY_PRICE',
      value: { price: '150' },
      type: 'json',
      description: 'Pro plan monthly price in EGP',
    },
    {
      key: 'PLAN_PRO_ANNUAL_PRICE',
      value: { price: '999' },
      type: 'json',
      description: 'Pro plan annual price in EGP',
    },
    {
      key: 'PLAN_PRO_ANNUAL_SAVINGS',
      value: { pct: '44' },
      type: 'json',
      description: 'Pro plan annual savings percentage',
    },
    {
      key: 'PLAN_PRO_MONTHLY_LABEL',
      value: { label: 'شهري' },
      type: 'json',
      description: 'Pro plan monthly billing label',
    },
    {
      key: 'PLAN_PRO_ANNUAL_LABEL',
      value: { label: 'سنوي' },
      type: 'json',
      description: 'Pro plan annual billing label',
    },
  ]

  for (const s of settings) {
    await prisma.systemSetting.upsert({
      where: { key: s.key },
      update: { value: s.value, type: s.type, description: s.description },
      create: s,
    })
  }
  console.log(`Synchronized ${settings.length} system settings`)

  void adminId
}

main()
  .catch((e) => {
    console.error(e)
    process.exit(1)
  })
  .finally(async () => {
    await prisma.$disconnect()
  })
