'use server'

import { revalidatePath } from 'next/cache'
import { redirect } from 'next/navigation'
import { db } from '@/db'
import { getAuthUser } from '@/lib/auth'
import { TransactionType } from '@/lib/generated/prisma'
import { z } from 'zod'

const transactionSchema = z.object({
  amount: z.number().positive('Amount must be positive'),
  type: z.nativeEnum(TransactionType),
  description: z.string().optional(),
  date: z.date().default(() => new Date()),
  accountId: z.string().min(1, 'Account is required'),
  categoryId: z.string().min(1, 'Category is required'),
})

const transactionUpdateSchema = transactionSchema.partial()

export async function createTransaction(formData: FormData) {
  const user = await getAuthUser()
  if (!user) {
    redirect('/login')
  }

  try {
    const data = {
      amount: parseFloat(formData.get('amount') as string),
      type: formData.get('type') as TransactionType,
      description: formData.get('description') as string || undefined,
      date: formData.get('date') ? new Date(formData.get('date') as string) : new Date(),
      accountId: formData.get('accountId') as string,
      categoryId: formData.get('categoryId') as string,
    }

    const validatedData = transactionSchema.parse(data)

    // Verify account belongs to user
    const account = await db.account.findFirst({
      where: {
        id: validatedData.accountId,
        userId: user.userId,
        isActive: true,
      },
    })

    if (!account) {
      throw new Error('Account not found or inactive')
    }

    // Verify category belongs to user
    const category = await db.category.findFirst({
      where: {
        id: validatedData.categoryId,
        userId: user.userId,
        isActive: true,
      },
    })

    if (!category) {
      throw new Error('Category not found or inactive')
    }

    // Create transaction and update account balance in a transaction
    await db.$transaction(async (tx) => {
      // Create transaction
      await tx.transaction.create({
        data: {
          ...validatedData,
          userId: user.userId,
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
    })

    revalidatePath('/dashboard')
    revalidatePath('/transactions')
    revalidatePath('/accounts')
    revalidatePath(`/accounts/${validatedData.accountId}`)
  } catch (error) {
    console.error('Error creating transaction:', error)
    throw new Error(error instanceof Error ? error.message : 'Failed to create transaction')
  }
}

export async function updateTransaction(id: string, formData: FormData) {
  const user = await getAuthUser()
  if (!user) {
    redirect('/login')
  }

  try {
    // Get existing transaction
    const existingTransaction = await db.transaction.findFirst({
      where: {
        id,
        userId: user.userId,
      },
      include: {
        account: true,
      },
    })

    if (!existingTransaction) {
      throw new Error('Transaction not found')
    }

    const data = {
      amount: formData.get('amount') ? parseFloat(formData.get('amount') as string) : undefined,
      type: formData.get('type') as TransactionType || undefined,
      description: formData.get('description') as string || undefined,
      date: formData.get('date') ? new Date(formData.get('date') as string) : undefined,
      accountId: formData.get('accountId') as string || undefined,
      categoryId: formData.get('categoryId') as string || undefined,
    }

    // Remove undefined values
    const cleanData = Object.fromEntries(
      Object.entries(data).filter(([_, value]) => value !== undefined)
    )

    if (Object.keys(cleanData).length === 0) {
      return // No data to update
    }

    const validatedData = transactionUpdateSchema.parse(cleanData)

    // Verify account belongs to user if accountId is being updated
    if (validatedData.accountId) {
      const account = await db.account.findFirst({
        where: {
          id: validatedData.accountId,
          userId: user.userId,
          isActive: true,
        },
      })

      if (!account) {
        throw new Error('Account not found or inactive')
      }
    }

    // Verify category belongs to user if categoryId is being updated
    if (validatedData.categoryId) {
      const category = await db.category.findFirst({
        where: {
          id: validatedData.categoryId,
          userId: user.userId,
          isActive: true,
        },
      })

      if (!category) {
        throw new Error('Category not found or inactive')
      }
    }

    // Update transaction and adjust account balances in a transaction
    await db.$transaction(async (tx) => {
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
      await tx.transaction.update({
        where: { id },
        data: validatedData,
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
    })

    revalidatePath('/dashboard')
    revalidatePath('/transactions')
    revalidatePath(`/transactions/${id}`)
    revalidatePath('/accounts')
    revalidatePath(`/accounts/${existingTransaction.accountId}`)
    if (validatedData.accountId && validatedData.accountId !== existingTransaction.accountId) {
      revalidatePath(`/accounts/${validatedData.accountId}`)
    }
  } catch (error) {
    console.error('Error updating transaction:', error)
    throw new Error(error instanceof Error ? error.message : 'Failed to update transaction')
  }
}

export async function deleteTransaction(id: string) {
  const user = await getAuthUser()
  if (!user) {
    redirect('/login')
  }

  try {
    // Get existing transaction
    const existingTransaction = await db.transaction.findFirst({
      where: {
        id,
        userId: user.userId,
      },
    })

    if (!existingTransaction) {
      throw new Error('Transaction not found')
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

    revalidatePath('/dashboard')
    revalidatePath('/transactions')
    revalidatePath('/accounts')
    revalidatePath(`/accounts/${existingTransaction.accountId}`)
  } catch (error) {
    console.error('Error deleting transaction:', error)
    throw new Error('Failed to delete transaction')
  }
}