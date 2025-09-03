'use client';

import { useAuth } from '@/lib/hooks/use-auth';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Progress } from '@/components/ui/progress';
import { 
  Loader2, 
  Plus,
  Edit,
  Trash2,
  TrendingUp,
  TrendingDown,
  AlertCircle,
  Target,
  DollarSign,
  Calendar,
  AlertTriangle
} from 'lucide-react';
import { useRouter } from 'next/navigation';
import { useEffect, useState } from 'react';
import Link from 'next/link';
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger } from '@/components/ui/alert-dialog';
import { toast } from 'sonner';

interface Budget {
  id: string;
  amount: number;
  period: string;
  startDate: string;
  endDate: string;
  isActive: boolean;
  category: {
    id: string;
    name: string;
    type: string;
    color: string;
    icon: string | null;
  };
}

interface BudgetWithSpent extends Budget {
  spent: number;
  remainingDays: number;
  isOverBudget: boolean;
  percentageUsed: number;
}

export default function BudgetsPage() {
  const { user, loading } = useAuth();
  const router = useRouter();
  const [budgets, setBudgets] = useState<BudgetWithSpent[]>([]);
  const [budgetsLoading, setBudgetsLoading] = useState(true);

  useEffect(() => {
    if (!loading && !user) {
      router.push('/login');
    }
  }, [user, loading, router]);

  useEffect(() => {
    const fetchBudgets = async () => {
      if (!user) return;
      
      try {
        setBudgetsLoading(true);
        const response = await fetch('/api/budgets');
        if (response.ok) {
          const budgetData = await response.json();
          
          // For each budget, fetch spending data
          const budgetsWithSpent = await Promise.all(
            budgetData.map(async (budget: Budget) => {
              try {
                // Fetch transactions for this category within the budget period
                const transactionsRes = await fetch(
                  `/api/transactions?category=${budget.category.id}&startDate=${budget.startDate}&endDate=${budget.endDate}&limit=1000`
                );
                
                let spent = 0;
                if (transactionsRes.ok) {
                  const transData = await transactionsRes.json();
                  const transactions = transData.transactions || [];
                  
                  // Only count expenses for budget tracking
                  spent = transactions
                    .filter((t: any) => t.type === 'EXPENSE')
                    .reduce((sum: number, t: any) => sum + t.amount, 0);
                }
                
                const now = new Date();
                const endDate = new Date(budget.endDate);
                const remainingDays = Math.max(0, Math.ceil((endDate.getTime() - now.getTime()) / (1000 * 60 * 60 * 24)));
                const isOverBudget = spent > budget.amount;
                const percentageUsed = budget.amount > 0 ? (spent / budget.amount) * 100 : 0;
                
                return {
                  ...budget,
                  spent,
                  remainingDays,
                  isOverBudget,
                  percentageUsed
                };
              } catch (error) {
                console.error(`Failed to fetch spending for budget ${budget.id}:`, error);
                return {
                  ...budget,
                  spent: 0,
                  remainingDays: 0,
                  isOverBudget: false,
                  percentageUsed: 0
                };
              }
            })
          );
          
          setBudgets(budgetsWithSpent);
        }
      } catch (error) {
        console.error('Failed to fetch budgets:', error);
        toast.error('Failed to load budgets');
      } finally {
        setBudgetsLoading(false);
      }
    };

    if (user) {
      fetchBudgets();
    }
  }, [user]);

  const formatCurrency = (amount: number) => {
    return new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency: 'USD',
    }).format(amount);
  };

  const getBudgetStatusColor = (budget: BudgetWithSpent) => {
    if (budget.isOverBudget) return 'text-red-600';
    if (budget.percentageUsed > 80) return 'text-amber-600';
    return 'text-green-600';
  };

  const getBudgetIcon = (budget: BudgetWithSpent) => {
    if (budget.isOverBudget) return <AlertTriangle className="h-4 w-4 text-red-500" />;
    if (budget.percentageUsed > 80) return <AlertCircle className="h-4 w-4 text-amber-500" />;
    return <Target className="h-4 w-4 text-green-500" />;
  };

  const handleDeleteBudget = async (budgetId: string) => {
    try {
      const response = await fetch(`/api/budgets/${budgetId}`, {
        method: 'DELETE',
      });

      if (response.ok) {
        setBudgets(prev => prev.filter(budget => budget.id !== budgetId));
        toast.success('Budget deleted successfully');
      } else {
        const error = await response.text();
        toast.error(error || 'Failed to delete budget');
      }
    } catch (error) {
      console.error('Delete budget error:', error);
      toast.error('Failed to delete budget');
    }
  };

  // Calculate summary statistics
  const totalBudgeted = budgets.reduce((sum, budget) => sum + budget.amount, 0);
  const totalSpent = budgets.reduce((sum, budget) => sum + budget.spent, 0);
  const overBudgetCount = budgets.filter(b => b.isOverBudget).length;
  const nearLimitCount = budgets.filter(b => !b.isOverBudget && b.percentageUsed > 80).length;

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

  return (
    <div className="min-h-screen bg-background p-4">
      <div className="max-w-6xl mx-auto space-y-8">
        {/* Header */}
        <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
          <div>
            <h1 className="text-3xl font-bold">Budgets</h1>
            <p className="text-muted-foreground">Track and manage your spending limits</p>
          </div>
          <div className="flex gap-2">
            <Link href="/dashboard">
              <Button variant="outline">Back to Dashboard</Button>
            </Link>
            <Link href="/dashboard/budgets/new">
              <Button>
                <Plus className="mr-2 h-4 w-4" />
                Add Budget
              </Button>
            </Link>
          </div>
        </div>

        {/* Summary Cards */}
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
          <Card>
            <CardContent className="p-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm font-medium text-muted-foreground">Total Budgeted</p>
                  <p className="text-2xl font-bold">{formatCurrency(totalBudgeted)}</p>
                </div>
                <Target className="h-8 w-8 text-muted-foreground" />
              </div>
            </CardContent>
          </Card>
          
          <Card>
            <CardContent className="p-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm font-medium text-muted-foreground">Total Spent</p>
                  <p className={`text-2xl font-bold ${totalSpent > totalBudgeted ? 'text-red-600' : 'text-green-600'}`}>
                    {formatCurrency(totalSpent)}
                  </p>
                </div>
                <DollarSign className="h-8 w-8 text-muted-foreground" />
              </div>
            </CardContent>
          </Card>
          
          <Card>
            <CardContent className="p-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm font-medium text-muted-foreground">Over Budget</p>
                  <p className="text-2xl font-bold text-red-600">{overBudgetCount}</p>
                  <p className="text-xs text-muted-foreground">budgets</p>
                </div>
                <AlertTriangle className="h-8 w-8 text-red-500" />
              </div>
            </CardContent>
          </Card>
          
          <Card>
            <CardContent className="p-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm font-medium text-muted-foreground">Near Limit</p>
                  <p className="text-2xl font-bold text-amber-600">{nearLimitCount}</p>
                  <p className="text-xs text-muted-foreground">budgets</p>
                </div>
                <AlertCircle className="h-8 w-8 text-amber-500" />
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Budgets Grid */}
        {budgetsLoading ? (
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
                    <div className="space-y-2">
                      <div className="h-6 bg-muted rounded"></div>
                      <div className="h-2 bg-muted rounded"></div>
                    </div>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        ) : budgets.length === 0 ? (
          <Card>
            <CardContent className="p-12 text-center">
              <Target className="mx-auto h-16 w-16 text-muted-foreground mb-4" />
              <h3 className="text-lg font-semibold mb-2">No budgets yet</h3>
              <p className="text-muted-foreground mb-4">
                Create your first budget to start tracking your spending limits
              </p>
              <Link href="/dashboard/budgets/new">
                <Button>
                  <Plus className="mr-2 h-4 w-4" />
                  Add Your First Budget
                </Button>
              </Link>
            </CardContent>
          </Card>
        ) : (
          <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
            {budgets.map((budget) => (
              <Card key={budget.id} className={`${!budget.isActive ? 'opacity-60' : ''}`}>
                <CardHeader className="pb-3">
                  <div className="flex items-start justify-between">
                    <div className="flex items-center space-x-3">
                      <div 
                        className="w-10 h-10 rounded-full flex items-center justify-center text-lg font-semibold text-white"
                        style={{ backgroundColor: budget.category.color }}
                      >
                        {budget.category.icon || budget.category.name.charAt(0)}
                      </div>
                      <div>
                        <CardTitle className="text-lg">{budget.category.name}</CardTitle>
                        <div className="flex items-center gap-2">
                          <Badge variant="secondary" className="text-xs">
                            {budget.period}
                          </Badge>
                          {!budget.isActive && (
                            <Badge variant="destructive" className="text-xs">
                              Inactive
                            </Badge>
                          )}
                        </div>
                      </div>
                    </div>
                    {getBudgetIcon(budget)}
                  </div>
                </CardHeader>
                <CardContent className="pt-0">
                  <div className="space-y-4">
                    {/* Budget Amount and Spent */}
                    <div className="space-y-2">
                      <div className="flex justify-between items-center">
                        <span className="text-sm text-muted-foreground">Budget</span>
                        <span className="font-semibold">{formatCurrency(budget.amount)}</span>
                      </div>
                      <div className="flex justify-between items-center">
                        <span className="text-sm text-muted-foreground">Spent</span>
                        <span className={`font-semibold ${getBudgetStatusColor(budget)}`}>
                          {formatCurrency(budget.spent)}
                        </span>
                      </div>
                      <div className="flex justify-between items-center">
                        <span className="text-sm text-muted-foreground">Remaining</span>
                        <span className={`font-semibold ${getBudgetStatusColor(budget)}`}>
                          {formatCurrency(Math.max(0, budget.amount - budget.spent))}
                        </span>
                      </div>
                    </div>

                    {/* Progress Bar */}
                    <div className="space-y-2">
                      <div className="flex justify-between text-sm">
                        <span className="text-muted-foreground">Progress</span>
                        <span className={getBudgetStatusColor(budget)}>
                          {Math.round(budget.percentageUsed)}%
                        </span>
                      </div>
                      <Progress 
                        value={Math.min(budget.percentageUsed, 100)} 
                        className="h-2"
                      />
                      {budget.isOverBudget && (
                        <p className="text-xs text-red-600 flex items-center gap-1">
                          <AlertTriangle className="h-3 w-3" />
                          Over budget by {formatCurrency(budget.spent - budget.amount)}
                        </p>
                      )}
                    </div>

                    {/* Period Info */}
                    <div className="text-xs text-muted-foreground space-y-1">
                      <div className="flex items-center gap-1">
                        <Calendar className="h-3 w-3" />
                        <span>
                          {new Date(budget.startDate).toLocaleDateString()} - {new Date(budget.endDate).toLocaleDateString()}
                        </span>
                      </div>
                      <p>
                        {budget.remainingDays > 0 
                          ? `${budget.remainingDays} days remaining`
                          : 'Budget period ended'
                        }
                      </p>
                    </div>
                    
                    {/* Action Buttons */}
                    <div className="flex gap-2 pt-2">
                      <Link href={`/dashboard/budgets/${budget.id}/edit`} className="flex-1">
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
                            <AlertDialogTitle>Delete Budget</AlertDialogTitle>
                            <AlertDialogDescription>
                              Are you sure you want to delete the budget for "{budget.category.name}"?
                              This action cannot be undone.
                            </AlertDialogDescription>
                          </AlertDialogHeader>
                          <AlertDialogFooter>
                            <AlertDialogCancel>Cancel</AlertDialogCancel>
                            <AlertDialogAction
                              onClick={() => handleDeleteBudget(budget.id)}
                              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
                            >
                              Delete
                            </AlertDialogAction>
                          </AlertDialogFooter>
                        </AlertDialogContent>
                      </AlertDialog>
                    </div>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}