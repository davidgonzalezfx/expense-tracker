import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/db'
import { verifyAuth } from '@/lib/auth'
import { TransactionType } from '@/lib/generated/prisma'
import { z } from 'zod'

const transactionUpdateSchema = z.object({
  amount: z.number().positive('Amount must be positive').optional(),
  type: z.nativeEnum(TransactionType).optional(),
  description: z.string().optional(),
  date: z.string().datetime().optional(),
  accountId: z.string().min(1, 'Account is required').optional(),
  categoryId: z.string().min(1, 'Category is required').optional(),
})

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { userId } = await verifyAuth(request)
    const { id } = await params
    
    const transaction = await db.transaction.findFirst({
      where: {
        id,
        userId,
      },
      include: {
        account: true,
        category: true,
      },
    })

    if (!transaction) {
      return NextResponse.json(
        { error: 'Transaction not found' },
        { status: 404 }
      )
    }

    return NextResponse.json(transaction)
  } catch (error) {
    console.error('Error fetching transaction:', error)
    return NextResponse.json(
      { error: 'Failed to fetch transaction' },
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
    
    const validatedData = transactionUpdateSchema.parse(body)
    
    // Get existing transaction
    const existingTransaction = await db.transaction.findFirst({
      where: {
        id,
        userId,
      },
      include: {
        account: true,
      },
    })

    if (!existingTransaction) {
      return NextResponse.json(
        { error: 'Transaction not found' },
        { status: 404 }
      )
    }

    // Verify account belongs to user if accountId is being updated
    if (validatedData.accountId) {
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
    }

    // Verify category belongs to user if categoryId is being updated
    if (validatedData.categoryId) {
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
    }

    // Update transaction and adjust account balances in a transaction
    const result = await db.$transaction(async (tx) => {
      // Revert the old transaction's impact on the account balance
      const oldBalanceChange = existingTransaction.type === TransactionType.INCOME 
        ? -existingTransaction.amount 
        : existingTransaction.amount

      await tx.account.update({
        where: { id: existingTransaction.accountId },
        data: {
          balance: {
            increment: oldBalanceChange,
          },
        },
      })

      // Update the transaction
      const updatedTransaction = await tx.transaction.update({
        where: { id },
        data: {
          ...validatedData,
          ...(validatedData.date && { date: new Date(validatedData.date) }),
        },
        include: {
          account: true,
          category: true,
        },
      })

      // Apply the new transaction's impact on the account balance
      const newAmount = validatedData.amount || existingTransaction.amount
      const newType = validatedData.type || existingTransaction.type
      const newAccountId = validatedData.accountId || existingTransaction.accountId

      const newBalanceChange = newType === TransactionType.INCOME 
        ? newAmount 
        : -newAmount

      await tx.account.update({
        where: { id: newAccountId },
        data: {
          balance: {
            increment: newBalanceChange,
          },
        },
      })

      return updatedTransaction
    })

    return NextResponse.json(result)
  } catch (error) {
    console.error('Error updating transaction:', error)
    
    if (error instanceof z.ZodError) {
      return NextResponse.json(
        { error: 'Validation failed', details: error.issues },
        { status: 400 }
      )
    }
    
    return NextResponse.json(
      { error: 'Failed to update transaction' },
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
    
    // Get existing transaction
    const existingTransaction = await db.transaction.findFirst({
      where: {
        id,
        userId,
      },
    })

    if (!existingTransaction) {
      return NextResponse.json(
        { error: 'Transaction not found' },
        { status: 404 }
      )
    }

    // Delete transaction and revert account balance in a transaction
    await db.$transaction(async (tx) => {
      // Revert the transaction's impact on the account balance
      const balanceChange = existingTransaction.type === TransactionType.INCOME 
        ? -existingTransaction.amount 
        : existingTransaction.amount

      await tx.account.update({
        where: { id: existingTransaction.accountId },
        data: {
          balance: {
            increment: balanceChange,
          },
        },
      })

      // Delete the transaction
      await tx.transaction.delete({
        where: { id },
      })
    })

    return NextResponse.json({
      message: 'Transaction deleted successfully',
    })
  } catch (error) {
    console.error('Error deleting transaction:', error)
    return NextResponse.json(
      { error: 'Failed to delete transaction' },
      { status: 500 }
    )
  }
}