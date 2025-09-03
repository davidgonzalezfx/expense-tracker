import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/db'
import { verifyAuth } from '@/lib/auth'
import { TransactionType } from '@/lib/generated/prisma'
import { z } from 'zod'

// Validation schema for transaction creation/update
const transactionSchema = z.object({
  amount: z.number().positive('Amount must be positive'),
  type: z.nativeEnum(TransactionType),
  description: z.string().optional(),
  date: z.string().datetime().optional(),
  accountId: z.string().min(1, 'Account is required'),
  categoryId: z.string().min(1, 'Category is required'),
})

export async function GET(request: NextRequest) {
  try {
    const { userId } = await verifyAuth(request)
    const { searchParams } = new URL(request.url)
    
    const page = parseInt(searchParams.get('page') || '1')
    const limit = parseInt(searchParams.get('limit') || '10')
    const type = searchParams.get('type') as TransactionType | null
    const accountId = searchParams.get('accountId')
    const categoryId = searchParams.get('categoryId')
    const startDate = searchParams.get('startDate')
    const endDate = searchParams.get('endDate')
    const search = searchParams.get('search')
    
    const skip = (page - 1) * limit
    
    // Build where clause
    const where: any = {
      userId,
      ...(type && { type }),
      ...(accountId && { accountId }),
      ...(categoryId && { categoryId }),
      ...(startDate || endDate) && {
        date: {
          ...(startDate && { gte: new Date(startDate) }),
          ...(endDate && { lte: new Date(endDate) }),
        },
      },
      ...(search && {
        OR: [
          { description: { contains: search, mode: 'insensitive' } },
          { account: { name: { contains: search, mode: 'insensitive' } } },
          { category: { name: { contains: search, mode: 'insensitive' } } },
        ],
      }),
    }
    
    const [transactions, total] = await Promise.all([
      db.transaction.findMany({
        where,
        include: {
          account: true,
          category: true,
        },
        orderBy: { date: 'desc' },
        skip,
        take: limit,
      }),
      db.transaction.count({ where }),
    ])

    return NextResponse.json({
      transactions,
      pagination: {
        page,
        limit,
        total,
        pages: Math.ceil(total / limit),
      },
    })
  } catch (error) {
    console.error('Error fetching transactions:', error)
    return NextResponse.json(
      { error: 'Failed to fetch transactions' },
      { status: 500 }
    )
  }
}

export async function POST(request: NextRequest) {
  try {
    const { userId } = await verifyAuth(request)
    const body = await request.json()
    
    const validatedData = transactionSchema.parse(body)
    
    // Verify account belongs to user
    const account = await db.account.findFirst({
      where: {
        id: validatedData.accountId,
        userId,
        isActive: true,
      },
    })

    if (!account) {
      return NextResponse.json(
        { error: 'Account not found or inactive' },
        { status: 400 }
      )
    }

    // Verify category belongs to user
    const category = await db.category.findFirst({
      where: {
        id: validatedData.categoryId,
        userId,
        isActive: true,
      },
    })

    if (!category) {
      return NextResponse.json(
        { error: 'Category not found or inactive' },
        { status: 400 }
      )
    }

    // Create transaction and update account balance in a transaction
    const result = await db.$transaction(async (tx) => {
      // Create transaction
      const transaction = await tx.transaction.create({
        data: {
          ...validatedData,
          date: validatedData.date ? new Date(validatedData.date) : new Date(),
          userId,
        },
        include: {
          account: true,
          category: true,
        },
      })

      // Update account balance
      const balanceChange = validatedData.type === TransactionType.INCOME 
        ? validatedData.amount 
        : -validatedData.amount

      await tx.account.update({
        where: { id: validatedData.accountId },
        data: {
          balance: {
            increment: balanceChange,
          },
        },
      })

      return transaction
    })

    return NextResponse.json(result, { status: 201 })
  } catch (error) {
    console.error('Error creating transaction:', error)
    
    if (error instanceof z.ZodError) {
      return NextResponse.json(
        { error: 'Validation failed', details: error.issues },
        { status: 400 }
      )
    }
    
    return NextResponse.json(
      { error: 'Failed to create transaction' },
      { status: 500 }
    )
  }
}