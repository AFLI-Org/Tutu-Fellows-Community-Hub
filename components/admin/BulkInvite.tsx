'use client';

import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Upload, Download, CheckCircle, XCircle, Copy } from 'lucide-react';

interface CreatedUser {
  email: string;
  full_name: string;
  user_type: string;
  role: string | null;
  password?: string;
  success: boolean;
  error?: string;
}

export function BulkInvite() {
  const [csvData, setCsvData] = useState('');
  const [isUploading, setIsUploading] = useState(false);
  const [message, setMessage] = useState<{type: 'success' | 'error' | 'info', text: string} | null>(null);
  const [createdUsers, setCreatedUsers] = useState<CreatedUser[]>([]);

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (event) => {
      setCsvData(event.target?.result as string);
      setCreatedUsers([]); // Clear previous results
      setMessage(null);
    };
    reader.readAsText(file);
  };

  const copyToClipboard = (text: string) => {
    navigator.clipboard.writeText(text);
  };

  const copyAllCredentials = () => {
    const credentials = createdUsers
      .filter(u => u.success && u.password)
      .map(u => {
        const roleDisplay = u.role ? `${u.user_type} + ${u.role}` : u.user_type;
        return `${u.email} | ${u.password} | ${roleDisplay}`;
      })
      .join('\n');
    
    navigator.clipboard.writeText(credentials);
    setMessage({ type: 'info', text: 'All credentials copied to clipboard!' });
  };

  const downloadCSV = () => {
    const roleDisplay = (u: CreatedUser) => u.role ? `${u.user_type} + ${u.role}` : u.user_type;
    const csvContent = [
      'Email,Password,Full Name,User Type,Role,Status',
      ...createdUsers.map(u => 
        `${u.email},${u.password || 'N/A'},${u.full_name},${u.user_type},${u.role || 'None'},${u.success ? 'Success' : 'Failed'}`
      )
    ].join('\n');

    const blob = new Blob([csvContent], { type: 'text/csv' });
    const url = window.URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `users-created-${new Date().toISOString().split('T')[0]}.csv`;
    a.click();
    window.URL.revokeObjectURL(url);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!csvData) return;

    setIsUploading(true);
    setMessage(null);
    setCreatedUsers([]);

    try {
      const response = await fetch('/api/admin/users', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ csvData }),
      });

      const result = await response.json();
      
      if (response.ok) {
        setCreatedUsers(result.users || []);
        const successCount = result.created || 0;
        const failedCount = result.failed || 0;
        
        if (failedCount === 0) {
          setMessage({ 
            type: 'success', 
            text: `✅ Successfully created ${successCount} user(s). Credentials have been emailed.` 
          });
        } else {
          setMessage({ 
            type: 'error', 
            text: `⚠️ Created ${successCount} user(s), but ${failedCount} failed. See details below.` 
          });
        }
      } else {
        throw new Error(result.error || 'Failed to create users');
      }
    } catch (error) {
      console.error('Upload error:', error);
      setMessage({ 
        type: 'error', 
        text: error instanceof Error ? error.message : 'An error occurred while creating users' 
      });
    } finally {
      setIsUploading(false);
    }
  };

  return (
    <div className="mb-8 p-6 border rounded-lg bg-white shadow-sm">
      <div className="flex items-center gap-2 mb-4">
        <Upload className="h-5 w-5 text-blue-600" />
        <h2 className="text-xl font-semibold">Bulk Create Fellows</h2>
      </div>
      
      <div className="mb-4 p-3 bg-blue-50 border border-blue-200 rounded-md">
        <p className="text-sm text-blue-800">
          <strong>CSV Format:</strong> email, full_name, user_type, role (optional)
        </p>
        <p className="text-xs text-blue-600 mt-1">
          Example: john@example.com, John Doe, fellow, admin
        </p>
        <p className="text-xs text-blue-600">
          User Types: fellow (default), staff, guest
        </p>
        <p className="text-xs text-blue-600">
          Additional Roles: admin, moderator, super_admin (optional)
        </p>
      </div>

      <form onSubmit={handleSubmit} className="space-y-4">
        <div className="grid w-full items-center gap-2">
          <Label htmlFor="csv-upload" className="text-sm font-medium">Upload CSV File</Label>
          <Input 
            id="csv-upload" 
            type="file" 
            accept=".csv,.txt" 
            onChange={handleFileUpload}
            disabled={isUploading}
            className="cursor-pointer"
          />
        </div>
        
        {csvData && (
          <div className="space-y-2">
            <Label className="text-sm font-medium">Preview (first 6 rows)</Label>
            <Textarea
              value={csvData.split('\n').slice(0, 6).join('\n')}
              readOnly
              rows={6}
              className="font-mono text-xs bg-gray-50"
            />
          </div>
        )}
        
        <Button 
          type="submit" 
          disabled={!csvData || isUploading}
          className="w-full bg-blue-600 hover:bg-blue-700"
        >
          {isUploading ? (
            <>
              <span className="animate-spin mr-2">⏳</span>
              Creating Users & Sending Emails...
            </>
          ) : (
            <>
              <Upload className="h-4 w-4 mr-2" />
              Create Fellows & Send Credentials
            </>
          )}
        </Button>
        
        {message && (
          <div className={`p-4 rounded-md flex items-start gap-2 ${
            message.type === 'success' ? 'bg-green-50 border border-green-200' :
            message.type === 'error' ? 'bg-red-50 border border-red-200' :
            'bg-blue-50 border border-blue-200'
          }`}>
            <span className="text-lg">
              {message.type === 'success' ? '✅' : message.type === 'error' ? '⚠️' : 'ℹ️'}
            </span>
            <p className={`text-sm ${
              message.type === 'success' ? 'text-green-800' :
              message.type === 'error' ? 'text-red-800' :
              'text-blue-800'
            }`}>
              {message.text}
            </p>
          </div>
        )}

        {createdUsers.length > 0 && (
          <div className="mt-6 space-y-3">
            <div className="flex items-center justify-between">
              <h3 className="font-semibold text-lg">Created Users</h3>
              <div className="flex gap-2">
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={copyAllCredentials}
                  className="text-xs"
                >
                  <Copy className="h-3 w-3 mr-1" />
                  Copy All
                </Button>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={downloadCSV}
                  className="text-xs"
                >
                  <Download className="h-3 w-3 mr-1" />
                  Download CSV
                </Button>
              </div>
            </div>

            <div className="border rounded-lg overflow-hidden">
              <div className="max-h-96 overflow-y-auto">
                <table className="w-full text-sm">
                  <thead className="bg-gray-50 sticky top-0">
                    <tr>
                      <th className="px-4 py-2 text-left font-medium text-gray-700">Status</th>
                      <th className="px-4 py-2 text-left font-medium text-gray-700">Email</th>
                      <th className="px-4 py-2 text-left font-medium text-gray-700">Name</th>
                      <th className="px-4 py-2 text-left font-medium text-gray-700">Type</th>
                      <th className="px-4 py-2 text-left font-medium text-gray-700">Role</th>
                      <th className="px-4 py-2 text-left font-medium text-gray-700">Password</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y">
                    {createdUsers.map((user, index) => (
                      <tr key={index} className={user.success ? 'bg-white' : 'bg-red-50'}>
                        <td className="px-4 py-2">
                          {user.success ? (
                            <CheckCircle className="h-4 w-4 text-green-600" />
                          ) : (
                            <XCircle className="h-4 w-4 text-red-600" />
                          )}
                        </td>
                        <td className="px-4 py-2 font-mono text-xs">{user.email}</td>
                        <td className="px-4 py-2">{user.full_name}</td>
                        <td className="px-4 py-2">
                          <span className="px-2 py-1 bg-blue-100 text-blue-800 rounded text-xs capitalize">
                            {user.user_type}
                          </span>
                        </td>
                        <td className="px-4 py-2">
                          {user.role ? (
                            <span className="px-2 py-1 bg-purple-100 text-purple-800 rounded text-xs capitalize">
                              {user.role.replace('_', ' ')}
                            </span>
                          ) : (
                            <span className="text-gray-400 text-xs">None</span>
                          )}
                        </td>
                        <td className="px-4 py-2">
                          {user.success && user.password ? (
                            <div className="flex items-center gap-2">
                              <code className="text-xs bg-gray-100 px-2 py-1 rounded">
                                {user.password}
                              </code>
                              <button
                                type="button"
                                onClick={() => copyToClipboard(user.password!)}
                                className="text-blue-600 hover:text-blue-800"
                              >
                                <Copy className="h-3 w-3" />
                              </button>
                            </div>
                          ) : (
                            <span className="text-red-600 text-xs">{user.error || 'Failed'}</span>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>

            <div className="p-3 bg-yellow-50 border border-yellow-200 rounded-md">
              <p className="text-xs text-yellow-800">
                <strong>⚠️ Important:</strong> Save these credentials! Passwords have been emailed to users, but keep a backup.
              </p>
            </div>
          </div>
        )}
      </form>
    </div>
  );
}
