'use client'

import { useState, useEffect } from 'react'
import { format } from 'date-fns'
import { CalendarIcon, X } from 'lucide-react'

import { Button } from '@/components/ui/button'
import { 
  Select, 
  SelectContent, 
  SelectItem, 
  SelectTrigger, 
  SelectValue 
} from '@/components/ui/select'
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover'
import { Calendar } from '@/components/ui/calendar'
import { CategorySelector } from '@/components/category-selector'
import { cn } from '@/lib/utils'
import { TransactionType, CategoryType } from '@/lib/generated/prisma'

interface Account {
  id: string
  name: string
  type: string
  balance: number
  currency: string
}

interface TransactionFiltersType {
  search: string
  type: TransactionType | 'ALL'
  accountId: string
  categoryId: string
  startDate: string
  endDate: string
}

interface TransactionFiltersProps {
  filters: TransactionFiltersType
  onFiltersChange: (filters: Partial<TransactionFiltersType>) => void
}

export function TransactionFilters({ filters, onFiltersChange }: TransactionFiltersProps) {
  const [accounts, setAccounts] = useState<Account[]>([])
  const [loadingAccounts, setLoadingAccounts] = useState(true)

  useEffect(() => {
    const fetchAccounts = async () => {
      try {
        const response = await fetch('/api/accounts')
        if (response.ok) {
          const data = await response.json()
          setAccounts(data)
        }
      } catch (error) {
        console.error('Failed to fetch accounts:', error)
      } finally {
        setLoadingAccounts(false)
      }
    }

    fetchAccounts()
  }, [])

  const clearAllFilters = () => {
    onFiltersChange({
      search: '',
      type: 'ALL',
      accountId: '',
      categoryId: '',
      startDate: '',
      endDate: ''
    })
  }

  const hasActiveFilters = filters.accountId || 
    filters.categoryId || 
    filters.startDate || 
    filters.endDate ||
    (filters.type && filters.type !== 'ALL')

  const getCategoryType = (): CategoryType | undefined => {
    switch (filters.type) {
      case TransactionType.INCOME:
        return CategoryType.INCOME
      case TransactionType.EXPENSE:
        return CategoryType.EXPENSE
      case TransactionType.TRANSFER:
        return CategoryType.TRANSFER
      default:
        return undefined
    }
  }

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h3 className="text-sm font-medium">Advanced Filters</h3>
        {hasActiveFilters && (
          <Button
            variant="ghost"
            size="sm"
            onClick={clearAllFilters}
            className="text-xs"
          >
            <X className="h-3 w-3 mr-1" />
            Clear All
          </Button>
        )}
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        {/* Account Filter */}
        <div className="space-y-2">
          <label className="text-xs font-medium text-muted-foreground">Account</label>
          <Select
            value={filters.accountId}
            onValueChange={(value) => onFiltersChange({ accountId: value })}
          >
            <SelectTrigger>
              <SelectValue placeholder="All accounts" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="">All accounts</SelectItem>
              {loadingAccounts ? (
                <SelectItem value="loading" disabled>
                  Loading...
                </SelectItem>
              ) : (
                accounts.map((account) => (
                  <SelectItem key={account.id} value={account.id}>
                    {account.name} ({account.type.toLowerCase()})
                  </SelectItem>
                ))
              )}
            </SelectContent>
          </Select>
        </div>

        {/* Category Filter */}
        <div className="space-y-2">
          <label className="text-xs font-medium text-muted-foreground">Category</label>
          <CategorySelector
            value={filters.categoryId}
            onValueChange={(value) => onFiltersChange({ categoryId: value })}
            type={getCategoryType()}
            placeholder="All categories"
          />
        </div>

        {/* Start Date Filter */}
        <div className="space-y-2">
          <label className="text-xs font-medium text-muted-foreground">Start Date</label>
          <Popover>
            <PopoverTrigger asChild>
              <Button
                variant="outline"
                className={cn(
                  "w-full justify-start text-left font-normal",
                  !filters.startDate && "text-muted-foreground"
                )}
              >
                <CalendarIcon className="mr-2 h-4 w-4" />
                {filters.startDate ? (
                  format(new Date(filters.startDate), "PPP")
                ) : (
                  <span>Pick start date</span>
                )}
              </Button>
            </PopoverTrigger>
            <PopoverContent className="w-auto p-0" align="start">
              <Calendar
                mode="single"
                selected={filters.startDate ? new Date(filters.startDate) : undefined}
                onSelect={(date) => 
                  onFiltersChange({ 
                    startDate: date ? date.toISOString().split('T')[0] : '' 
                  })
                }
                disabled={(date) =>
                  date > new Date() || date < new Date("1900-01-01")
                }
                initialFocus
              />
            </PopoverContent>
          </Popover>
        </div>

        {/* End Date Filter */}
        <div className="space-y-2">
          <label className="text-xs font-medium text-muted-foreground">End Date</label>
          <Popover>
            <PopoverTrigger asChild>
              <Button
                variant="outline"
                className={cn(
                  "w-full justify-start text-left font-normal",
                  !filters.endDate && "text-muted-foreground"
                )}
              >
                <CalendarIcon className="mr-2 h-4 w-4" />
                {filters.endDate ? (
                  format(new Date(filters.endDate), "PPP")
                ) : (
                  <span>Pick end date</span>
                )}
              </Button>
            </PopoverTrigger>
            <PopoverContent className="w-auto p-0" align="start">
              <Calendar
                mode="single"
                selected={filters.endDate ? new Date(filters.endDate) : undefined}
                onSelect={(date) => 
                  onFiltersChange({ 
                    endDate: date ? date.toISOString().split('T')[0] : '' 
                  })
                }
                disabled={(date) => {
                  const today = new Date()
                  const startDate = filters.startDate ? new Date(filters.startDate) : new Date("1900-01-01")
                  return date > today || date < startDate
                }}
                initialFocus
              />
            </PopoverContent>
          </Popover>
        </div>
      </div>

      {/* Active Filters Summary */}
      {hasActiveFilters && (
        <div className="flex flex-wrap gap-2 pt-2 border-t">
          <span className="text-xs text-muted-foreground">Active filters:</span>
          
          {filters.type && filters.type !== 'ALL' && (
            <div className="flex items-center gap-1 px-2 py-1 bg-primary/10 text-primary text-xs rounded-md">
              Type: {filters.type.toLowerCase()}
              <Button
                variant="ghost"
                size="sm"
                className="h-auto p-0 text-primary hover:text-primary/80"
                onClick={() => onFiltersChange({ type: 'ALL' })}
              >
                <X className="h-3 w-3" />
              </Button>
            </div>
          )}

          {filters.accountId && (
            <div className="flex items-center gap-1 px-2 py-1 bg-primary/10 text-primary text-xs rounded-md">
              Account: {accounts.find(a => a.id === filters.accountId)?.name || 'Selected'}
              <Button
                variant="ghost"
                size="sm"
                className="h-auto p-0 text-primary hover:text-primary/80"
                onClick={() => onFiltersChange({ accountId: '' })}
              >
                <X className="h-3 w-3" />
              </Button>
            </div>
          )}

          {filters.categoryId && (
            <div className="flex items-center gap-1 px-2 py-1 bg-primary/10 text-primary text-xs rounded-md">
              Category: Selected
              <Button
                variant="ghost"
                size="sm"
                className="h-auto p-0 text-primary hover:text-primary/80"
                onClick={() => onFiltersChange({ categoryId: '' })}
              >
                <X className="h-3 w-3" />
              </Button>
            </div>
          )}

          {filters.startDate && (
            <div className="flex items-center gap-1 px-2 py-1 bg-primary/10 text-primary text-xs rounded-md">
              From: {format(new Date(filters.startDate), 'MMM d, yyyy')}
              <Button
                variant="ghost"
                size="sm"
                className="h-auto p-0 text-primary hover:text-primary/80"
                onClick={() => onFiltersChange({ startDate: '' })}
              >
                <X className="h-3 w-3" />
              </Button>
            </div>
          )}

          {filters.endDate && (
            <div className="flex items-center gap-1 px-2 py-1 bg-primary/10 text-primary text-xs rounded-md">
              To: {format(new Date(filters.endDate), 'MMM d, yyyy')}
              <Button
                variant="ghost"
                size="sm"
                className="h-auto p-0 text-primary hover:text-primary/80"
                onClick={() => onFiltersChange({ endDate: '' })}
              >
                <X className="h-3 w-3" />
              </Button>
            </div>
          )}
        </div>
      )}
    </div>
  )
}