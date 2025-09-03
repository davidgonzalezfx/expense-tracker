import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/db'
import { verifyAuth } from '@/lib/auth'
import { CategoryType } from '@/lib/generated/prisma'
import { z } from 'zod'

// Validation schema for category creation/update
const categorySchema = z.object({
  name: z.string().min(1, 'Category name is required'),
  type: z.nativeEnum(CategoryType),
  color: z.string().regex(/^#[0-9A-F]{6}$/i, 'Invalid color format').default('#6366f1'),
  icon: z.string().optional(),
  description: z.string().optional(),
})

export async function GET(request: NextRequest) {
  try {
    const { userId } = await verifyAuth(request)
    const { searchParams } = new URL(request.url)
    const type = searchParams.get('type') as CategoryType | null
    
    const categories = await db.category.findMany({
      where: {
        userId,
        isActive: true,
        ...(type && { type }),
      },
      include: {
        _count: {
          select: { 
            transactions: true,
            budgets: true,
          },
        },
      },
      orderBy: {
        name: 'asc',
      },
    })

    return NextResponse.json(categories)
  } catch (error) {
    console.error('Error fetching categories:', error)
    return NextResponse.json(
      { error: 'Failed to fetch categories' },
      { status: 500 }
    )
  }
}

export async function POST(request: NextRequest) {
  try {
    const { userId } = await verifyAuth(request)
    const body = await request.json()
    
    const validatedData = categorySchema.parse(body)
    
    // Check for duplicate category name for the user
    const existingCategory = await db.category.findFirst({
      where: {
        userId,
        name: validatedData.name,
        isActive: true,
      },
    })

    if (existingCategory) {
      return NextResponse.json(
        { error: 'Category with this name already exists' },
        { status: 409 }
      )
    }
    
    const category = await db.category.create({
      data: {
        ...validatedData,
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

    return NextResponse.json(category, { status: 201 })
  } catch (error) {
    console.error('Error creating category:', error)
    
    if (error instanceof z.ZodError) {
      return NextResponse.json(
        { error: 'Validation failed', details: error.issues },
        { status: 400 }
      )
    }
    
    return NextResponse.json(
      { error: 'Failed to create category' },
      { status: 500 }
    )
  }
}