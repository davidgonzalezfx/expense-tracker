'use client';

import { useAuth } from '@/lib/hooks/use-auth';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { 
  Loader2, 
  Plus,
  Edit,
  Trash2,
  TrendingUp,
  TrendingDown,
  ArrowRightLeft,
  AlertCircle
} from 'lucide-react';
import { useRouter } from 'next/navigation';
import { useEffect, useState } from 'react';
import Link from 'next/link';
import { CategoryType } from '@/lib/generated/prisma';
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger } from '@/components/ui/alert-dialog';
import { toast } from 'sonner';

interface Category {
  id: string;
  name: string;
  type: CategoryType;
  color: string;
  icon: string | null;
  description: string | null;
  isActive: boolean;
  _count: {
    transactions: number;
    budgets: number;
  };
}

interface CategoryStats {
  totalSpent: number;
  transactionCount: number;
  lastTransaction: string | null;
}

export default function CategoriesPage() {
  const { user, loading } = useAuth();
  const router = useRouter();
  const [categories, setCategories] = useState<Category[]>([]);
  const [categoryStats, setCategoryStats] = useState<Record<string, CategoryStats>>({});
  const [categoriesLoading, setCategoriesLoading] = useState(true);

  useEffect(() => {
    if (!loading && !user) {
      router.push('/login');
    }
  }, [user, loading, router]);

  useEffect(() => {
    const fetchCategories = async () => {
      if (!user) return;
      
      try {
        setCategoriesLoading(true);
        const response = await fetch('/api/categories');
        if (response.ok) {
          const data = await response.json();
          setCategories(data);
          
          // Fetch transaction stats for each category
          const statsPromises = data.map(async (category: Category) => {
            try {
              const transactionsRes = await fetch(`/api/transactions?category=${category.id}&limit=1000`);
              if (transactionsRes.ok) {
                const transData = await transactionsRes.json();
                const transactions = transData.transactions || [];
                
                const totalSpent = transactions.reduce((sum: number, t: any) => sum + t.amount, 0);
                const lastTransaction = transactions.length > 0 ? transactions[0].date : null;
                
                return {
                  categoryId: category.id,
                  stats: {
                    totalSpent,
                    transactionCount: transactions.length,
                    lastTransaction
                  }
                };
              }
            } catch (error) {
              console.error(`Failed to fetch stats for category ${category.id}:`, error);
            }
            return {
              categoryId: category.id,
              stats: { totalSpent: 0, transactionCount: 0, lastTransaction: null }
            };
          });
          
          const statsResults = await Promise.all(statsPromises);
          const statsMap = statsResults.reduce((acc, result) => {
            acc[result.categoryId] = result.stats;
            return acc;
          }, {} as Record<string, CategoryStats>);
          
          setCategoryStats(statsMap);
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

  const getCategoryTypeIcon = (type: CategoryType) => {
    switch (type) {
      case 'INCOME':
        return <TrendingUp className="h-4 w-4 text-green-500" />;
      case 'EXPENSE':
        return <TrendingDown className="h-4 w-4 text-red-500" />;
      case 'TRANSFER':
        return <ArrowRightLeft className="h-4 w-4 text-blue-500" />;
      default:
        return null;
    }
  };

  const getCategoryTypeLabel = (type: CategoryType) => {
    return type.toLowerCase().charAt(0).toUpperCase() + type.toLowerCase().slice(1);
  };

  const formatCurrency = (amount: number) => {
    return new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency: 'USD',
    }).format(amount);
  };

  const handleDeleteCategory = async (categoryId: string) => {
    try {
      const response = await fetch(`/api/categories/${categoryId}`, {
        method: 'DELETE',
      });

      if (response.ok) {
        setCategories(prev => prev.filter(category => category.id !== categoryId));
        toast.success('Category deleted successfully');
      } else {
        const error = await response.text();
        toast.error(error || 'Failed to delete category');
      }
    } catch (error) {
      console.error('Delete category error:', error);
      toast.error('Failed to delete category');
    }
  };

  // Separate categories by type
  const incomeCategories = categories.filter(c => c.type === 'INCOME');
  const expenseCategories = categories.filter(c => c.type === 'EXPENSE');
  const transferCategories = categories.filter(c => c.type === 'TRANSFER');

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <Loader2 className="h-8 w-8 animate-spin" />
      </div>
    );
  }

  if (!user) {
    return null;
  }

  const renderCategoryCard = (category: Category) => {
    const stats = categoryStats[category.id];
    
    return (
      <Card key={category.id} className={`${!category.isActive ? 'opacity-60' : ''}`}>
        <CardHeader className="pb-3">
          <div className="flex items-start justify-between">
            <div className="flex items-center space-x-3">
              <div 
                className="w-10 h-10 rounded-full flex items-center justify-center text-lg font-semibold text-white"
                style={{ backgroundColor: category.color }}
              >
                {category.icon || category.name.charAt(0)}
              </div>
              <div>
                <CardTitle className="text-lg">{category.name}</CardTitle>
                <div className="flex items-center gap-2">
                  <div className="flex items-center gap-1">
                    {getCategoryTypeIcon(category.type)}
                    <Badge variant="secondary" className="text-xs">
                      {getCategoryTypeLabel(category.type)}
                    </Badge>
                  </div>
                  {!category.isActive && (
                    <Badge variant="destructive" className="text-xs">
                      Inactive
                    </Badge>
                  )}
                </div>
              </div>
            </div>
          </div>
        </CardHeader>
        <CardContent className="pt-0">
          <div className="space-y-3">
            {stats && (
              <div className="grid grid-cols-2 gap-4 text-sm">
                <div>
                  <p className="text-muted-foreground">Total Amount</p>
                  <p className="font-semibold">
                    {formatCurrency(stats.totalSpent)}
                  </p>
                </div>
                <div>
                  <p className="text-muted-foreground">Transactions</p>
                  <p className="font-semibold">{stats.transactionCount}</p>
                </div>
              </div>
            )}
            
            {category.description && (
              <p className="text-sm text-muted-foreground line-clamp-2">
                {category.description}
              </p>
            )}

            <div className="flex items-center justify-between">
              <div className="text-xs text-muted-foreground">
                {category._count.budgets > 0 && (
                  <span>{category._count.budgets} budget{category._count.budgets > 1 ? 's' : ''}</span>
                )}
              </div>
              {stats?.lastTransaction && (
                <p className="text-xs text-muted-foreground">
                  Last used: {new Date(stats.lastTransaction).toLocaleDateString()}
                </p>
              )}
            </div>
            
            <div className="flex gap-2 pt-2">
              <Link href={`/dashboard/categories/${category.id}/edit`} className="flex-1">
                <Button variant="outline" size="sm" className="w-full">
                  <Edit className="mr-2 h-3 w-3" />
                  Edit
                </Button>
              </Link>
              <AlertDialog>
                <AlertDialogTrigger asChild>
                  <Button variant="outline" size="sm" className="px-2">
                    <Trash2 className="h-3 w-3" />
                  </Button>
                </AlertDialogTrigger>
                <AlertDialogContent>
                  <AlertDialogHeader>
                    <AlertDialogTitle>Delete Category</AlertDialogTitle>
                    <AlertDialogDescription>
                      Are you sure you want to delete "{category.name}"?
                      {(category._count.transactions > 0 || category._count.budgets > 0) && (
                        <div className="flex items-center gap-2 mt-2 p-2 bg-amber-50 dark:bg-amber-950/50 rounded border border-amber-200 dark:border-amber-800">
                          <AlertCircle className="h-4 w-4 text-amber-600" />
                          <span className="text-sm text-amber-700 dark:text-amber-300">
                            This category has {category._count.transactions} transactions and {category._count.budgets} budgets. 
                            It will be marked as inactive instead of deleted.
                          </span>
                        </div>
                      )}
                    </AlertDialogDescription>
                  </AlertDialogHeader>
                  <AlertDialogFooter>
                    <AlertDialogCancel>Cancel</AlertDialogCancel>
                    <AlertDialogAction
                      onClick={() => handleDeleteCategory(category.id)}
                      className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
                    >
                      {(category._count.transactions > 0 || category._count.budgets > 0) ? 'Deactivate' : 'Delete'}
                    </AlertDialogAction>
                  </AlertDialogFooter>
                </AlertDialogContent>
              </AlertDialog>
            </div>
          </div>
        </CardContent>
      </Card>
    );
  };

  return (
    <div className="min-h-screen bg-background p-4">
      <div className="max-w-6xl mx-auto space-y-8">
        {/* Header */}
        <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
          <div>
            <h1 className="text-3xl font-bold">Categories</h1>
            <p className="text-muted-foreground">Organize your transactions with categories</p>
          </div>
          <div className="flex gap-2">
            <Link href="/dashboard">
              <Button variant="outline">Back to Dashboard</Button>
            </Link>
            <Link href="/dashboard/categories/new">
              <Button>
                <Plus className="mr-2 h-4 w-4" />
                Add Category
              </Button>
            </Link>
          </div>
        </div>

        {categoriesLoading ? (
          <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
            {[...Array(6)].map((_, i) => (
              <Card key={i}>
                <CardContent className="p-6">
                  <div className="animate-pulse space-y-4">
                    <div className="flex items-center space-x-3">
                      <div className="w-10 h-10 bg-muted rounded-full"></div>
                      <div className="space-y-2 flex-1">
                        <div className="h-4 bg-muted rounded w-1/2"></div>
                        <div className="h-3 bg-muted rounded w-1/3"></div>
                      </div>
                    </div>
                    <div className="grid grid-cols-2 gap-4">
                      <div className="h-4 bg-muted rounded"></div>
                      <div className="h-4 bg-muted rounded"></div>
                    </div>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        ) : categories.length === 0 ? (
          <Card>
            <CardContent className="p-12 text-center">
              <div className="w-16 h-16 mx-auto mb-4 rounded-full bg-muted flex items-center justify-center">
                <TrendingUp className="h-8 w-8 text-muted-foreground" />
              </div>
              <h3 className="text-lg font-semibold mb-2">No categories yet</h3>
              <p className="text-muted-foreground mb-4">
                Create your first category to organize your transactions
              </p>
              <Link href="/dashboard/categories/new">
                <Button>
                  <Plus className="mr-2 h-4 w-4" />
                  Add Your First Category
                </Button>
              </Link>
            </CardContent>
          </Card>
        ) : (
          <div className="space-y-8">
            {/* Income Categories */}
            {incomeCategories.length > 0 && (
              <div>
                <div className="flex items-center gap-2 mb-4">
                  <TrendingUp className="h-5 w-5 text-green-500" />
                  <h2 className="text-xl font-semibold">Income Categories</h2>
                  <Badge variant="secondary">{incomeCategories.length}</Badge>
                </div>
                <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
                  {incomeCategories.map(renderCategoryCard)}
                </div>
              </div>
            )}

            {/* Expense Categories */}
            {expenseCategories.length > 0 && (
              <div>
                <div className="flex items-center gap-2 mb-4">
                  <TrendingDown className="h-5 w-5 text-red-500" />
                  <h2 className="text-xl font-semibold">Expense Categories</h2>
                  <Badge variant="secondary">{expenseCategories.length}</Badge>
                </div>
                <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
                  {expenseCategories.map(renderCategoryCard)}
                </div>
              </div>
            )}

            {/* Transfer Categories */}
            {transferCategories.length > 0 && (
              <div>
                <div className="flex items-center gap-2 mb-4">
                  <ArrowRightLeft className="h-5 w-5 text-blue-500" />
                  <h2 className="text-xl font-semibold">Transfer Categories</h2>
                  <Badge variant="secondary">{transferCategories.length}</Badge>
                </div>
                <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
                  {transferCategories.map(renderCategoryCard)}
                </div>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}