import { PrismaClient } from '../lib/generated/prisma'
import bcrypt from 'bcryptjs'

const prisma = new PrismaClient()

async function main() {
  console.log('🌱 Seeding database with test data...')
  
  // Create a test user
  const hashedPassword = await bcrypt.hash('password123', 10)
  
  const user = await prisma.user.upsert({
    where: { email: 'test@example.com' },
    update: {},
    create: {
      email: 'test@example.com',
      password: hashedPassword,
      name: 'Test User',
    },
  })
  
  console.log('✅ Created test user:', user.email)
  
  // Create accounts for the test user
  const checkingAccount = await prisma.account.upsert({
    where: { 
      id: 'checking-' + user.id
    },
    update: {},
    create: {
      id: 'checking-' + user.id,
      userId: user.id,
      name: 'Main Checking',
      type: 'CHECKING',
      balance: 5000.00,
      currency: 'USD',
    },
  })
  
  const savingsAccount = await prisma.account.upsert({
    where: { 
      id: 'savings-' + user.id
    },
    update: {},
    create: {
      id: 'savings-' + user.id,
      userId: user.id,
      name: 'Emergency Savings',
      type: 'SAVINGS',
      balance: 10000.00,
      currency: 'USD',
    },
  })
  
  const creditCard = await prisma.account.upsert({
    where: { 
      id: 'credit-' + user.id
    },
    update: {},
    create: {
      id: 'credit-' + user.id,
      userId: user.id,
      name: 'Credit Card',
      type: 'CREDIT_CARD',
      balance: -1500.00,
      currency: 'USD',
    },
  })
  
  const cashAccount = await prisma.account.upsert({
    where: { 
      id: 'cash-' + user.id
    },
    update: {},
    create: {
      id: 'cash-' + user.id,
      userId: user.id,
      name: 'Cash Wallet',
      type: 'CASH',
      balance: 250.00,
      currency: 'USD',
    },
  })
  
  console.log('✅ Created accounts:', [checkingAccount.name, savingsAccount.name, creditCard.name, cashAccount.name])
  
  // Create categories for the test user
  const expenseCategories = await Promise.all([
    prisma.category.upsert({
      where: {
        userId_name: {
          userId: user.id,
          name: 'Food & Dining'
        }
      },
      update: {},
      create: {
        userId: user.id,
        name: 'Food & Dining',
        type: 'EXPENSE',
        color: '#ef4444',
        icon: '🍽️',
      },
    }),
    prisma.category.upsert({
      where: {
        userId_name: {
          userId: user.id,
          name: 'Transportation'
        }
      },
      update: {},
      create: {
        userId: user.id,
        name: 'Transportation',
        type: 'EXPENSE',
        color: '#3b82f6',
        icon: '🚗',
      },
    }),
    prisma.category.upsert({
      where: {
        userId_name: {
          userId: user.id,
          name: 'Shopping'
        }
      },
      update: {},
      create: {
        userId: user.id,
        name: 'Shopping',
        type: 'EXPENSE',
        color: '#8b5cf6',
        icon: '🛍️',
      },
    }),
    prisma.category.upsert({
      where: {
        userId_name: {
          userId: user.id,
          name: 'Entertainment'
        }
      },
      update: {},
      create: {
        userId: user.id,
        name: 'Entertainment',
        type: 'EXPENSE',
        color: '#ec4899',
        icon: '🎬',
      },
    }),
    prisma.category.upsert({
      where: {
        userId_name: {
          userId: user.id,
          name: 'Bills & Utilities'
        }
      },
      update: {},
      create: {
        userId: user.id,
        name: 'Bills & Utilities',
        type: 'EXPENSE',
        color: '#f59e0b',
        icon: '💡',
      },
    }),
    prisma.category.upsert({
      where: {
        userId_name: {
          userId: user.id,
          name: 'Healthcare'
        }
      },
      update: {},
      create: {
        userId: user.id,
        name: 'Healthcare',
        type: 'EXPENSE',
        color: '#10b981',
        icon: '🏥',
      },
    }),
    prisma.category.upsert({
      where: {
        userId_name: {
          userId: user.id,
          name: 'Rent/Mortgage'
        }
      },
      update: {},
      create: {
        userId: user.id,
        name: 'Rent/Mortgage',
        type: 'EXPENSE',
        color: '#dc2626',
        icon: '🏠',
      },
    }),
  ])
  
  const incomeCategories = await Promise.all([
    prisma.category.upsert({
      where: {
        userId_name: {
          userId: user.id,
          name: 'Salary'
        }
      },
      update: {},
      create: {
        userId: user.id,
        name: 'Salary',
        type: 'INCOME',
        color: '#22c55e',
        icon: '💰',
      },
    }),
    prisma.category.upsert({
      where: {
        userId_name: {
          userId: user.id,
          name: 'Freelance'
        }
      },
      update: {},
      create: {
        userId: user.id,
        name: 'Freelance',
        type: 'INCOME',
        color: '#3b82f6',
        icon: '💻',
      },
    }),
    prisma.category.upsert({
      where: {
        userId_name: {
          userId: user.id,
          name: 'Investment'
        }
      },
      update: {},
      create: {
        userId: user.id,
        name: 'Investment',
        type: 'INCOME',
        color: '#8b5cf6',
        icon: '📈',
      },
    }),
  ])
  
  console.log('✅ Created categories:', [...expenseCategories, ...incomeCategories].length)
  
  // Create sample transactions
  const now = new Date()
  const salaryCategory = incomeCategories.find(c => c.name === 'Salary')!
  const rentCategory = expenseCategories.find(c => c.name === 'Rent/Mortgage')!
  const foodCategory = expenseCategories.find(c => c.name === 'Food & Dining')!
  const transportCategory = expenseCategories.find(c => c.name === 'Transportation')!
  
  const transactions = await Promise.all([
    prisma.transaction.create({
      data: {
        userId: user.id,
        accountId: checkingAccount.id,
        categoryId: salaryCategory.id,
        amount: 3500.00,
        type: 'INCOME',
        description: 'Monthly salary',
        date: new Date(now.getFullYear(), now.getMonth(), 1),
      },
    }),
    prisma.transaction.create({
      data: {
        userId: user.id,
        accountId: checkingAccount.id,
        categoryId: rentCategory.id,
        amount: 1200.00,
        type: 'EXPENSE',
        description: 'Monthly rent payment',
        date: new Date(now.getFullYear(), now.getMonth(), 5),
      },
    }),
    prisma.transaction.create({
      data: {
        userId: user.id,
        accountId: creditCard.id,
        categoryId: foodCategory.id,
        amount: 150.00,
        type: 'EXPENSE',
        description: 'Weekly grocery shopping',
        date: new Date(now.getFullYear(), now.getMonth(), now.getDate() - 2),
      },
    }),
    prisma.transaction.create({
      data: {
        userId: user.id,
        accountId: cashAccount.id,
        categoryId: foodCategory.id,
        amount: 45.00,
        type: 'EXPENSE',
        description: 'Lunch with friends',
        date: new Date(now.getFullYear(), now.getMonth(), now.getDate() - 1),
      },
    }),
    prisma.transaction.create({
      data: {
        userId: user.id,
        accountId: checkingAccount.id,
        categoryId: transportCategory.id,
        amount: 75.00,
        type: 'EXPENSE',
        description: 'Gas for the month',
        date: new Date(now.getFullYear(), now.getMonth(), now.getDate() - 3),
      },
    }),
  ])
  
  console.log('✅ Created sample transactions:', transactions.length)
  console.log('\n📝 Test credentials:')
  console.log('   Email: test@example.com')
  console.log('   Password: password123')
  console.log('\n✅ Seed completed successfully!')

}

main()
  .catch((e) => {
    console.error(e)
    process.exit(1)
  })
  .finally(async () => {
    await prisma.$disconnect()
  })