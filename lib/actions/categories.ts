'use server'

import { revalidatePath } from 'next/cache'
import { redirect } from 'next/navigation'
import { db } from '@/db'
import { getAuthUser } from '@/lib/auth'
import { CategoryType } from '@/lib/generated/prisma'
import { z } from 'zod'

const categorySchema = z.object({
  name: z.string().min(1, 'Category name is required'),
  type: z.nativeEnum(CategoryType),
  color: z.string().regex(/^#[0-9A-F]{6}$/i, 'Invalid color format').default('#6366f1'),
  icon: z.string().optional(),
  description: z.string().optional(),
})

const categoryUpdateSchema = categorySchema.partial()

export async function createCategory(formData: FormData) {
  const user = await getAuthUser()
  if (!user) {
    redirect('/login')
  }

  try {
    const data = {
      name: formData.get('name') as string,
      type: formData.get('type') as CategoryType,
      color: formData.get('color') as string || '#6366f1',
      icon: formData.get('icon') as string || undefined,
      description: formData.get('description') as string || undefined,
    }

    const validatedData = categorySchema.parse(data)

    // Check for duplicate category name for the user
    const existingCategory = await db.category.findFirst({
      where: {
        userId: user.userId,
        name: validatedData.name,
        isActive: true,
      },
    })

    if (existingCategory) {
      throw new Error('Category with this name already exists')
    }

    await db.category.create({
      data: {
        ...validatedData,
        userId: user.userId,
      },
    })

    revalidatePath('/dashboard')
    revalidatePath('/categories')
    revalidatePath('/transactions')
  } catch (error) {
    console.error('Error creating category:', error)
    throw new Error(error instanceof Error ? error.message : 'Failed to create category')
  }
}

export async function updateCategory(id: string, formData: FormData) {
  const user = await getAuthUser()
  if (!user) {
    redirect('/login')
  }

  try {
    // Verify category belongs to user
    const category = await db.category.findFirst({
      where: {
        id,
        userId: user.userId,
      },
    })

    if (!category) {
      throw new Error('Category not found')
    }

    const data = {
      name: formData.get('name') as string || undefined,
      type: formData.get('type') as CategoryType || undefined,
      color: formData.get('color') as string || undefined,
      icon: formData.get('icon') as string || undefined,
      description: formData.get('description') as string || undefined,
    }

    // Remove undefined values
    const cleanData = Object.fromEntries(
      Object.entries(data).filter(([_, value]) => value !== undefined)
    )

    if (Object.keys(cleanData).length === 0) {
      return // No data to update
    }

    const validatedData = categoryUpdateSchema.parse(cleanData)

    // Check for duplicate name if name is being updated
    if (validatedData.name && validatedData.name !== category.name) {
      const duplicateCategory = await db.category.findFirst({
        where: {
          userId: user.userId,
          name: validatedData.name,
          isActive: true,
          id: { not: id },
        },
      })

      if (duplicateCategory) {
        throw new Error('Category with this name already exists')
      }
    }

    await db.category.update({
      where: { id },
      data: validatedData,
    })

    revalidatePath('/dashboard')
    revalidatePath('/categories')
    revalidatePath(`/categories/${id}`)
    revalidatePath('/transactions')
  } catch (error) {
    console.error('Error updating category:', error)
    throw new Error(error instanceof Error ? error.message : 'Failed to update category')
  }
}

export async function deleteCategory(id: string) {
  const user = await getAuthUser()
  if (!user) {
    redirect('/login')
  }

  try {
    // Verify category belongs to user
    const category = await db.category.findFirst({
      where: {
        id,
        userId: user.userId,
      },
      include: {
        _count: {
          select: { 
            transactions: true,
            budgets: true,
          },
        },
      },
    })

    if (!category) {
      throw new Error('Category not found')
    }

    if (category._count.transactions > 0 || category._count.budgets > 0) {
      // Soft delete - mark as inactive
      await db.category.update({
        where: { id },
        data: { isActive: false },
      })
    } else {
      // Hard delete if no transactions or budgets
      await db.category.delete({
        where: { id },
      })
    }

    revalidatePath('/dashboard')
    revalidatePath('/categories')
    revalidatePath('/transactions')
    revalidatePath('/budgets')
  } catch (error) {
    console.error('Error deleting category:', error)
    throw new Error('Failed to delete category')
  }
}