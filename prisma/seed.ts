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
  
  // Create diverse accounts for the test user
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
      description: 'Primary checking account for daily expenses'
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
      balance: 15000.00,
      currency: 'USD',
      description: 'Emergency fund - 6 months of expenses'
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
      name: 'Visa Rewards Card',
      type: 'CREDIT_CARD',
      balance: 2500.00,
      currency: 'USD',
      description: 'Credit card with 2% cashback on purchases'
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
      description: 'Cash for small purchases and tips'
    },
  })

  const businessSavings = await prisma.account.upsert({
    where: { 
      id: 'business-savings-' + user.id
    },
    update: {},
    create: {
      id: 'business-savings-' + user.id,
      userId: user.id,
      name: 'Business Savings',
      type: 'SAVINGS',
      balance: 8500.00,
      currency: 'USD',
      description: 'Savings for business expenses and taxes'
    },
  })

  const investmentAccount = await prisma.account.upsert({
    where: { 
      id: 'investment-' + user.id
    },
    update: {},
    create: {
      id: 'investment-' + user.id,
      userId: user.id,
      name: 'Investment Portfolio',
      type: 'INVESTMENT',
      balance: 25000.00,
      currency: 'USD',
      description: 'Long-term investment portfolio'
    },
  })
  
  console.log('✅ Created accounts:', [checkingAccount.name, savingsAccount.name, creditCard.name, cashAccount.name, businessSavings.name, investmentAccount.name])
  
  // Create diverse categories for the test user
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
        description: 'Groceries, restaurants, takeout, and dining expenses'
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
        color: '#f59e0b',
        icon: '🚗',
        description: 'Gas, public transport, car maintenance, parking fees'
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
        description: 'Clothes, electronics, personal items, and general shopping'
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
        description: 'Movies, games, concerts, streaming services, hobbies'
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
        color: '#eab308',
        icon: '💡',
        description: 'Electricity, water, internet, phone, insurance bills'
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
        description: 'Doctor visits, medications, health insurance, medical expenses'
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
        description: 'Monthly rent or mortgage payments'
      },
    }),
    prisma.category.upsert({
      where: {
        userId_name: {
          userId: user.id,
          name: 'Education'
        }
      },
      update: {},
      create: {
        userId: user.id,
        name: 'Education',
        type: 'EXPENSE',
        color: '#3b82f6',
        icon: '🎓',
        description: 'Courses, books, training, student loans'
      },
    }),
    prisma.category.upsert({
      where: {
        userId_name: {
          userId: user.id,
          name: 'Travel'
        }
      },
      update: {},
      create: {
        userId: user.id,
        name: 'Travel',
        type: 'EXPENSE',
        color: '#06b6d4',
        icon: '✈️',
        description: 'Flights, hotels, vacation expenses, business travel'
      },
    }),
    prisma.category.upsert({
      where: {
        userId_name: {
          userId: user.id,
          name: 'Personal Care'
        }
      },
      update: {},
      create: {
        userId: user.id,
        name: 'Personal Care',
        type: 'EXPENSE',
        color: '#a855f7',
        icon: '💄',
        description: 'Haircuts, cosmetics, gym membership, personal grooming'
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
        description: 'Monthly salary from full-time employment'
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
        description: 'Income from freelance projects and consulting'
      },
    }),
    prisma.category.upsert({
      where: {
        userId_name: {
          userId: user.id,
          name: 'Investment Returns'
        }
      },
      update: {},
      create: {
        userId: user.id,
        name: 'Investment Returns',
        type: 'INCOME',
        color: '#8b5cf6',
        icon: '📈',
        description: 'Dividends, capital gains, and investment income'
      },
    }),
    prisma.category.upsert({
      where: {
        userId_name: {
          userId: user.id,
          name: 'Side Business'
        }
      },
      update: {},
      create: {
        userId: user.id,
        name: 'Side Business',
        type: 'INCOME',
        color: '#f59e0b',
        icon: '🏢',
        description: 'Income from side business and entrepreneurship'
      },
    }),
    prisma.category.upsert({
      where: {
        userId_name: {
          userId: user.id,
          name: 'Gifts & Refunds'
        }
      },
      update: {},
      create: {
        userId: user.id,
        name: 'Gifts & Refunds',
        type: 'INCOME',
        color: '#ec4899',
        icon: '🎁',
        description: 'Gift money, tax refunds, cashback, and bonuses'
      },
    }),
  ])
  
  // Create transfer category
  const transferCategory = await prisma.category.upsert({
    where: {
      userId_name: {
        userId: user.id,
        name: 'Account Transfer'
      }
    },
    update: {},
    create: {
      userId: user.id,
      name: 'Account Transfer',
      type: 'TRANSFER',
      color: '#6b7280',
      icon: '🔄',
      description: 'Transfers between different accounts'
    },
  })
  
  console.log('✅ Created categories:', [...expenseCategories, ...incomeCategories, transferCategory].length)
  
  // Create sample budgets for different categories
  const now = new Date()
  const currentMonthStart = new Date(now.getFullYear(), now.getMonth(), 1)
  const currentMonthEnd = new Date(now.getFullYear(), now.getMonth() + 1, 0)
  
  const foodCategory = expenseCategories.find(c => c.name === 'Food & Dining')!
  const transportCategory = expenseCategories.find(c => c.name === 'Transportation')!
  const entertainmentCategory = expenseCategories.find(c => c.name === 'Entertainment')!
  const shoppingCategory = expenseCategories.find(c => c.name === 'Shopping')!
  const billsCategory = expenseCategories.find(c => c.name === 'Bills & Utilities')!
  const travelCategory = expenseCategories.find(c => c.name === 'Travel')!
  
  const budgets = await Promise.all([
    prisma.budget.create({
      data: {
        userId: user.id,
        categoryId: foodCategory.id,
        amount: 800.00,
        period: 'monthly',
        startDate: currentMonthStart,
        endDate: currentMonthEnd,
      },
    }),
    prisma.budget.create({
      data: {
        userId: user.id,
        categoryId: transportCategory.id,
        amount: 300.00,
        period: 'monthly',
        startDate: currentMonthStart,
        endDate: currentMonthEnd,
      },
    }),
    prisma.budget.create({
      data: {
        userId: user.id,
        categoryId: entertainmentCategory.id,
        amount: 200.00,
        period: 'monthly',
        startDate: currentMonthStart,
        endDate: currentMonthEnd,
      },
    }),
    prisma.budget.create({
      data: {
        userId: user.id,
        categoryId: shoppingCategory.id,
        amount: 400.00,
        period: 'monthly',
        startDate: currentMonthStart,
        endDate: currentMonthEnd,
      },
    }),
    prisma.budget.create({
      data: {
        userId: user.id,
        categoryId: billsCategory.id,
        amount: 450.00,
        period: 'monthly',
        startDate: currentMonthStart,
        endDate: currentMonthEnd,
      },
    }),
    // Create a yearly travel budget
    prisma.budget.create({
      data: {
        userId: user.id,
        categoryId: travelCategory.id,
        amount: 3000.00,
        period: 'yearly',
        startDate: new Date(now.getFullYear(), 0, 1),
        endDate: new Date(now.getFullYear(), 11, 31),
      },
    }),
  ])
  
  console.log('✅ Created sample budgets:', budgets.length)

  // Create comprehensive sample transactions
  const salaryCategory = incomeCategories.find(c => c.name === 'Salary')!
  const freelanceCategory = incomeCategories.find(c => c.name === 'Freelance')!
  const rentCategory = expenseCategories.find(c => c.name === 'Rent/Mortgage')!
  const healthcareCategory = expenseCategories.find(c => c.name === 'Healthcare')!
  const educationCategory = expenseCategories.find(c => c.name === 'Education')!
  const personalCareCategory = expenseCategories.find(c => c.name === 'Personal Care')!
  
  const transactions = await Promise.all([
    // Income transactions
    prisma.transaction.create({
      data: {
        userId: user.id,
        accountId: checkingAccount.id,
        categoryId: salaryCategory.id,
        amount: 4200.00,
        type: 'INCOME',
        description: 'Monthly salary - November',
        date: new Date(now.getFullYear(), now.getMonth(), 1),
      },
    }),
    prisma.transaction.create({
      data: {
        userId: user.id,
        accountId: checkingAccount.id,
        categoryId: freelanceCategory.id,
        amount: 800.00,
        type: 'INCOME',
        description: 'Web development project',
        date: new Date(now.getFullYear(), now.getMonth(), 15),
      },
    }),
    
    // Regular monthly expenses
    prisma.transaction.create({
      data: {
        userId: user.id,
        accountId: checkingAccount.id,
        categoryId: rentCategory.id,
        amount: 1400.00,
        type: 'EXPENSE',
        description: 'Monthly rent payment',
        date: new Date(now.getFullYear(), now.getMonth(), 3),
      },
    }),
    prisma.transaction.create({
      data: {
        userId: user.id,
        accountId: checkingAccount.id,
        categoryId: billsCategory.id,
        amount: 120.00,
        type: 'EXPENSE',
        description: 'Electricity bill',
        date: new Date(now.getFullYear(), now.getMonth(), 5),
      },
    }),
    prisma.transaction.create({
      data: {
        userId: user.id,
        accountId: checkingAccount.id,
        categoryId: billsCategory.id,
        amount: 85.00,
        type: 'EXPENSE',
        description: 'Internet & phone bill',
        date: new Date(now.getFullYear(), now.getMonth(), 6),
      },
    }),
    prisma.transaction.create({
      data: {
        userId: user.id,
        accountId: checkingAccount.id,
        categoryId: billsCategory.id,
        amount: 180.00,
        type: 'EXPENSE',
        description: 'Health insurance premium',
        date: new Date(now.getFullYear(), now.getMonth(), 8),
      },
    }),
    
    // Food & dining expenses
    prisma.transaction.create({
      data: {
        userId: user.id,
        accountId: creditCard.id,
        categoryId: foodCategory.id,
        amount: 85.50,
        type: 'EXPENSE',
        description: 'Grocery shopping at Whole Foods',
        date: new Date(now.getFullYear(), now.getMonth(), now.getDate() - 7),
      },
    }),
    prisma.transaction.create({
      data: {
        userId: user.id,
        accountId: creditCard.id,
        categoryId: foodCategory.id,
        amount: 45.00,
        type: 'EXPENSE',
        description: 'Dinner at Italian restaurant',
        date: new Date(now.getFullYear(), now.getMonth(), now.getDate() - 5),
      },
    }),
    prisma.transaction.create({
      data: {
        userId: user.id,
        accountId: cashAccount.id,
        categoryId: foodCategory.id,
        amount: 12.50,
        type: 'EXPENSE',
        description: 'Coffee and pastry',
        date: new Date(now.getFullYear(), now.getMonth(), now.getDate() - 2),
      },
    }),
    prisma.transaction.create({
      data: {
        userId: user.id,
        accountId: creditCard.id,
        categoryId: foodCategory.id,
        amount: 120.00,
        type: 'EXPENSE',
        description: 'Weekly groceries',
        date: new Date(now.getFullYear(), now.getMonth(), now.getDate() - 1),
      },
    }),
    
    // Transportation expenses
    prisma.transaction.create({
      data: {
        userId: user.id,
        accountId: creditCard.id,
        categoryId: transportCategory.id,
        amount: 65.00,
        type: 'EXPENSE',
        description: 'Gas station fill-up',
        date: new Date(now.getFullYear(), now.getMonth(), now.getDate() - 8),
      },
    }),
    prisma.transaction.create({
      data: {
        userId: user.id,
        accountId: checkingAccount.id,
        categoryId: transportCategory.id,
        amount: 25.00,
        type: 'EXPENSE',
        description: 'Uber ride to airport',
        date: new Date(now.getFullYear(), now.getMonth(), now.getDate() - 10),
      },
    }),
    prisma.transaction.create({
      data: {
        userId: user.id,
        accountId: cashAccount.id,
        categoryId: transportCategory.id,
        amount: 8.50,
        type: 'EXPENSE',
        description: 'Subway fare',
        date: new Date(now.getFullYear(), now.getMonth(), now.getDate() - 3),
      },
    }),
    
    // Entertainment expenses (some over budget)
    prisma.transaction.create({
      data: {
        userId: user.id,
        accountId: creditCard.id,
        categoryId: entertainmentCategory.id,
        amount: 15.99,
        type: 'EXPENSE',
        description: 'Netflix subscription',
        date: new Date(now.getFullYear(), now.getMonth(), 10),
      },
    }),
    prisma.transaction.create({
      data: {
        userId: user.id,
        accountId: creditCard.id,
        categoryId: entertainmentCategory.id,
        amount: 85.00,
        type: 'EXPENSE',
        description: 'Concert tickets',
        date: new Date(now.getFullYear(), now.getMonth(), now.getDate() - 12),
      },
    }),
    prisma.transaction.create({
      data: {
        userId: user.id,
        accountId: cashAccount.id,
        categoryId: entertainmentCategory.id,
        amount: 35.00,
        type: 'EXPENSE',
        description: 'Movie tickets and popcorn',
        date: new Date(now.getFullYear(), now.getMonth(), now.getDate() - 4),
      },
    }),
    prisma.transaction.create({
      data: {
        userId: user.id,
        accountId: creditCard.id,
        categoryId: entertainmentCategory.id,
        amount: 120.00,
        type: 'EXPENSE',
        description: 'Video game and accessories',
        date: new Date(now.getFullYear(), now.getMonth(), now.getDate() - 6),
      },
    }),
    
    // Shopping expenses
    prisma.transaction.create({
      data: {
        userId: user.id,
        accountId: creditCard.id,
        categoryId: shoppingCategory.id,
        amount: 89.99,
        type: 'EXPENSE',
        description: 'Amazon online order',
        date: new Date(now.getFullYear(), now.getMonth(), now.getDate() - 9),
      },
    }),
    prisma.transaction.create({
      data: {
        userId: user.id,
        accountId: creditCard.id,
        categoryId: shoppingCategory.id,
        amount: 150.00,
        type: 'EXPENSE',
        description: 'New winter jacket',
        date: new Date(now.getFullYear(), now.getMonth(), now.getDate() - 14),
      },
    }),
    
    // Healthcare expenses
    prisma.transaction.create({
      data: {
        userId: user.id,
        accountId: checkingAccount.id,
        categoryId: healthcareCategory.id,
        amount: 40.00,
        type: 'EXPENSE',
        description: 'Doctor visit copay',
        date: new Date(now.getFullYear(), now.getMonth(), now.getDate() - 20),
      },
    }),
    prisma.transaction.create({
      data: {
        userId: user.id,
        accountId: creditCard.id,
        categoryId: healthcareCategory.id,
        amount: 25.99,
        type: 'EXPENSE',
        description: 'Prescription medication',
        date: new Date(now.getFullYear(), now.getMonth(), now.getDate() - 18),
      },
    }),
    
    // Personal care and education
    prisma.transaction.create({
      data: {
        userId: user.id,
        accountId: cashAccount.id,
        categoryId: personalCareCategory.id,
        amount: 45.00,
        type: 'EXPENSE',
        description: 'Haircut and styling',
        date: new Date(now.getFullYear(), now.getMonth(), now.getDate() - 16),
      },
    }),
    prisma.transaction.create({
      data: {
        userId: user.id,
        accountId: creditCard.id,
        categoryId: educationCategory.id,
        amount: 29.99,
        type: 'EXPENSE',
        description: 'Online course subscription',
        date: new Date(now.getFullYear(), now.getMonth(), 12),
      },
    }),
    
    // Travel expense (part of yearly budget)
    prisma.transaction.create({
      data: {
        userId: user.id,
        accountId: creditCard.id,
        categoryId: travelCategory.id,
        amount: 450.00,
        type: 'EXPENSE',
        description: 'Flight to conference',
        date: new Date(now.getFullYear(), now.getMonth(), now.getDate() - 25),
      },
    }),
    
    // Account transfers
    prisma.transaction.create({
      data: {
        userId: user.id,
        accountId: checkingAccount.id,
        categoryId: transferCategory.id,
        amount: 500.00,
        type: 'TRANSFER',
        description: 'Transfer to emergency savings',
        date: new Date(now.getFullYear(), now.getMonth(), now.getDate() - 15),
      },
    }),
  ])
  
  console.log('✅ Created comprehensive transactions:', transactions.length)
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