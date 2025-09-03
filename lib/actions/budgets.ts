'use server'

import { revalidatePath } from 'next/cache'
import { redirect } from 'next/navigation'
import { db } from '@/db'
import { getAuthUser } from '@/lib/auth'
import { z } from 'zod'

const budgetSchema = z.object({
  amount: z.number().positive('Budget amount must be positive'),
  period: z.enum(['weekly', 'monthly', 'yearly']).default('monthly'),
  startDate: z.date(),
  endDate: z.date(),
  categoryId: z.string().min(1, 'Category is required'),
}).refine((data) => data.endDate > data.startDate, {
  message: 'End date must be after start date',
  path: ['endDate'],
})

const budgetUpdateSchema = budgetSchema.partial()

export async function createBudget(formData: FormData) {
  const user = await getAuthUser()
  if (!user) {
    redirect('/login')
  }

  try {
    const data = {
      amount: parseFloat(formData.get('amount') as string),
      period: formData.get('period') as 'weekly' | 'monthly' | 'yearly' || 'monthly',
      startDate: new Date(formData.get('startDate') as string),
      endDate: new Date(formData.get('endDate') as string),
      categoryId: formData.get('categoryId') as string,
    }

    const validatedData = budgetSchema.parse(data)

    // Verify category belongs to user and is expense type
    const category = await db.category.findFirst({
      where: {
        id: validatedData.categoryId,
        userId: user.userId,
        type: 'EXPENSE',
        isActive: true,
      },
    })

    if (!category) {
      throw new Error('Category not found, inactive, or not an expense category')
    }

    // Check for existing active budget for the same category and period
    const existingBudget = await db.budget.findFirst({
      where: {
        userId: user.userId,
        categoryId: validatedData.categoryId,
        period: validatedData.period,
        isActive: true,
        // Check if date ranges overlap
        OR: [
          {
            startDate: {
              lte: validatedData.endDate,
            },
            endDate: {
              gte: validatedData.startDate,
            },
          },
        ],
      },
    })

    if (existingBudget) {
      throw new Error('Active budget already exists for this category and period with overlapping dates')
    }

    await db.budget.create({
      data: {
        ...validatedData,
        userId: user.userId,
      },
    })

    revalidatePath('/dashboard')
    revalidatePath('/budgets')
  } catch (error) {
    console.error('Error creating budget:', error)
    throw new Error(error instanceof Error ? error.message : 'Failed to create budget')
  }
}

export async function updateBudget(id: string, formData: FormData) {
  const user = await getAuthUser()
  if (!user) {
    redirect('/login')
  }

  try {
    // Check if budget exists and belongs to user
    const existingBudget = await db.budget.findFirst({
      where: {
        id,
        userId: user.userId,
      },
    })

    if (!existingBudget) {
      throw new Error('Budget not found')
    }

    const data = {
      amount: formData.get('amount') ? parseFloat(formData.get('amount') as string) : undefined,
      period: formData.get('period') as 'weekly' | 'monthly' | 'yearly' || undefined,
      startDate: formData.get('startDate') ? new Date(formData.get('startDate') as string) : undefined,
      endDate: formData.get('endDate') ? new Date(formData.get('endDate') as string) : undefined,
      categoryId: formData.get('categoryId') as string || undefined,
      isActive: formData.get('isActive') ? formData.get('isActive') === 'true' : undefined,
    }

    // Remove undefined values
    const cleanData = Object.fromEntries(
      Object.entries(data).filter(([_, value]) => value !== undefined)
    )

    if (Object.keys(cleanData).length === 0) {
      return // No data to update
    }

    const validatedData = budgetUpdateSchema.parse(cleanData)

    // Verify category belongs to user and is expense type if categoryId is being updated
    if (validatedData.categoryId) {
      const category = await db.category.findFirst({
        where: {
          id: validatedData.categoryId,
          userId: user.userId,
          type: 'EXPENSE',
          isActive: true,
        },
      })

      if (!category) {
        throw new Error('Category not found, inactive, or not an expense category')
      }

      // Check for existing active budget for the same category and period
      const newPeriod = validatedData.period || existingBudget.period
      const newStartDate = validatedData.startDate || existingBudget.startDate
      const newEndDate = validatedData.endDate || existingBudget.endDate

      const conflictingBudget = await db.budget.findFirst({
        where: {
          userId: user.userId,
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
        throw new Error('Active budget already exists for this category and period with overlapping dates')
      }
    }

    await db.budget.update({
      where: { id },
      data: validatedData,
    })

    revalidatePath('/dashboard')
    revalidatePath('/budgets')
    revalidatePath(`/budgets/${id}`)
  } catch (error) {
    console.error('Error updating budget:', error)
    throw new Error(error instanceof Error ? error.message : 'Failed to update budget')
  }
}

export async function deleteBudget(id: string) {
  const user = await getAuthUser()
  if (!user) {
    redirect('/login')
  }

  try {
    // Check if budget exists and belongs to user
    const existingBudget = await db.budget.findFirst({
      where: {
        id,
        userId: user.userId,
      },
    })

    if (!existingBudget) {
      throw new Error('Budget not found')
    }

    await db.budget.delete({
      where: { id },
    })

    revalidatePath('/dashboard')
    revalidatePath('/budgets')
  } catch (error) {
    console.error('Error deleting budget:', error)
    throw new Error('Failed to delete budget')
  }
}