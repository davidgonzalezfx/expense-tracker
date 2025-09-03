'use client';

import { useAuth } from '@/lib/hooks/use-auth';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Loader2, ArrowLeft, Calendar } from 'lucide-react';
import { useRouter } from 'next/navigation';
import { useEffect, useState } from 'react';
import Link from 'next/link';
import { CategoryType } from '@/lib/generated/prisma';
import { toast } from 'sonner';

interface Category {
  id: string;
  name: string;
  type: CategoryType;
  color: string;
  icon: string | null;
  isActive: boolean;
}

interface Budget {
  id: string;
  amount: number;
  period: string;
  startDate: string;
  endDate: string;
  isActive: boolean;
  category: Category;
}

export default function EditBudgetPage({ params }: { params: { id: string } }) {
  const { user, loading } = useAuth();
  const router = useRouter();
  const [budget, setBudget] = useState<Budget | null>(null);
  const [categories, setCategories] = useState<Category[]>([]);
  const [budgetLoading, setBudgetLoading] = useState(true);
  const [categoriesLoading, setCategoriesLoading] = useState(true);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [formData, setFormData] = useState({
    categoryId: '',
    amount: '',
    period: 'monthly',
    startDate: '',
    endDate: ''
  });

  useEffect(() => {
    if (!loading && !user) {
      router.push('/login');
    }
  }, [user, loading, router]);

  useEffect(() => {
    const fetchBudget = async () => {
      if (!user) return;
      
      try {
        setBudgetLoading(true);
        const response = await fetch(`/api/budgets/${params.id}`);
        if (response.ok) {
          const data = await response.json();
          setBudget(data);
          setFormData({
            categoryId: data.category.id,
            amount: data.amount.toString(),
            period: data.period,
            startDate: data.startDate.split('T')[0],
            endDate: data.endDate.split('T')[0]
          });
        } else if (response.status === 404) {
          toast.error('Budget not found');
          router.push('/dashboard/budgets');
        }
      } catch (error) {
        console.error('Failed to fetch budget:', error);
        toast.error('Failed to load budget');
      } finally {
        setBudgetLoading(false);
      }
    };

    if (user) {
      fetchBudget();
    }
  }, [user, params.id, router]);

  useEffect(() => {
    const fetchCategories = async () => {
      if (!user) return;
      
      try {
        setCategoriesLoading(true);
        const response = await fetch('/api/categories');
        if (response.ok) {
          const data = await response.json();
          // Filter to only show expense categories for budgets
          const expenseCategories = data.filter((cat: Category) => cat.type === 'EXPENSE' && cat.isActive);
          setCategories(expenseCategories);
        }
      } catch (error) {
        console.error('Failed to fetch categories:', error);
        toast.error('Failed to load categories');
      } finally {
        setCategoriesLoading(false);
      }
    };

    if (user) {
      fetchCategories();
    }
  }, [user]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!formData.categoryId || !formData.amount || !formData.startDate || !formData.endDate) {
      toast.error('Please fill in all required fields');
      return;
    }

    const amount = parseFloat(formData.amount);
    if (amount <= 0) {
      toast.error('Budget amount must be greater than 0');
      return;
    }

    const startDate = new Date(formData.startDate);
    const endDate = new Date(formData.endDate);
    if (endDate <= startDate) {
      toast.error('End date must be after start date');
      return;
    }

    setIsSubmitting(true);

    try {
      const response = await fetch(`/api/budgets/${params.id}`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          categoryId: formData.categoryId,
          amount: amount,
          period: formData.period,
          startDate: formData.startDate,
          endDate: formData.endDate,
        }),
      });

      if (response.ok) {
        toast.success('Budget updated successfully');
        router.push('/dashboard/budgets');
      } else {
        const error = await response.text();
        toast.error(error || 'Failed to update budget');
      }
    } catch (error) {
      console.error('Update budget error:', error);
      toast.error('Failed to update budget');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleInputChange = (field: keyof typeof formData, value: string) => {
    setFormData(prev => ({ ...prev, [field]: value }));
  };

  const selectedCategory = categories.find(cat => cat.id === formData.categoryId);

  if (loading || budgetLoading || categoriesLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <Loader2 className="h-8 w-8 animate-spin" />
      </div>
    );
  }

  if (!user || !budget) {
    return null;
  }

  return (
    <div className="min-h-screen bg-background p-4">
      <div className="max-w-2xl mx-auto space-y-8">
        {/* Header */}
        <div className="flex items-center gap-4">
          <Link href="/dashboard/budgets">
            <Button variant="outline" size="sm">
              <ArrowLeft className="mr-2 h-4 w-4" />
              Back
            </Button>
          </Link>
          <div>
            <h1 className="text-3xl font-bold">Edit Budget</h1>
            <p className="text-muted-foreground">Update your budget details</p>
          </div>
        </div>

        {/* Form */}
        <Card>
          <CardHeader>
            <CardTitle>Budget Details</CardTitle>
            <CardDescription>
              Update your budget for "{budget.category.name}". Changes will affect future tracking.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleSubmit} className="space-y-6">
              {/* Category Selection */}
              <div className="space-y-2">
                <Label htmlFor="category">Category *</Label>
                <Select value={formData.categoryId} onValueChange={(value) => handleInputChange('categoryId', value)}>
                  <SelectTrigger>
                    <SelectValue placeholder="Select an expense category" />
                  </SelectTrigger>
                  <SelectContent>
                    {categories.map((category) => (
                      <SelectItem key={category.id} value={category.id}>
                        <div className="flex items-center gap-2">
                          <div
                            className="w-4 h-4 rounded-full"
                            style={{ backgroundColor: category.color }}
                          />
                          <span>{category.icon}</span>
                          <span>{category.name}</span>
                        </div>
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                {formData.categoryId !== budget.category.id && (
                  <p className="text-xs text-amber-600 dark:text-amber-400">
                    Warning: Changing the category will affect budget tracking calculations.
                  </p>
                )}
              </div>

              {/* Budget Amount */}
              <div className="space-y-2">
                <Label htmlFor="amount">Budget Amount *</Label>
                <div className="relative">
                  <span className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground">$</span>
                  <Input
                    id="amount"
                    type="number"
                    step="0.01"
                    min="0"
                    placeholder="0.00"
                    value={formData.amount}
                    onChange={(e) => handleInputChange('amount', e.target.value)}
                    className="pl-8"
                    required
                  />
                </div>
              </div>

              {/* Period Selection */}
              <div className="space-y-2">
                <Label htmlFor="period">Budget Period *</Label>
                <Select value={formData.period} onValueChange={(value) => handleInputChange('period', value)}>
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="weekly">Weekly</SelectItem>
                    <SelectItem value="monthly">Monthly</SelectItem>
                    <SelectItem value="yearly">Yearly</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              {/* Date Range */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="startDate">Start Date *</Label>
                  <Input
                    id="startDate"
                    type="date"
                    value={formData.startDate}
                    onChange={(e) => handleInputChange('startDate', e.target.value)}
                    required
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="endDate">End Date *</Label>
                  <Input
                    id="endDate"
                    type="date"
                    value={formData.endDate}
                    onChange={(e) => handleInputChange('endDate', e.target.value)}
                    min={formData.startDate}
                    required
                  />
                </div>
              </div>

              {/* Warning about date changes */}
              {(formData.startDate !== budget.startDate.split('T')[0] || formData.endDate !== budget.endDate.split('T')[0]) && (
                <div className="p-4 bg-amber-50 dark:bg-amber-950/50 border border-amber-200 dark:border-amber-800 rounded-lg">
                  <p className="text-sm text-amber-700 dark:text-amber-300">
                    <strong>Note:</strong> Changing the budget period will recalculate spending based on the new date range.
                  </p>
                </div>
              )}

              {/* Preview */}
              {selectedCategory && formData.amount && (
                <div className="p-4 border rounded-lg bg-muted/50">
                  <p className="text-sm font-medium mb-3">Updated Budget Preview:</p>
                  <div className="flex items-center gap-3 mb-3">
                    <div
                      className="w-10 h-10 rounded-full flex items-center justify-center text-white font-semibold"
                      style={{ backgroundColor: selectedCategory.color }}
                    >
                      {selectedCategory.icon || selectedCategory.name.charAt(0)}
                    </div>
                    <div>
                      <p className="font-medium">{selectedCategory.name}</p>
                      <p className="text-sm text-muted-foreground">
                        ${parseFloat(formData.amount || '0').toFixed(2)} per {formData.period.replace('ly', '')}
                      </p>
                    </div>
                  </div>
                  <div className="flex items-center gap-2 text-sm text-muted-foreground">
                    <Calendar className="h-4 w-4" />
                    <span>
                      {formData.startDate && formData.endDate && (
                        `${new Date(formData.startDate).toLocaleDateString()} - ${new Date(formData.endDate).toLocaleDateString()}`
                      )}
                    </span>
                  </div>
                </div>
              )}

              {/* Submit Buttons */}
              <div className="flex gap-4 pt-6">
                <Link href="/dashboard/budgets" className="flex-1">
                  <Button type="button" variant="outline" className="w-full">
                    Cancel
                  </Button>
                </Link>
                <Button 
                  type="submit" 
                  className="flex-1"
                  disabled={isSubmitting || !formData.categoryId || !formData.amount}
                >
                  {isSubmitting ? (
                    <>
                      <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                      Updating...
                    </>
                  ) : (
                    'Update Budget'
                  )}
                </Button>
              </div>
            </form>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}