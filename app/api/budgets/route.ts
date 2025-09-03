import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/db'
import { verifyAuth } from '@/lib/auth'
import { z } from 'zod'

// Validation schema for budget creation/update
const budgetSchema = z.object({
  amount: z.number().positive('Budget amount must be positive'),
  period: z.enum(['weekly', 'monthly', 'yearly']).default('monthly'),
  startDate: z.string().datetime(),
  endDate: z.string().datetime(),
  categoryId: z.string().min(1, 'Category is required'),
}).refine((data) => new Date(data.endDate) > new Date(data.startDate), {
  message: 'End date must be after start date',
  path: ['endDate'],
})

export async function GET(request: NextRequest) {
  try {
    const { userId } = await verifyAuth(request)
    const { searchParams } = new URL(request.url)
    
    const period = searchParams.get('period')
    const isActive = searchParams.get('isActive')
    const categoryId = searchParams.get('categoryId')
    
    // Build where clause
    const where: any = {
      userId,
      ...(period && { period }),
      ...(isActive !== null && { isActive: isActive === 'true' }),
      ...(categoryId && { categoryId }),
    }
    
    const budgets = await db.budget.findMany({
      where,
      include: {
        category: true,
      },
      orderBy: { createdAt: 'desc' },
    })

    // Calculate spending for each budget
    const budgetsWithSpending = await Promise.all(
      budgets.map(async (budget) => {
        const spending = await db.transaction.aggregate({
          where: {
            userId,
            categoryId: budget.categoryId,
            type: 'EXPENSE',
            date: {
              gte: budget.startDate,
              lte: budget.endDate,
            },
          },
          _sum: {
            amount: true,
          },
        })

        return {
          ...budget,
          spent: spending._sum.amount || 0,
          remaining: budget.amount - (spending._sum.amount || 0),
          percentageUsed: ((spending._sum.amount || 0) / budget.amount) * 100,
        }
      })
    )

    return NextResponse.json(budgetsWithSpending)
  } catch (error) {
    console.error('Error fetching budgets:', error)
    return NextResponse.json(
      { error: 'Failed to fetch budgets' },
      { status: 500 }
    )
  }
}

export async function POST(request: NextRequest) {
  try {
    const { userId } = await verifyAuth(request)
    const body = await request.json()
    
    const validatedData = budgetSchema.parse(body)
    
    // Verify category belongs to user and is expense type
    const category = await db.category.findFirst({
      where: {
        id: validatedData.categoryId,
        userId,
        type: 'EXPENSE',
        isActive: true,
      },
    })

    if (!category) {
      return NextResponse.json(
        { error: 'Category not found, inactive, or not an expense category' },
        { status: 400 }
      )
    }

    // Check for existing active budget for the same category and period
    const existingBudget = await db.budget.findFirst({
      where: {
        userId,
        categoryId: validatedData.categoryId,
        period: validatedData.period,
        isActive: true,
        // Check if date ranges overlap
        OR: [
          {
            startDate: {
              lte: new Date(validatedData.endDate),
            },
            endDate: {
              gte: new Date(validatedData.startDate),
            },
          },
        ],
      },
    })

    if (existingBudget) {
      return NextResponse.json(
        { error: 'Active budget already exists for this category and period with overlapping dates' },
        { status: 409 }
      )
    }
    
    const budget = await db.budget.create({
      data: {
        ...validatedData,
        startDate: new Date(validatedData.startDate),
        endDate: new Date(validatedData.endDate),
        userId,
      },
      include: {
        category: true,
      },
    })

    // Calculate initial spending
    const spending = await db.transaction.aggregate({
      where: {
        userId,
        categoryId: budget.categoryId,
        type: 'EXPENSE',
        date: {
          gte: budget.startDate,
          lte: budget.endDate,
        },
      },
      _sum: {
        amount: true,
      },
    })

    const budgetWithSpending = {
      ...budget,
      spent: spending._sum.amount || 0,
      remaining: budget.amount - (spending._sum.amount || 0),
      percentageUsed: ((spending._sum.amount || 0) / budget.amount) * 100,
    }

    return NextResponse.json(budgetWithSpending, { status: 201 })
  } catch (error) {
    console.error('Error creating budget:', error)
    
    if (error instanceof z.ZodError) {
      return NextResponse.json(
        { error: 'Validation failed', details: error.issues },
        { status: 400 }
      )
    }
    
    return NextResponse.json(
      { error: 'Failed to create budget' },
      { status: 500 }
    )
  }
}