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

  const existingPlans = await prisma.plan.count()
  if (existingPlans === 0) {
    const plans = [
      {
        name: 'free',
        priceEgp: 0,
        workspaceLimit: 1,
        postsPerMonth: 30,
        aiGenerationsPerDay: 50,
        storageMb: 500,
        hasPublishing: false,
        isActive: true,
        trialDays: 0,
        sortOrder: 0,
        features: { workspaces: 1, aiCredits: 50, storageMb: 500 },
      },
      {
        name: 'pro',
        priceEgp: 350,
        workspaceLimit: 5,
        postsPerMonth: 500,
        aiGenerationsPerDay: 1000,
        storageMb: 10000,
        hasPublishing: true,
        isActive: true,
        trialDays: 14,
        sortOrder: 1,
        features: { workspaces: 5, aiCredits: 1000, storageMb: 10000 },
      },
      {
        name: 'team',
        priceEgp: 900,
        workspaceLimit: 25,
        postsPerMonth: 5000,
        aiGenerationsPerDay: 5000,
        storageMb: 50000,
        hasPublishing: true,
        isActive: true,
        trialDays: 14,
        sortOrder: 2,
        features: { workspaces: 25, aiCredits: 5000, storageMb: 50000 },
      },
    ]

    for (const plan of plans) {
      await prisma.plan.create({ data: plan })
    }
    console.log(`Seeded ${plans.length} plans`)
  } else {
    console.log('Plans already seeded')
  }

  const generalSettings = await prisma.systemSetting.count()
  if (generalSettings === 0) {
    await prisma.systemSetting.createMany({
      data: [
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
      ],
    })
    console.log('Seeded system settings')
  }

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
