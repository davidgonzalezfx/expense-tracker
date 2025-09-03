'use client'

import { useState, useEffect, useCallback } from 'react'
import { format } from 'date-fns'
import { 
  Plus, 
  Search, 
  Filter, 
  Download,
  Edit, 
  Trash2,
  Calendar,
  DollarSign,
  ArrowUpRight,
  ArrowDownRight,
  ArrowRightLeft
} from 'lucide-react'

import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { 
  Select, 
  SelectContent, 
  SelectItem, 
  SelectTrigger, 
  SelectValue 
} from '@/components/ui/select'
import { Badge } from '@/components/ui/badge'
import { 
  Dialog, 
  DialogContent, 
  DialogDescription, 
  DialogHeader, 
  DialogTitle, 
  DialogTrigger 
} from '@/components/ui/dialog'
import { 
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from '@/components/ui/alert-dialog'
import {
  Pagination,
  PaginationContent,
  PaginationEllipsis,
  PaginationItem,
  PaginationLink,
  PaginationNext,
  PaginationPrevious,
} from '@/components/ui/pagination'
import { TransactionForm } from '@/components/transaction-form'
import { TransactionFilters } from '@/components/transaction-filters'
import { useAuth } from '@/lib/hooks/use-auth'
import { TransactionType } from '@/lib/generated/prisma'
import { cn } from '@/lib/utils'

interface Transaction {
  id: string
  amount: number
  type: TransactionType
  description?: string | null
  date: string
  account: {
    id: string
    name: string
    type: string
    currency: string
  }
  category: {
    id: string
    name: string
    color: string
    type: string
  }
}

interface PaginationData {
  page: number
  limit: number
  total: number
  pages: number
}

interface TransactionFiltersType {
  search: string
  type: TransactionType | 'ALL'
  accountId: string
  categoryId: string
  startDate: string
  endDate: string
}

export default function TransactionsPage() {
  const { user, loading: authLoading } = useAuth()
  const [transactions, setTransactions] = useState<Transaction[]>([])
  const [pagination, setPagination] = useState<PaginationData>({
    page: 1,
    limit: 10,
    total: 0,
    pages: 0
  })
  const [loading, setLoading] = useState(true)
  const [showAddDialog, setShowAddDialog] = useState(false)
  const [editingTransaction, setEditingTransaction] = useState<Transaction | null>(null)
  const [submitting, setSubmitting] = useState(false)
  const [showFilters, setShowFilters] = useState(false)
  
  const [filters, setFilters] = useState<TransactionFiltersType>({
    search: '',
    type: 'ALL',
    accountId: '',
    categoryId: '',
    startDate: '',
    endDate: ''
  })

  const fetchTransactions = useCallback(async (page = 1) => {
    if (!user) return
    
    try {
      setLoading(true)
      const params = new URLSearchParams({
        page: page.toString(),
        limit: pagination.limit.toString()
      })

      // Add filters to params
      if (filters.search) params.append('search', filters.search)
      if (filters.type && filters.type !== 'ALL') params.append('type', filters.type)
      if (filters.accountId) params.append('accountId', filters.accountId)
      if (filters.categoryId) params.append('categoryId', filters.categoryId)
      if (filters.startDate) params.append('startDate', filters.startDate)
      if (filters.endDate) params.append('endDate', filters.endDate)

      const response = await fetch(`/api/transactions?${params}`)
      if (response.ok) {
        const data = await response.json()
        setTransactions(data.transactions)
        setPagination(data.pagination)
      }
    } catch (error) {
      console.error('Failed to fetch transactions:', error)
    } finally {
      setLoading(false)
    }
  }, [user, pagination.limit, filters])

  useEffect(() => {
    fetchTransactions()
  }, [fetchTransactions])

  const handleFilterChange = (newFilters: Partial<TransactionFiltersType>) => {
    setFilters(prev => ({ ...prev, ...newFilters }))
  }

  const handleSearch = (searchTerm: string) => {
    setFilters(prev => ({ ...prev, search: searchTerm }))
  }

  const handleCreateTransaction = async (data: any) => {
    try {
      setSubmitting(true)
      const response = await fetch('/api/transactions', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(data),
      })

      if (response.ok) {
        setShowAddDialog(false)
        fetchTransactions(pagination.page)
      }
    } catch (error) {
      console.error('Failed to create transaction:', error)
    } finally {
      setSubmitting(false)
    }
  }

  const handleUpdateTransaction = async (data: any) => {
    if (!editingTransaction) return
    
    try {
      setSubmitting(true)
      const response = await fetch(`/api/transactions/${editingTransaction.id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(data),
      })

      if (response.ok) {
        setEditingTransaction(null)
        fetchTransactions(pagination.page)
      }
    } catch (error) {
      console.error('Failed to update transaction:', error)
    } finally {
      setSubmitting(false)
    }
  }

  const handleDeleteTransaction = async (transactionId: string) => {
    try {
      const response = await fetch(`/api/transactions/${transactionId}`, {
        method: 'DELETE',
      })

      if (response.ok) {
        fetchTransactions(pagination.page)
      }
    } catch (error) {
      console.error('Failed to delete transaction:', error)
    }
  }

  const getTransactionIcon = (type: TransactionType) => {
    switch (type) {
      case TransactionType.INCOME:
        return <ArrowDownRight className="h-4 w-4 text-green-500" />
      case TransactionType.EXPENSE:
        return <ArrowUpRight className="h-4 w-4 text-red-500" />
      case TransactionType.TRANSFER:
        return <ArrowRightLeft className="h-4 w-4 text-blue-500" />
      default:
        return <DollarSign className="h-4 w-4" />
    }
  }

  const getTransactionTypeColor = (type: TransactionType) => {
    switch (type) {
      case TransactionType.INCOME:
        return 'text-green-600 bg-green-50 border-green-200'
      case TransactionType.EXPENSE:
        return 'text-red-600 bg-red-50 border-red-200'
      case TransactionType.TRANSFER:
        return 'text-blue-600 bg-blue-50 border-blue-200'
      default:
        return 'text-gray-600 bg-gray-50 border-gray-200'
    }
  }

  const formatAmount = (amount: number, currency: string, type: TransactionType) => {
    const formattedAmount = `${currency} ${Math.abs(amount).toFixed(2)}`
    const sign = type === TransactionType.INCOME ? '+' : type === TransactionType.EXPENSE ? '-' : ''
    return `${sign}${formattedAmount}`
  }

  if (authLoading || !user) {
    return <div className="flex items-center justify-center min-h-screen">Loading...</div>
  }

  return (
    <div className="min-h-screen bg-background p-4">
      <div className="max-w-6xl mx-auto space-y-6">
        {/* Header */}
        <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
          <div>
            <h1 className="text-3xl font-bold">Transactions</h1>
            <p className="text-muted-foreground">
              Manage your income, expenses, and transfers
            </p>
          </div>
          
          <div className="flex gap-2">
            <Button
              variant="outline"
              size="sm"
              onClick={() => setShowFilters(!showFilters)}
            >
              <Filter className="h-4 w-4 mr-2" />
              Filters
            </Button>
            <Dialog open={showAddDialog} onOpenChange={setShowAddDialog}>
              <DialogTrigger asChild>
                <Button>
                  <Plus className="h-4 w-4 mr-2" />
                  Add Transaction
                </Button>
              </DialogTrigger>
              <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
                <TransactionForm
                  onSubmit={handleCreateTransaction}
                  onCancel={() => setShowAddDialog(false)}
                  isLoading={submitting}
                />
              </DialogContent>
            </Dialog>
          </div>
        </div>

        {/* Search and Quick Filters */}
        <Card>
          <CardContent className="p-4">
            <div className="flex flex-col sm:flex-row gap-4">
              {/* Search */}
              <div className="flex-1">
                <div className="relative">
                  <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-muted-foreground h-4 w-4" />
                  <Input
                    placeholder="Search transactions..."
                    value={filters.search}
                    onChange={(e) => handleSearch(e.target.value)}
                    className="pl-10"
                  />
                </div>
              </div>
              
              {/* Quick filters */}
              <div className="flex gap-2">
                <Select
                  value={filters.type}
                  onValueChange={(value) => handleFilterChange({ 
                    type: value as TransactionType | 'ALL' 
                  })}
                >
                  <SelectTrigger className="w-32">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="ALL">All Types</SelectItem>
                    <SelectItem value={TransactionType.INCOME}>Income</SelectItem>
                    <SelectItem value={TransactionType.EXPENSE}>Expense</SelectItem>
                    <SelectItem value={TransactionType.TRANSFER}>Transfer</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>

            {/* Advanced Filters */}
            {showFilters && (
              <div className="mt-4 pt-4 border-t">
                <TransactionFilters
                  filters={filters}
                  onFiltersChange={handleFilterChange}
                />
              </div>
            )}
          </CardContent>
        </Card>

        {/* Transaction List */}
        <Card>
          <CardHeader>
            <div className="flex justify-between items-center">
              <div>
                <CardTitle>Recent Transactions</CardTitle>
                <CardDescription>
                  {pagination.total} transaction{pagination.total !== 1 ? 's' : ''} found
                </CardDescription>
              </div>
            </div>
          </CardHeader>
          <CardContent>
            {loading ? (
              <div className="flex items-center justify-center py-8">
                <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary"></div>
              </div>
            ) : transactions.length === 0 ? (
              <div className="text-center py-8">
                <DollarSign className="mx-auto h-12 w-12 text-muted-foreground mb-4" />
                <p className="text-muted-foreground">No transactions found</p>
                <Button 
                  variant="outline" 
                  className="mt-4"
                  onClick={() => setShowAddDialog(true)}
                >
                  Add your first transaction
                </Button>
              </div>
            ) : (
              <div className="space-y-4">
                {transactions.map((transaction) => (
                  <div
                    key={transaction.id}
                    className="flex items-center justify-between p-4 border rounded-lg hover:bg-muted/50 transition-colors"
                  >
                    <div className="flex items-center gap-4">
                      <div className="flex items-center gap-2">
                        {getTransactionIcon(transaction.type)}
                        <div
                          className="w-3 h-3 rounded-full"
                          style={{ backgroundColor: transaction.category.color }}
                        />
                      </div>
                      
                      <div className="flex-1">
                        <div className="flex items-center gap-2">
                          <p className="font-medium">{transaction.category.name}</p>
                          <Badge 
                            variant="outline" 
                            className={cn("text-xs", getTransactionTypeColor(transaction.type))}
                          >
                            {transaction.type.toLowerCase()}
                          </Badge>
                        </div>
                        <p className="text-sm text-muted-foreground">
                          {transaction.account.name}
                          {transaction.description && ` • ${transaction.description}`}
                        </p>
                      </div>
                    </div>

                    <div className="flex items-center gap-4">
                      <div className="text-right">
                        <p className={cn(
                          "font-semibold",
                          transaction.type === TransactionType.INCOME ? "text-green-600" :
                          transaction.type === TransactionType.EXPENSE ? "text-red-600" :
                          "text-blue-600"
                        )}>
                          {formatAmount(transaction.amount, transaction.account.currency, transaction.type)}
                        </p>
                        <p className="text-sm text-muted-foreground">
                          {format(new Date(transaction.date), 'MMM d, yyyy')}
                        </p>
                      </div>

                      <div className="flex items-center gap-1">
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => setEditingTransaction(transaction)}
                        >
                          <Edit className="h-4 w-4" />
                        </Button>
                        
                        <AlertDialog>
                          <AlertDialogTrigger asChild>
                            <Button variant="ghost" size="sm">
                              <Trash2 className="h-4 w-4 text-destructive" />
                            </Button>
                          </AlertDialogTrigger>
                          <AlertDialogContent>
                            <AlertDialogHeader>
                              <AlertDialogTitle>Delete Transaction</AlertDialogTitle>
                              <AlertDialogDescription>
                                Are you sure you want to delete this transaction? This action cannot be undone.
                              </AlertDialogDescription>
                            </AlertDialogHeader>
                            <AlertDialogFooter>
                              <AlertDialogCancel>Cancel</AlertDialogCancel>
                              <AlertDialogAction
                                onClick={() => handleDeleteTransaction(transaction.id)}
                                className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
                              >
                                Delete
                              </AlertDialogAction>
                            </AlertDialogFooter>
                          </AlertDialogContent>
                        </AlertDialog>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}

            {/* Pagination */}
            {pagination.pages > 1 && (
              <div className="mt-6 flex justify-center">
                <Pagination>
                  <PaginationContent>
                    <PaginationItem>
                      <PaginationPrevious 
                        href="#"
                        onClick={(e) => {
                          e.preventDefault()
                          if (pagination.page > 1) {
                            fetchTransactions(pagination.page - 1)
                          }
                        }}
                      />
                    </PaginationItem>
                    
                    {[...Array(pagination.pages)].map((_, i) => (
                      <PaginationItem key={i + 1}>
                        <PaginationLink
                          href="#"
                          isActive={pagination.page === i + 1}
                          onClick={(e) => {
                            e.preventDefault()
                            fetchTransactions(i + 1)
                          }}
                        >
                          {i + 1}
                        </PaginationLink>
                      </PaginationItem>
                    ))}
                    
                    <PaginationItem>
                      <PaginationNext
                        href="#"
                        onClick={(e) => {
                          e.preventDefault()
                          if (pagination.page < pagination.pages) {
                            fetchTransactions(pagination.page + 1)
                          }
                        }}
                      />
                    </PaginationItem>
                  </PaginationContent>
                </Pagination>
              </div>
            )}
          </CardContent>
        </Card>

        {/* Edit Transaction Dialog */}
        <Dialog open={!!editingTransaction} onOpenChange={() => setEditingTransaction(null)}>
          <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
            {editingTransaction && (
              <TransactionForm
                initialData={{
                  ...editingTransaction,
                  date: new Date(editingTransaction.date)
                }}
                onSubmit={handleUpdateTransaction}
                onCancel={() => setEditingTransaction(null)}
                isLoading={submitting}
              />
            )}
          </DialogContent>
        </Dialog>
      </div>
    </div>
  )
}