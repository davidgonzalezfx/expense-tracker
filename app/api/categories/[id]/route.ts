import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/db'
import { verifyAuth } from '@/lib/auth'
import { CategoryType } from '@/lib/generated/prisma'
import { z } from 'zod'

const categoryUpdateSchema = z.object({
  name: z.string().min(1, 'Category name is required').optional(),
  type: z.nativeEnum(CategoryType).optional(),
  color: z.string().regex(/^#[0-9A-F]{6}$/i, 'Invalid color format').optional(),
  icon: z.string().optional(),
  description: z.string().optional(),
  isActive: z.boolean().optional(),
})

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { userId } = await verifyAuth(request)
    const { id } = await params
    
    const category = await db.category.findFirst({
      where: {
        id,
        userId,
      },
      include: {
        _count: {
          select: { 
            transactions: true,
            budgets: true,
          },
        },
        transactions: {
          take: 10,
          orderBy: { createdAt: 'desc' },
          include: {
            account: true,
          },
        },
        budgets: {
          where: { isActive: true },
          orderBy: { createdAt: 'desc' },
        },
      },
    })

    if (!category) {
      return NextResponse.json(
        { error: 'Category not found' },
        { status: 404 }
      )
    }

    return NextResponse.json(category)
  } catch (error) {
    console.error('Error fetching category:', error)
    return NextResponse.json(
      { error: 'Failed to fetch category' },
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
    
    const validatedData = categoryUpdateSchema.parse(body)
    
    // Check if category exists and belongs to user
    const existingCategory = await db.category.findFirst({
      where: {
        id,
        userId,
      },
    })

    if (!existingCategory) {
      return NextResponse.json(
        { error: 'Category not found' },
        { status: 404 }
      )
    }

    // Check for duplicate name if name is being updated
    if (validatedData.name && validatedData.name !== existingCategory.name) {
      const duplicateCategory = await db.category.findFirst({
        where: {
          userId,
          name: validatedData.name,
          isActive: true,
          id: { not: id },
        },
      })

      if (duplicateCategory) {
        return NextResponse.json(
          { error: 'Category with this name already exists' },
          { status: 409 }
        )
      }
    }

    const category = await db.category.update({
      where: { id },
      data: validatedData,
      include: {
        _count: {
          select: { 
            transactions: true,
            budgets: true,
          },
        },
      },
    })

    return NextResponse.json(category)
  } catch (error) {
    console.error('Error updating category:', error)
    
    if (error instanceof z.ZodError) {
      return NextResponse.json(
        { error: 'Validation failed', details: error.issues },
        { status: 400 }
      )
    }
    
    return NextResponse.json(
      { error: 'Failed to update category' },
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
    
    // Check if category exists and belongs to user
    const existingCategory = await db.category.findFirst({
      where: {
        id,
        userId,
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

    if (!existingCategory) {
      return NextResponse.json(
        { error: 'Category not found' },
        { status: 404 }
      )
    }

    // Check if category has transactions or budgets
    if (existingCategory._count.transactions > 0 || existingCategory._count.budgets > 0) {
      // Soft delete - just mark as inactive
      const category = await db.category.update({
        where: { id },
        data: { isActive: false },
      })
      
      return NextResponse.json({
        message: 'Category deactivated (has transactions or budgets)',
        category,
      })
    } else {
      // Hard delete if no transactions or budgets
      await db.category.delete({
        where: { id },
      })
      
      return NextResponse.json({
        message: 'Category deleted successfully',
      })
    }
  } catch (error) {
    console.error('Error deleting category:', error)
    return NextResponse.json(
      { error: 'Failed to delete category' },
      { status: 500 }
    )
  }
}