import { PrismaClient } from '../lib/generated/prisma'

const prisma = new PrismaClient()

const defaultExpenseCategories = [
  { name: 'Food & Dining', color: '#ef4444', icon: 'UtensilsCrossed' },
  { name: 'Transportation', color: '#3b82f6', icon: 'Car' },
  { name: 'Shopping', color: '#8b5cf6', icon: 'ShoppingBag' },
  { name: 'Entertainment', color: '#ec4899', icon: 'Gamepad2' },
  { name: 'Bills & Utilities', color: '#f59e0b', icon: 'Receipt' },
  { name: 'Healthcare', color: '#10b981', icon: 'Heart' },
  { name: 'Education', color: '#06b6d4', icon: 'GraduationCap' },
  { name: 'Travel', color: '#84cc16', icon: 'Plane' },
  { name: 'Home & Garden', color: '#f97316', icon: 'Home' },
  { name: 'Personal Care', color: '#64748b', icon: 'User' },
]

const defaultIncomeCategories = [
  { name: 'Salary', color: '#22c55e', icon: 'Briefcase' },
  { name: 'Freelance', color: '#3b82f6', icon: 'Laptop' },
  { name: 'Investment', color: '#8b5cf6', icon: 'TrendingUp' },
  { name: 'Business', color: '#f59e0b', icon: 'Building2' },
  { name: 'Gift', color: '#ec4899', icon: 'Gift' },
  { name: 'Other Income', color: '#06b6d4', icon: 'DollarSign' },
]

const defaultTransferCategories = [
  { name: 'Account Transfer', color: '#6b7280', icon: 'ArrowLeftRight' },
]

async function main() {
  console.log('🌱 Seeding database with default categories...')
  
  // This seed script is mainly for reference - in real usage, categories are user-specific
  // and created when users sign up or manually add them
  
  console.log('ℹ️  Note: This seed creates example categories for reference.')
  console.log('ℹ️  In the actual app, categories are user-specific and created per user.')
  
  console.log('\n📝 Example Expense Categories:')
  defaultExpenseCategories.forEach(cat => {
    console.log(`  • ${cat.name} (${cat.color})`)
  })
  
  console.log('\n💰 Example Income Categories:')
  defaultIncomeCategories.forEach(cat => {
    console.log(`  • ${cat.name} (${cat.color})`)
  })
  
  console.log('\n🔄 Example Transfer Categories:')
  defaultTransferCategories.forEach(cat => {
    console.log(`  • ${cat.name} (${cat.color})`)
  })
  
  console.log('\n✅ Seed completed - Categories are created per user in the actual app')
}

main()
  .catch((e) => {
    console.error(e)
    process.exit(1)
  })
  .finally(async () => {
    await prisma.$disconnect()
  })