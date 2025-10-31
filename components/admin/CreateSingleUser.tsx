'use client';

import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import * as z from 'zod';
import { Button } from '@/components/ui/button';
import {
  Form,
  FormControl,
  FormDescription,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from '@/components/ui/form';
import { Input } from '@/components/ui/input';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { UserPlus, Copy, Mail, CheckCircle } from 'lucide-react';

const userFormSchema = z.object({
  email: z.string().email('Please enter a valid email address'),
  full_name: z.string().min(2, 'Name must be at least 2 characters'),
  user_type: z.enum(['fellow', 'staff', 'guest'], {
    required_error: 'Please select a user type',
  }),
  role: z.enum(['admin', 'moderator', 'super_admin', 'none']).optional(),
});

type UserFormValues = z.infer<typeof userFormSchema>;

interface CreatedUserResult {
  email: string;
  full_name: string;
  user_type: string;
  role: string | null;
  password: string;
  email_sent: boolean;
}

export function CreateSingleUser() {
  const [isLoading, setIsLoading] = useState(false);
  const [createdUser, setCreatedUser] = useState<CreatedUserResult | null>(null);
  const [message, setMessage] = useState<{type: 'success' | 'error', text: string} | null>(null);

  const form = useForm<UserFormValues>({
    resolver: zodResolver(userFormSchema),
    defaultValues: {
      email: '',
      full_name: '',
      user_type: 'fellow',
      role: 'none',
    },
  });

  const copyToClipboard = (text: string) => {
    navigator.clipboard.writeText(text);
    setMessage({ type: 'success', text: 'Copied to clipboard!' });
    setTimeout(() => setMessage(null), 2000);
  };

  const onSubmit = async (data: UserFormValues) => {
    try {
      setIsLoading(true);
      setMessage(null);
      setCreatedUser(null);

      // Prepare data - convert 'none' role to null
      const submitData = {
        ...data,
        role: data.role === 'none' ? null : data.role,
      };

      const response = await fetch('/api/admin/users/create', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(submitData),
      });

      const result = await response.json();

      if (!response.ok) {
        throw new Error(result.error || 'Failed to create user');
      }

      setCreatedUser(result.user);
      setMessage({
        type: 'success',
        text: result.message || 'User created successfully!',
      });

      // Reset form for next user
      form.reset();
      
    } catch (error) {
      console.error('Error creating user:', error);
      setMessage({
        type: 'error',
        text: error instanceof Error ? error.message : 'An error occurred while creating the user',
      });
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="mb-8 p-6 border rounded-lg bg-white shadow-sm">
      <div className="flex items-center gap-2 mb-4">
        <UserPlus className="h-5 w-5 text-green-600" />
        <h2 className="text-xl font-semibold">Create Single Fellow</h2>
      </div>
      
      <div className="mb-4 p-3 bg-green-50 border border-green-200 rounded-md">
        <p className="text-sm text-green-800">
          Quickly add a user to the platform. Choose their base user type (fellow, staff, guest) and optionally assign an additional role (admin, moderator, super_admin).
        </p>
      </div>

      <Form {...form}>
        <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
          <div className="grid md:grid-cols-2 gap-4">
            <FormField
              control={form.control}
              name="full_name"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Full Name *</FormLabel>
                  <FormControl>
                    <Input placeholder="John Doe" {...field} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

            <FormField
              control={form.control}
              name="email"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Email Address *</FormLabel>
                  <FormControl>
                    <Input placeholder="john@example.com" type="email" {...field} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
          </div>

          <FormField
            control={form.control}
            name="user_type"
            render={({ field }) => (
              <FormItem>
                <FormLabel>User Type *</FormLabel>
                <Select onValueChange={field.onChange} defaultValue={field.value}>
                  <FormControl>
                    <SelectTrigger>
                      <SelectValue placeholder="Select user type" />
                    </SelectTrigger>
                  </FormControl>
                  <SelectContent>
                    <SelectItem value="fellow">Fellow</SelectItem>
                    <SelectItem value="staff">Staff</SelectItem>
                    <SelectItem value="guest">Guest</SelectItem>
                  </SelectContent>
                </Select>
                <FormDescription className="text-xs">
                  Base user type determines platform access level.
                </FormDescription>
                <FormMessage />
              </FormItem>
            )}
          />

          <FormField
            control={form.control}
            name="role"
            render={({ field }) => (
              <FormItem>
                <FormLabel>Additional Role (Optional)</FormLabel>
                <Select onValueChange={field.onChange} defaultValue={field.value}>
                  <FormControl>
                    <SelectTrigger>
                      <SelectValue placeholder="No additional role" />
                    </SelectTrigger>
                  </FormControl>
                  <SelectContent>
                    <SelectItem value="none">None (No additional role)</SelectItem>
                    <SelectItem value="admin">Admin</SelectItem>
                    <SelectItem value="moderator">Moderator</SelectItem>
                    <SelectItem value="super_admin">Super Admin</SelectItem>
                  </SelectContent>
                </Select>
                <FormDescription className="text-xs">
                  Optional administrative role in addition to user type.
                </FormDescription>
                <FormMessage />
              </FormItem>
            )}
          />

          <Button 
            type="submit" 
            disabled={isLoading}
            className="w-full bg-green-600 hover:bg-green-700"
          >
            {isLoading ? (
              <>
                <span className="animate-spin mr-2">⏳</span>
                Creating User...
              </>
            ) : (
              <>
                <UserPlus className="h-4 w-4 mr-2" />
                Create User & Send Credentials
              </>
            )}
          </Button>
        </form>
      </Form>

      {message && (
        <div className={`mt-4 p-4 rounded-md flex items-start gap-2 ${
          message.type === 'success' ? 'bg-green-50 border border-green-200' : 'bg-red-50 border border-red-200'
        }`}>
          <span className="text-lg">
            {message.type === 'success' ? '✅' : '❌'}
          </span>
          <p className={`text-sm ${
            message.type === 'success' ? 'text-green-800' : 'text-red-800'
          }`}>
            {message.text}
          </p>
        </div>
      )}

      {createdUser && (
        <div className="mt-6 p-4 border-2 border-green-200 rounded-lg bg-green-50">
          <div className="flex items-center gap-2 mb-3">
            <CheckCircle className="h-5 w-5 text-green-600" />
            <h3 className="font-semibold text-green-900">User Created Successfully!</h3>
          </div>
          
          <div className="space-y-3 bg-white p-4 rounded-md">
            <div>
              <label className="text-xs font-medium text-gray-600">Email</label>
              <div className="flex items-center gap-2 mt-1">
                <code className="flex-1 text-sm bg-gray-100 px-3 py-2 rounded">
                  {createdUser.email}
                </code>
                <button
                  type="button"
                  onClick={() => copyToClipboard(createdUser.email)}
                  className="p-2 text-blue-600 hover:text-blue-800 hover:bg-blue-50 rounded"
                  title="Copy email"
                >
                  <Copy className="h-4 w-4" />
                </button>
              </div>
            </div>

            <div>
              <label className="text-xs font-medium text-gray-600">Password</label>
              <div className="flex items-center gap-2 mt-1">
                <code className="flex-1 text-sm bg-gray-100 px-3 py-2 rounded font-mono">
                  {createdUser.password}
                </code>
                <button
                  type="button"
                  onClick={() => copyToClipboard(createdUser.password)}
                  className="p-2 text-blue-600 hover:text-blue-800 hover:bg-blue-50 rounded"
                  title="Copy password"
                >
                  <Copy className="h-4 w-4" />
                </button>
              </div>
            </div>

            <div>
              <label className="text-xs font-medium text-gray-600">Full Name</label>
              <p className="text-sm mt-1">{createdUser.full_name}</p>
            </div>

            <div>
              <label className="text-xs font-medium text-gray-600">User Type</label>
              <div className="mt-1">
                <span className="inline-block px-3 py-1 bg-blue-100 text-blue-800 rounded text-sm capitalize">
                  {createdUser.user_type}
                </span>
              </div>
            </div>

            {createdUser.role && (
              <div>
                <label className="text-xs font-medium text-gray-600">Additional Role</label>
                <div className="mt-1">
                  <span className="inline-block px-3 py-1 bg-purple-100 text-purple-800 rounded text-sm capitalize">
                    {createdUser.role.replace('_', ' ')}
                  </span>
                </div>
              </div>
            )}

            <div className="flex items-start gap-2 mt-3 p-3 bg-blue-50 border border-blue-200 rounded">
              <Mail className="h-4 w-4 text-blue-600 mt-0.5" />
              <p className="text-xs text-blue-800">
                {createdUser.email_sent ? (
                  <>
                    <strong>Email sent successfully!</strong> The user will receive their credentials at <strong>{createdUser.email}</strong>
                  </>
                ) : (
                  <>
                    <strong>Email failed to send.</strong> Please share these credentials with the user manually.
                  </>
                )}
              </p>
            </div>
          </div>

          <div className="mt-3 p-3 bg-yellow-50 border border-yellow-200 rounded">
            <p className="text-xs text-yellow-800">
              <strong>⚠️ Important:</strong> Save these credentials before creating another user! The password cannot be retrieved later.
            </p>
          </div>
        </div>
      )}
    </div>
  );
}
