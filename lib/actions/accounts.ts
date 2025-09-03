'use server'

import { revalidatePath } from 'next/cache'
import { redirect } from 'next/navigation'
import { db } from '@/db'
import { getAuthUser } from '@/lib/auth'
import { AccountType } from '@/lib/generated/prisma'
import { z } from 'zod'

const accountSchema = z.object({
  name: z.string().min(1, 'Account name is required'),
  type: z.nativeEnum(AccountType),
  balance: z.number().default(0),
  currency: z.string().default('USD'),
  description: z.string().optional(),
})

const accountUpdateSchema = accountSchema.partial()

export async function createAccount(formData: FormData) {
  const user = await getAuthUser()
  if (!user) {
    redirect('/login')
  }

  try {
    const data = {
      name: formData.get('name') as string,
      type: formData.get('type') as AccountType,
      balance: parseFloat(formData.get('balance') as string) || 0,
      currency: formData.get('currency') as string || 'USD',
      description: formData.get('description') as string || undefined,
    }

    const validatedData = accountSchema.parse(data)

    await db.account.create({
      data: {
        ...validatedData,
        userId: user.userId,
      },
    })

    revalidatePath('/dashboard')
    revalidatePath('/accounts')
  } catch (error) {
    console.error('Error creating account:', error)
    throw new Error('Failed to create account')
  }
}

export async function updateAccount(id: string, formData: FormData) {
  const user = await getAuthUser()
  if (!user) {
    redirect('/login')
  }

  try {
    // Verify account belongs to user
    const account = await db.account.findFirst({
      where: {
        id,
        userId: user.userId,
      },
    })

    if (!account) {
      throw new Error('Account not found')
    }

    const data = {
      name: formData.get('name') as string || undefined,
      type: formData.get('type') as AccountType || undefined,
      balance: formData.get('balance') ? parseFloat(formData.get('balance') as string) : undefined,
      currency: formData.get('currency') as string || undefined,
      description: formData.get('description') as string || undefined,
    }

    // Remove undefined values
    const cleanData = Object.fromEntries(
      Object.entries(data).filter(([_, value]) => value !== undefined)
    )

    if (Object.keys(cleanData).length === 0) {
      return // No data to update
    }

    const validatedData = accountUpdateSchema.parse(cleanData)

    await db.account.update({
      where: { id },
      data: validatedData,
    })

    revalidatePath('/dashboard')
    revalidatePath('/accounts')
    revalidatePath(`/accounts/${id}`)
  } catch (error) {
    console.error('Error updating account:', error)
    throw new Error('Failed to update account')
  }
}

export async function deleteAccount(id: string) {
  const user = await getAuthUser()
  if (!user) {
    redirect('/login')
  }

  try {
    // Verify account belongs to user
    const account = await db.account.findFirst({
      where: {
        id,
        userId: user.userId,
      },
      include: {
        _count: {
          select: { transactions: true },
        },
      },
    })

    if (!account) {
      throw new Error('Account not found')
    }

    if (account._count.transactions > 0) {
      // Soft delete - mark as inactive
      await db.account.update({
        where: { id },
        data: { isActive: false },
      })
    } else {
      // Hard delete if no transactions
      await db.account.delete({
        where: { id },
      })
    }

    revalidatePath('/dashboard')
    revalidatePath('/accounts')
  } catch (error) {
    console.error('Error deleting account:', error)
    throw new Error('Failed to delete account')
  }
}