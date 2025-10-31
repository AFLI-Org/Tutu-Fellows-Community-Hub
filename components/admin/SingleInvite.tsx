'use client';

import React, { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { UserPlus, Copy, Mail, Loader2, CheckCircle, XCircle } from 'lucide-react';
import { toast } from 'sonner';

export function SingleInvite() {
  const [email, setEmail] = useState('');
  const [fullName, setFullName] = useState('');
  const [role, setRole] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [createdUser, setCreatedUser] = useState<any>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!email) {
      toast.error('Email is required');
      return;
    }

    setIsSubmitting(true);
    setCreatedUser(null);

    try {
      const response = await fetch('/api/admin/invite', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ 
          email, 
          full_name: fullName,
          role: role || null 
        }),
      });

      const result = await response.json();

      if (response.ok) {
        setCreatedUser(result.user);
        
        if (result.user.isExisting) {
          toast.success('User profile fixed!', {
            description: `Profile created for existing auth user: ${email}`
          });
        } else {
          toast.success('User created successfully!', {
            description: result.emailSent 
              ? `Welcome email sent to ${email}` 
              : `${email} has been invited.`
          });
        }
        
        // Reset form
        setEmail('');
        setFullName('');
        setRole('');
      } else {
        toast.error('Failed to create user', {
          description: result.error || 'An error occurred'
        });
      }
    } catch (error) {
      console.error('Error creating user:', error);
      toast.error('Error', {
        description: error instanceof Error ? error.message : 'An unexpected error occurred'
      });
    } finally {
      setIsSubmitting(false);
    }
  };

  const copyToClipboard = (text: string, label: string) => {
    navigator.clipboard.writeText(text);
    toast.info(`${label} copied to clipboard`);
  };

  const copyCredentials = () => {
    if (!createdUser) return;
    const credentials = createdUser.isExisting
      ? `Email: ${createdUser.email}\nNote: ${createdUser.password}\nRole: ${createdUser.role || 'Member'}`
      : `Email: ${createdUser.email}\nPassword: ${createdUser.password}\nRole: ${createdUser.role || 'Member'}`;
    navigator.clipboard.writeText(credentials);
    toast.info('Credentials copied to clipboard');
  };

  return (
    <div className="w-full max-w-2xl mx-auto bg-white rounded-lg shadow-md overflow-hidden">
      <div className="p-6 border-b bg-gradient-to-r from-blue-50 to-indigo-50">
        <div className="flex items-center gap-3">
          <div className="p-2 bg-blue-600 rounded-lg">
            <UserPlus className="h-6 w-6 text-white" />
          </div>
          <div>
            <h2 className="text-2xl font-semibold text-gray-900">Invite New User</h2>
            <p className="text-gray-600">
              Create a new user account and generate credentials
            </p>
          </div>
        </div>
      </div>

      <div className="p-6">
        <form onSubmit={handleSubmit} className="space-y-6">
          {/* Email Field */}
          <div className="space-y-2">
            <Label htmlFor="email" className="text-sm font-medium text-gray-700">
              Email Address <span className="text-red-500">*</span>
            </Label>
            <div className="relative">
              <Mail className="absolute left-3 top-1/2 transform -translate-y-1/2 h-5 w-5 text-gray-400" />
              <Input
                id="email"
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="user@example.com"
                required
                disabled={isSubmitting}
                className="pl-10"
              />
            </div>
          </div>

          {/* Full Name Field */}
          <div className="space-y-2">
            <Label htmlFor="fullName" className="text-sm font-medium text-gray-700">
              Full Name
            </Label>
            <Input
              id="fullName"
              type="text"
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
              placeholder="John Doe"
              disabled={isSubmitting}
            />
            <p className="text-xs text-gray-500">
              Optional - defaults to email username if not provided
            </p>
          </div>

          {/* Role Field */}
          <div className="space-y-2">
            <Label htmlFor="role" className="text-sm font-medium text-gray-700">
              Role
            </Label>
            <select
              id="role"
              value={role}
              onChange={(e) => setRole(e.target.value)}
              disabled={isSubmitting}
              className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
            >
              <option value="">Member (No special role)</option>
              <option value="admin">Admin</option>
              <option value="moderator">Moderator</option>
              <option value="super_admin">Super Admin</option>
            </select>
            <p className="text-xs text-gray-500">
              Optional - assign administrative privileges
            </p>
          </div>

          {/* Submit Button */}
          <Button
            type="submit"
            disabled={isSubmitting}
            className="w-full bg-blue-600 hover:bg-blue-700 text-white font-medium py-2.5"
          >
            {isSubmitting ? (
              <>
                <Loader2 className="mr-2 h-5 w-5 animate-spin" />
                Creating User...
              </>
            ) : (
              <>
                <UserPlus className="mr-2 h-5 w-5" />
                Create User & Generate Password
              </>
            )}
          </Button>
        </form>

        {/* Success Result */}
        {createdUser && (
          <div className="mt-6 p-6 bg-green-50 border border-green-200 rounded-lg">
            <div className="flex items-start gap-3 mb-4">
              <CheckCircle className="h-6 w-6 text-green-600 flex-shrink-0 mt-0.5" />
              <div>
                <h3 className="font-semibold text-green-900">
                  {createdUser.isExisting ? 'User Profile Fixed!' : 'User Created Successfully!'}
                </h3>
                <p className="text-sm text-green-700">
                  {createdUser.isExisting 
                    ? 'Profile was created for an existing auth user'
                    : 'Share these credentials with the new user'
                  }
                </p>
              </div>
            </div>

            <div className="space-y-3 bg-white p-4 rounded-md border border-green-100">
              {/* Email */}
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-xs text-gray-500 uppercase tracking-wide">Email</p>
                  <p className="text-sm font-medium text-gray-900">{createdUser.email}</p>
                </div>
                <button
                  onClick={() => copyToClipboard(createdUser.email, 'Email')}
                  className="p-2 hover:bg-gray-100 rounded-md transition-colors"
                  title="Copy email"
                >
                  <Copy className="h-4 w-4 text-gray-600" />
                </button>
              </div>

              {/* Password */}
              <div className="flex items-center justify-between pt-3 border-t">
                <div className="flex-1">
                  <p className="text-xs text-gray-500 uppercase tracking-wide">
                    {createdUser.isExisting ? 'Password' : 'Temporary Password'}
                  </p>
                  {createdUser.isExisting ? (
                    <p className="text-sm font-medium text-amber-700 bg-amber-50 px-2 py-1 rounded">
                      {createdUser.password}
                    </p>
                  ) : (
                    <p className="text-sm font-mono font-medium text-gray-900 bg-gray-50 px-2 py-1 rounded">
                      {createdUser.password}
                    </p>
                  )}
                </div>
                {!createdUser.isExisting && (
                  <button
                    onClick={() => copyToClipboard(createdUser.password, 'Password')}
                    className="p-2 hover:bg-gray-100 rounded-md transition-colors"
                    title="Copy password"
                  >
                    <Copy className="h-4 w-4 text-gray-600" />
                  </button>
                )}
              </div>

              {/* Role */}
              <div className="flex items-center justify-between pt-3 border-t">
                <div>
                  <p className="text-xs text-gray-500 uppercase tracking-wide">Role</p>
                  <p className="text-sm font-medium text-gray-900">
                    {createdUser.role || 'Member'}
                  </p>
                </div>
              </div>
            </div>

            {/* Copy All Button */}
            <Button
              onClick={copyCredentials}
              variant="outline"
              className="w-full mt-4 border-green-300 hover:bg-green-50"
            >
              <Copy className="mr-2 h-4 w-4" />
              Copy All Credentials
            </Button>

            <p className="text-xs text-gray-600 mt-3 text-center">
              ⚠️ Make sure to save these credentials - the password won't be shown again
            </p>
            
            {!createdUser.isExisting && (
              <div className="mt-3 p-3 bg-blue-50 border border-blue-200 rounded-md">
                <p className="text-xs text-blue-800 text-center">
                  📧 A welcome email with login credentials has been sent to <strong>{createdUser.email}</strong>
                </p>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
