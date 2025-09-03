'use client';

import { useAuth } from '@/lib/hooks/use-auth';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Textarea } from '@/components/ui/textarea';
import { Loader2, ArrowLeft } from 'lucide-react';
import { useRouter } from 'next/navigation';
import { useEffect, useState } from 'react';
import Link from 'next/link';
import { CategoryType } from '@/lib/generated/prisma';
import { toast } from 'sonner';

const COMMON_COLORS = [
  '#ef4444', // red
  '#f59e0b', // amber
  '#eab308', // yellow
  '#84cc16', // lime
  '#22c55e', // green
  '#10b981', // emerald
  '#06b6d4', // cyan
  '#3b82f6', // blue
  '#6366f1', // indigo
  '#8b5cf6', // violet
  '#a855f7', // purple
  '#d946ef', // fuchsia
  '#ec4899', // pink
  '#f43f5e', // rose
  '#6b7280', // gray
  '#374151', // gray-700
];

const EMOJI_SUGGESTIONS = {
  INCOME: ['💰', '💵', '💸', '📈', '💻', '🏢', '🎯', '💡', '🎁', '📊'],
  EXPENSE: ['🍽️', '🚗', '🏠', '🛍️', '🎬', '💡', '🏥', '📱', '✈️', '🎓'],
  TRANSFER: ['🔄', '↔️', '🏦', '💳', '🔃', '📤', '📥', '🔀', '⚡', '🎯']
};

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

