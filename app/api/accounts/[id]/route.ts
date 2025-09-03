import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/db'
import { verifyAuth } from '@/lib/auth'
import { AccountType } from '@/lib/generated/prisma'
import { z } from 'zod'

const accountUpdateSchema = z.object({
  name: z.string().min(1, 'Account name is required').optional(),
  type: z.nativeEnum(AccountType).optional(),
  balance: z.number().optional(),
  currency: z.string().optional(),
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
    
    const account = await db.account.findFirst({
      where: {
        id,
        userId,
      },
      include: {
        _count: {
          select: { transactions: true },
        },
        transactions: {
          take: 10,
          orderBy: { createdAt: 'desc' },
          include: {
            category: true,
          },
        },
      },
    })

    if (!account) {
      return NextResponse.json(
        { error: 'Account not found' },
        { status: 404 }
      )
    }

    return NextResponse.json(account)
  } catch (error) {
    console.error('Error fetching account:', error)
    return NextResponse.json(
      { error: 'Failed to fetch account' },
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
    
    const validatedData = accountUpdateSchema.parse(body)
    
    // Check if account exists and belongs to user
    const existingAccount = await db.account.findFirst({
      where: {
        id,
        userId,
      },
    })

    if (!existingAccount) {
      return NextResponse.json(
        { error: 'Account not found' },
        { status: 404 }
      )
    }

    const account = await db.account.update({
      where: { id },
      data: validatedData,
      include: {
        _count: {
          select: { transactions: true },
        },
      },
    })

    return NextResponse.json(account)
  } catch (error) {
    console.error('Error updating account:', error)
    
    if (error instanceof z.ZodError) {
      return NextResponse.json(
        { error: 'Validation failed', details: error.issues },
        { status: 400 }
      )
    }
    
    return NextResponse.json(
      { error: 'Failed to update account' },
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
    
    // Check if account exists and belongs to user
    const existingAccount = await db.account.findFirst({
      where: {
        id,
        userId,
      },
      include: {
        _count: {
          select: { transactions: true },
        },
      },
    })

    if (!existingAccount) {
      return NextResponse.json(
        { error: 'Account not found' },
        { status: 404 }
      )
    }

    // Check if account has transactions
    if (existingAccount._count.transactions > 0) {
      // Soft delete - just mark as inactive
      const account = await db.account.update({
        where: { id },
        data: { isActive: false },
      })
      
      return NextResponse.json({
        message: 'Account deactivated (has transactions)',
        account,
      })
    } else {
      // Hard delete if no transactions
      await db.account.delete({
        where: { id },
      })
      
      return NextResponse.json({
        message: 'Account deleted successfully',
      })
    }
  } catch (error) {
    console.error('Error deleting account:', error)
    return NextResponse.json(
      { error: 'Failed to delete account' },
      { status: 500 }
    )
  }
}