import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/db'
import { verifyAuth } from '@/lib/auth'
import { AccountType } from '@/lib/generated/prisma'
import { z } from 'zod'

// Validation schema for account creation/update
const accountSchema = z.object({
  name: z.string().min(1, 'Account name is required'),
  type: z.nativeEnum(AccountType),
  balance: z.number().default(0),
  currency: z.string().default('USD'),
  description: z.string().optional(),
})

export async function GET(request: NextRequest) {
  try {
    const { userId } = await verifyAuth(request)
    
    const accounts = await db.account.findMany({
      where: {
        userId,
        isActive: true,
      },
      include: {
        _count: {
          select: { transactions: true },
        },
      },
      orderBy: {
        createdAt: 'desc',
      },
    })

    return NextResponse.json(accounts)
  } catch (error) {
    console.error('Error fetching accounts:', error)
    return NextResponse.json(
      { error: 'Failed to fetch accounts' },
      { status: 500 }
    )
  }
}

export async function POST(request: NextRequest) {
  try {
    const { userId } = await verifyAuth(request)
    const body = await request.json()
    
    const validatedData = accountSchema.parse(body)
    
    const account = await db.account.create({
      data: {
        ...validatedData,
        userId,
      },
      include: {
        _count: {
          select: { transactions: true },
        },
      },
    })

    return NextResponse.json(account, { status: 201 })
  } catch (error) {
    console.error('Error creating account:', error)
    
    if (error instanceof z.ZodError) {
      return NextResponse.json(
        { error: 'Validation failed', details: error.issues },
        { status: 400 }
      )
    }
    
    return NextResponse.json(
      { error: 'Failed to create account' },
      { status: 500 }
    )
  }
}