export default function EditCategoryPage({ params }: { params: { id: string } }) {
  const { user, loading } = useAuth();
  const router = useRouter();
  const [category, setCategory] = useState<Category | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [categoryLoading, setCategoryLoading] = useState(true);
  const [formData, setFormData] = useState({
    name: '',
    type: '' as CategoryType | '',
    color: '#6366f1',
    icon: '',
    description: ''
  });

  useEffect(() => {
    if (!loading && !user) {
      router.push('/login');
    }
  }, [user, loading, router]);

  useEffect(() => {
    const fetchCategory = async () => {
      if (!user) return;
      
      try {
        setCategoryLoading(true);
        const response = await fetch(`/api/categories/${params.id}`);
        if (response.ok) {
          const data = await response.json();
          setCategory(data);
          setFormData({
            name: data.name,
            type: data.type,
            color: data.color,
            icon: data.icon || '',
            description: data.description || ''
          });
        } else if (response.status === 404) {
          toast.error('Category not found');
          router.push('/dashboard/categories');
        }
      } catch (error) {
        console.error('Failed to fetch category:', error);
        toast.error('Failed to load category');
      } finally {
        setCategoryLoading(false);
      }
    };

    if (user) {
      fetchCategory();
    }
  }, [user, params.id, router]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!formData.name || !formData.type) {
      toast.error('Please fill in required fields');
      return;
    }

    setIsSubmitting(true);

    try {
      const response = await fetch(`/api/categories/${params.id}`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          name: formData.name,
          type: formData.type,
          color: formData.color,
          icon: formData.icon || undefined,
          description: formData.description || undefined,
        }),
      });

      if (response.ok) {
        toast.success('Category updated successfully');
        router.push('/dashboard/categories');
      } else {
        const error = await response.text();
        toast.error(error || 'Failed to update category');
      }
    } catch (error) {
      console.error('Update category error:', error);
      toast.error('Failed to update category');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleInputChange = (field: keyof typeof formData, value: string) => {
    setFormData(prev => ({ ...prev, [field]: value }));
  };

  const categoryTypes = [
    { value: 'INCOME', label: 'Income' },
    { value: 'EXPENSE', label: 'Expense' },
    { value: 'TRANSFER', label: 'Transfer' },
  ];

  if (loading || categoryLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <Loader2 className="h-8 w-8 animate-spin" />
      </div>
    );
  }

  if (!user || !category) {
    return null;
  }

  return (
    <div className="min-h-screen bg-background p-4">
      <div className="max-w-2xl mx-auto space-y-8">
        {/* Header */}
        <div className="flex items-center gap-4">
          <Link href="/dashboard/categories">
            <Button variant="outline" size="sm">
              <ArrowLeft className="mr-2 h-4 w-4" />
              Back
            </Button>
          </Link>
          <div>
            <h1 className="text-3xl font-bold">Edit Category</h1>
            <p className="text-muted-foreground">Update your category details</p>
          </div>
        </div>

        {/* Form */}
        <Card>
          <CardHeader>
            <CardTitle>Category Details</CardTitle>
            <CardDescription>
              Update the details for "{category.name}". 
              {(category._count.transactions > 0 || category._count.budgets > 0) && (
                <span className="block mt-1 text-amber-600 dark:text-amber-400">
                  This category has {category._count.transactions} transactions and {category._count.budgets} budgets.
                </span>
              )}
            </CardDescription>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleSubmit} className="space-y-6">
              {/* Category Name */}
              <div className="space-y-2">
                <Label htmlFor="name">Category Name *</Label>
                <Input
                  id="name"
                  placeholder="e.g., Food & Dining, Salary, Rent"
                  value={formData.name}
                  onChange={(e) => handleInputChange('name', e.target.value)}
                  required
                />
              </div>

              {/* Category Type */}
              <div className="space-y-2">
                <Label htmlFor="type">Category Type *</Label>
                <Select value={formData.type} onValueChange={(value) => handleInputChange('type', value)}>
                  <SelectTrigger>
                    <SelectValue placeholder="Select category type" />
                  </SelectTrigger>
                  <SelectContent>
                    {categoryTypes.map((type) => (
                      <SelectItem key={type.value} value={type.value}>
                        {type.label}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                <p className="text-xs text-muted-foreground">
                  {category._count.transactions > 0 && (
                    <span className="text-amber-600 dark:text-amber-400">
                      Warning: Changing the type may affect existing transactions.
                    </span>
                  )}
                </p>
              </div>

              {/* Color Selection */}
              <div className="space-y-3">
                <Label>Color</Label>
                <div className="space-y-3">
                  <div className="flex items-center gap-3">
                    <div
                      className="w-12 h-12 rounded-lg border-2 border-border flex items-center justify-center text-white font-semibold"
                      style={{ backgroundColor: formData.color }}
                    >
                      {formData.icon || formData.name.charAt(0).toUpperCase()}
                    </div>
                    <div className="flex-1">
                      <Input
                        type="color"
                        value={formData.color}
                        onChange={(e) => handleInputChange('color', e.target.value)}
                        className="w-16 h-10 p-1 border rounded"
                      />
                    </div>
                  </div>
                  
                  <div>
                    <p className="text-sm font-medium mb-2">Quick colors:</p>
                    <div className="grid grid-cols-8 gap-2">
                      {COMMON_COLORS.map((color) => (
                        <button
                          key={color}
                          type="button"
                          className={`w-8 h-8 rounded border-2 ${
                            formData.color === color ? 'border-foreground' : 'border-border'
                          }`}
                          style={{ backgroundColor: color }}
                          onClick={() => handleInputChange('color', color)}
                        />
                      ))}
                    </div>
                  </div>
                </div>
              </div>

              {/* Icon Selection */}
              <div className="space-y-3">
                <Label htmlFor="icon">Icon (Optional)</Label>
                <Input
                  id="icon"
                  placeholder="e.g., 🍽️, 💰, 🏠"
                  value={formData.icon}
                  onChange={(e) => handleInputChange('icon', e.target.value)}
                  maxLength={2}
                />
                
                {formData.type && (
                  <div>
                    <p className="text-sm font-medium mb-2">Suggested icons:</p>
                    <div className="grid grid-cols-10 gap-2">
                      {EMOJI_SUGGESTIONS[formData.type].map((emoji) => (
                        <button
                          key={emoji}
                          type="button"
                          className={`w-8 h-8 text-lg rounded border ${
                            formData.icon === emoji 
                              ? 'border-foreground bg-muted' 
                              : 'border-border hover:border-muted-foreground'
                          }`}
                          onClick={() => handleInputChange('icon', emoji)}
                        >
                          {emoji}
                        </button>
                      ))}
                    </div>
                  </div>
                )}
              </div>

              {/* Description */}
              <div className="space-y-2">
                <Label htmlFor="description">Description (Optional)</Label>
                <Textarea
                  id="description"
                  placeholder="Add notes about this category..."
                  rows={3}
                  value={formData.description}
                  onChange={(e) => handleInputChange('description', e.target.value)}
                />
              </div>

              {/* Preview */}
              <div className="p-4 border rounded-lg bg-muted/50">
                <p className="text-sm font-medium mb-2">Preview:</p>
                <div className="flex items-center gap-3">
                  <div
                    className="w-10 h-10 rounded-full flex items-center justify-center text-white font-semibold"
                    style={{ backgroundColor: formData.color }}
                  >
                    {formData.icon || formData.name.charAt(0).toUpperCase()}
                  </div>
                  <div>
                    <p className="font-medium">{formData.name || 'Category Name'}</p>
                    <p className="text-sm text-muted-foreground">
                      {formData.type ? categoryTypes.find(t => t.value === formData.type)?.label : 'Category Type'}
                    </p>
                  </div>
                </div>
              </div>

              {/* Submit Buttons */}
              <div className="flex gap-4 pt-6">
                <Link href="/dashboard/categories" className="flex-1">
                  <Button type="button" variant="outline" className="w-full">
                    Cancel
                  </Button>
                </Link>
                <Button 
                  type="submit" 
                  className="flex-1"
                  disabled={isSubmitting || !formData.name || !formData.type}
                >
                  {isSubmitting ? (
                    <>
                      <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                      Updating...
                    </>
                  ) : (
                    'Update Category'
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