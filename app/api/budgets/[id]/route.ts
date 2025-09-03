import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/db'
import { verifyAuth } from '@/lib/auth'
import { z } from 'zod'

const budgetUpdateSchema = z.object({
  amount: z.number().positive('Budget amount must be positive').optional(),
  period: z.enum(['weekly', 'monthly', 'yearly']).optional(),
  startDate: z.string().datetime().optional(),
  endDate: z.string().datetime().optional(),
  categoryId: z.string().min(1, 'Category is required').optional(),
  isActive: z.boolean().optional(),
}).refine((data) => {
  if (data.startDate && data.endDate) {
    return new Date(data.endDate) > new Date(data.startDate)
  }
  return true
}, {
  message: 'End date must be after start date',
  path: ['endDate'],
})

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { userId } = await verifyAuth(request)
    const { id } = await params
    
    const budget = await db.budget.findFirst({
      where: {
        id,
        userId,
      },
      include: {
        category: true,
      },
    })

    if (!budget) {
      return NextResponse.json(
        { error: 'Budget not found' },
        { status: 404 }
      )
    }

    // Calculate spending for this budget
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

    // Get recent transactions for this budget
    const recentTransactions = await db.transaction.findMany({
      where: {
        userId,
        categoryId: budget.categoryId,
        type: 'EXPENSE',
        date: {
          gte: budget.startDate,
          lte: budget.endDate,
        },
      },
      include: {
        account: true,
      },
      orderBy: { date: 'desc' },
      take: 10,
    })

    const budgetWithDetails = {
      ...budget,
      spent: spending._sum.amount || 0,
      remaining: budget.amount - (spending._sum.amount || 0),
      percentageUsed: ((spending._sum.amount || 0) / budget.amount) * 100,
      recentTransactions,
    }

    return NextResponse.json(budgetWithDetails)
  } catch (error) {
    console.error('Error fetching budget:', error)
    return NextResponse.json(
      { error: 'Failed to fetch budget' },
      { status: 500 }
    )
  }
}

export async function PUT(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { userId } = await verifyAuth(request)
    const body = await request.json()
    const { id } = await params
    
    const validatedData = budgetUpdateSchema.parse(body)
    
    // Check if budget exists and belongs to user
    const existingBudget = await db.budget.findFirst({
      where: {
        id,
        userId,
      },
    })

    if (!existingBudget) {
      return NextResponse.json(
        { error: 'Budget not found' },
        { status: 404 }
      )
    }

    // Verify category belongs to user and is expense type if categoryId is being updated
    if (validatedData.categoryId) {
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
      const newPeriod = validatedData.period || existingBudget.period
      const newStartDate = validatedData.startDate ? new Date(validatedData.startDate) : existingBudget.startDate
      const newEndDate = validatedData.endDate ? new Date(validatedData.endDate) : existingBudget.endDate

      const conflictingBudget = await db.budget.findFirst({
        where: {
          userId,
          categoryId: validatedData.categoryId,
          period: newPeriod,
          isActive: true,
          id: { not: id },
          // Check if date ranges overlap
          OR: [
            {
              startDate: {
                lte: newEndDate,
              },
              endDate: {
                gte: newStartDate,
              },
            },
          ],
        },
      })

      if (conflictingBudget) {
        return NextResponse.json(
          { error: 'Active budget already exists for this category and period with overlapping dates' },
          { status: 409 }
        )
      }
    }

    const budget = await db.budget.update({
      where: { id },
      data: {
        ...validatedData,
        ...(validatedData.startDate && { startDate: new Date(validatedData.startDate) }),
        ...(validatedData.endDate && { endDate: new Date(validatedData.endDate) }),
      },
      include: {
        category: true,
      },
    })

    // Calculate spending for updated budget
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

    return NextResponse.json(budgetWithSpending)
  } catch (error) {
    console.error('Error updating budget:', error)
    
    if (error instanceof z.ZodError) {
      return NextResponse.json(
        { error: 'Validation failed', details: error.issues },
        { status: 400 }
      )
    }
    
    return NextResponse.json(
      { error: 'Failed to update budget' },
      { status: 500 }
    )
  }
}

export async function DELETE(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { userId } = await verifyAuth(request)
    const { id } = await params
    
    // Check if budget exists and belongs to user
    const existingBudget = await db.budget.findFirst({
      where: {
        id,
        userId,
      },
    })

    if (!existingBudget) {
      return NextResponse.json(
        { error: 'Budget not found' },
        { status: 404 }
      )
    }

    // Delete the budget
    await db.budget.delete({
      where: { id },
    })

    return NextResponse.json({
      message: 'Budget deleted successfully',
    })
  } catch (error) {
    console.error('Error deleting budget:', error)
    return NextResponse.json(
      { error: 'Failed to delete budget' },
      { status: 500 }
    )
  }
}