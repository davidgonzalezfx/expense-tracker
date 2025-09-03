'use client';

import { useAuth } from '@/lib/hooks/use-auth';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { 
  Loader2, 
  ArrowLeft,
  Edit,
  Trash2,
  TrendingUp,
  TrendingDown,
  ArrowRightLeft,
  DollarSign,
  Calendar,
  Wallet,
  CreditCard,
  Banknote,
  PiggyBank
} from 'lucide-react';
import { useRouter } from 'next/navigation';
import { useEffect, useState } from 'react';
import Link from 'next/link';
import { AccountType } from '@/lib/generated/prisma';
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger } from '@/components/ui/alert-dialog';
import { toast } from 'sonner';

interface Transaction {
  id: string;
  amount: number;
  type: string;
  description: string | null;
  date: string;
  category: {
    name: string;
    color: string;
  };
}

interface Account {
  id: string;
  name: string;
  type: AccountType;
  balance: number;
  currency: string;
  description: string | null;
  isActive: boolean;
  createdAt: string;
  _count: {
    transactions: number;
  };
  transactions: Transaction[];
}

export default function AccountDetailPage({ params }: { params: { id: string } }) {
  const { user, loading } = useAuth();
  const router = useRouter();
  const [account, setAccount] = useState<Account | null>(null);
  const [accountLoading, setAccountLoading] = useState(true);

  useEffect(() => {
    if (!loading && !user) {
      router.push('/login');
    }
  }, [user, loading, router]);

  useEffect(() => {
    const fetchAccount = async () => {
      if (!user) return;
      
      try {
        setAccountLoading(true);
        const response = await fetch(`/api/accounts/${params.id}`);
        if (response.ok) {
          const data = await response.json();
          setAccount(data);
        } else if (response.status === 404) {
          toast.error('Account not found');
          router.push('/dashboard/accounts');
        }
      } catch (error) {
        console.error('Failed to fetch account:', error);
        toast.error('Failed to load account');
      } finally {
        setAccountLoading(false);
      }
    };

    if (user) {
      fetchAccount();
    }
  }, [user, params.id, router]);

  const getAccountIcon = (type: AccountType) => {
    switch (type) {
      case 'CHECKING':
        return <Banknote className="h-6 w-6" />;
      case 'SAVINGS':
        return <PiggyBank className="h-6 w-6" />;
      case 'CREDIT_CARD':
        return <CreditCard className="h-6 w-6" />;
      case 'CASH':
        return <Wallet className="h-6 w-6" />;
      case 'INVESTMENT':
        return <TrendingUp className="h-6 w-6" />;
      default:
        return <Wallet className="h-6 w-6" />;
    }
  };

  const getAccountTypeLabel = (type: AccountType) => {
    return type.toLowerCase().replace('_', ' ').replace(/\b\w/g, l => l.toUpperCase());
  };

  const formatCurrency = (amount: number, currency: string = 'USD') => {
    return new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency,
    }).format(amount);
  };

  const getTransactionIcon = (type: string) => {
    switch (type) {
      case 'INCOME':
        return <TrendingUp className="h-4 w-4 text-green-500" />;
      case 'EXPENSE':
        return <TrendingDown className="h-4 w-4 text-red-500" />;
      case 'TRANSFER':
        return <ArrowRightLeft className="h-4 w-4 text-blue-500" />;
      default:
        return <DollarSign className="h-4 w-4" />;
    }
  };

  const handleDeleteAccount = async () => {
    if (!account) return;

    try {
      const response = await fetch(`/api/accounts/${account.id}`, {
        method: 'DELETE',
      });

      if (response.ok) {
        toast.success('Account deleted successfully');
        router.push('/dashboard/accounts');
      } else {
        const error = await response.text();
        toast.error(error || 'Failed to delete account');
      }
    } catch (error) {
      console.error('Delete account error:', error);
      toast.error('Failed to delete account');
    }
  };

  if (loading || accountLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <Loader2 className="h-8 w-8 animate-spin" />
      </div>
    );
  }

  if (!user || !account) {
    return null;
  }

  const runningBalance = account.transactions
    .sort((a, b) => new Date(a.date).getTime() - new Date(b.date).getTime())
    .reduce((acc, transaction, index) => {
      const previousBalance = index === 0 ? account.balance : acc[index - 1].runningBalance;
      const change = transaction.type === 'INCOME' ? transaction.amount : -transaction.amount;
      acc.push({
        ...transaction,
        runningBalance: previousBalance - change // Subtract because we're going backwards from current balance
      });
      return acc;
    }, [] as (Transaction & { runningBalance: number })[])
    .reverse(); // Show most recent first

  return (
    <div className="min-h-screen bg-background p-4">
      <div className="max-w-6xl mx-auto space-y-8">
        {/* Header */}
        <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
          <div className="flex items-center gap-4">
            <Link href="/dashboard/accounts">
              <Button variant="outline" size="sm">
                <ArrowLeft className="mr-2 h-4 w-4" />
                Back
              </Button>
            </Link>
            <div className="flex items-center gap-3">
              {getAccountIcon(account.type)}
              <div>
                <h1 className="text-3xl font-bold">{account.name}</h1>
                <div className="flex items-center gap-2">
                  <Badge variant="secondary">
                    {getAccountTypeLabel(account.type)}
                  </Badge>
                  {!account.isActive && (
                    <Badge variant="destructive">
                      Inactive
                    </Badge>
                  )}
                </div>
              </div>
            </div>
          </div>
          <div className="flex gap-2">
            <Link href={`/dashboard/accounts/${account.id}/edit`}>
              <Button variant="outline">
                <Edit className="mr-2 h-4 w-4" />
                Edit
              </Button>
            </Link>
            <AlertDialog>
              <AlertDialogTrigger asChild>
                <Button variant="outline">
                  <Trash2 className="mr-2 h-4 w-4" />
                  Delete
                </Button>
              </AlertDialogTrigger>
              <AlertDialogContent>
                <AlertDialogHeader>
                  <AlertDialogTitle>Delete Account</AlertDialogTitle>
                  <AlertDialogDescription>
                    Are you sure you want to delete "{account.name}"?
                    {account._count.transactions > 0 
                      ? ' This account has transactions and will be marked as inactive instead of deleted.'
                      : ' This action cannot be undone.'
                    }
                  </AlertDialogDescription>
                </AlertDialogHeader>
                <AlertDialogFooter>
                  <AlertDialogCancel>Cancel</AlertDialogCancel>
                  <AlertDialogAction
                    onClick={handleDeleteAccount}
                    className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
                  >
                    {account._count.transactions > 0 ? 'Deactivate' : 'Delete'}
                  </AlertDialogAction>
                </AlertDialogFooter>
              </AlertDialogContent>
            </AlertDialog>
          </div>
        </div>

        {/* Account Overview */}
        <div className="grid gap-6 md:grid-cols-2">
          <Card>
            <CardHeader>
              <CardTitle>Account Balance</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                <div>
                  <p className="text-3xl font-bold">
                    {formatCurrency(account.balance, account.currency)}
                  </p>
                  <p className="text-sm text-muted-foreground">
                    Current balance • {account.currency}
                  </p>
                </div>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Account Information</CardTitle>
            </CardHeader>
            <CardContent>
              <dl className="space-y-3">
                <div>
                  <dt className="text-sm font-medium text-muted-foreground">Type</dt>
                  <dd className="text-sm font-medium">{getAccountTypeLabel(account.type)}</dd>
                </div>
                <div>
                  <dt className="text-sm font-medium text-muted-foreground">Currency</dt>
                  <dd className="text-sm font-medium">{account.currency}</dd>
                </div>
                <div>
                  <dt className="text-sm font-medium text-muted-foreground">Transactions</dt>
                  <dd className="text-sm font-medium">{account._count.transactions}</dd>
                </div>
                <div>
                  <dt className="text-sm font-medium text-muted-foreground">Created</dt>
                  <dd className="text-sm font-medium">
                    {new Date(account.createdAt).toLocaleDateString('en-US', {
                      year: 'numeric',
                      month: 'long',
                      day: 'numeric',
                    })}
                  </dd>
                </div>
                {account.description && (
                  <div>
                    <dt className="text-sm font-medium text-muted-foreground">Description</dt>
                    <dd className="text-sm font-medium">{account.description}</dd>
                  </div>
                )}
              </dl>
            </CardContent>
          </Card>
        </div>

        {/* Transaction History */}
        <Card>
          <CardHeader>
            <div className="flex items-center justify-between">
              <div>
                <CardTitle>Transaction History</CardTitle>
                <CardDescription>
                  Recent transactions for this account
                </CardDescription>
              </div>
              <Link href={`/dashboard/transactions?account=${account.id}`}>
                <Button variant="outline" size="sm">
                  View All
                </Button>
              </Link>
            </div>
          </CardHeader>
          <CardContent>
            {account.transactions.length === 0 ? (
              <div className="text-center py-12">
                <ArrowRightLeft className="mx-auto h-12 w-12 text-muted-foreground mb-4" />
                <h3 className="text-lg font-semibold mb-2">No transactions yet</h3>
                <p className="text-muted-foreground mb-4">
                  This account doesn't have any transactions
                </p>
                <Link href="/dashboard/transactions">
                  <Button variant="outline">
                    Add Transaction
                  </Button>
                </Link>
              </div>
            ) : (
              <div className="space-y-4">
                {runningBalance.slice(0, 10).map((transaction) => (
                  <div key={transaction.id} className="flex items-center justify-between p-4 border rounded-lg">
                    <div className="flex items-center space-x-3">
                      <div className="flex items-center space-x-2">
                        {getTransactionIcon(transaction.type)}
                        <div
                          className="w-3 h-3 rounded-full"
                          style={{ backgroundColor: transaction.category.color }}
                        />
                      </div>
                      <div>
                        <p className="font-medium">{transaction.category.name}</p>
                        <p className="text-sm text-muted-foreground">
                          {transaction.description || 'No description'}
                        </p>
                      </div>
                    </div>
                    <div className="text-right space-y-1">
                      <div className="flex items-center gap-3">
                        <p className={`font-semibold ${
                          transaction.type === 'INCOME' ? 'text-green-600' : 
                          transaction.type === 'EXPENSE' ? 'text-red-600' : 
                          'text-blue-600'
                        }`}>
                          {transaction.type === 'INCOME' ? '+' : transaction.type === 'EXPENSE' ? '-' : ''}
                          {formatCurrency(transaction.amount, account.currency)}
                        </p>
                        <p className="text-sm text-muted-foreground font-medium">
                          {formatCurrency(transaction.runningBalance, account.currency)}
                        </p>
                      </div>
                      <p className="text-xs text-muted-foreground flex items-center">
                        <Calendar className="mr-1 h-3 w-3" />
                        {new Date(transaction.date).toLocaleDateString()}
                      </p>
                    </div>
                  </div>
                ))}
                
                {account.transactions.length > 10 && (
                  <div className="text-center pt-4">
                    <Link href={`/dashboard/transactions?account=${account.id}`}>
                      <Button variant="outline">
                        View All {account.transactions.length} Transactions
                      </Button>
                    </Link>
                  </div>
                )}
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
