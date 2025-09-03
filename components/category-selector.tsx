'use client'

import { useState, useEffect } from 'react'
import { 
  Select, 
  SelectContent, 
  SelectItem, 
  SelectTrigger, 
  SelectValue 
} from '@/components/ui/select'
import { Badge } from '@/components/ui/badge'
import { CategoryType } from '@/lib/generated/prisma'

interface Category {
  id: string
  name: string
  type: CategoryType
  color: string
  icon?: string | null
}

interface CategorySelectorProps {
  value?: string
  onValueChange: (value: string) => void
  type?: CategoryType
  placeholder?: string
  className?: string
}

export function CategorySelector({
  value,
  onValueChange,
  type,
  placeholder = "Select category...",
  className
}: CategorySelectorProps) {
  const [categories, setCategories] = useState<Category[]>([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    const fetchCategories = async () => {
      try {
        const params = new URLSearchParams()
        if (type) {
          params.append('type', type)
        }
        
        const response = await fetch(`/api/categories?${params}`)
        if (response.ok) {
          const data = await response.json()
          setCategories(data)
        }
      } catch (error) {
        console.error('Failed to fetch categories:', error)
      } finally {
        setLoading(false)
      }
    }

    fetchCategories()
  }, [type])

  const selectedCategory = categories.find(cat => cat.id === value)

  return (
    <Select value={value} onValueChange={onValueChange}>
      <SelectTrigger className={className}>
        <SelectValue placeholder={placeholder}>
          {selectedCategory && (
            <div className="flex items-center gap-2">
              <div
                className="w-3 h-3 rounded-full"
                style={{ backgroundColor: selectedCategory.color }}
              />
              <span>{selectedCategory.name}</span>
              <Badge variant="outline" className="text-xs">
                {selectedCategory.type.toLowerCase()}
              </Badge>
            </div>
          )}
        </SelectValue>
      </SelectTrigger>
      <SelectContent>
        {loading ? (
          <SelectItem value="loading" disabled>
            Loading categories...
          </SelectItem>
        ) : categories.length === 0 ? (
          <SelectItem value="empty" disabled>
            No categories found
          </SelectItem>
        ) : (
          categories.map((category) => (
            <SelectItem key={category.id} value={category.id}>
              <div className="flex items-center gap-2">
                <div
                  className="w-3 h-3 rounded-full"
                  style={{ backgroundColor: category.color }}
                />
                <span>{category.name}</span>
                <Badge variant="outline" className="text-xs">
                  {category.type.toLowerCase()}
                </Badge>
              </div>
            </SelectItem>
          ))
        )}
      </SelectContent>
    </Select>
  )
}