'use client';

import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Checkbox } from '@/components/ui/checkbox';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { format } from 'date-fns';

type User = {
  id: string;
  email: string;
  full_name: string | null;
  role: string;
  status: string;
  created_at: string;
  last_sign_in: string | null;
  is_verified: boolean;
  is_active: boolean;
};

export function UserTable({ users }: { users: User[] }) {
  const [selectedUsers, setSelectedUsers] = useState<Set<string>>(new Set());
  const [isSending, setIsSending] = useState(false);
  const [message, setMessage] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  const toggleUser = (userId: string) => {
    const newSelection = new Set(selectedUsers);
    if (newSelection.has(userId)) {
      newSelection.delete(userId);
    } else {
      newSelection.add(userId);
    }
    setSelectedUsers(newSelection);
  };

  const handleSendInvites = async () => {
    if (selectedUsers.size === 0) return;
    
    setIsSending(true);
    setMessage(null);
    
    try {
      const response = await fetch('/api/admin/invite', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ userIds: Array.from(selectedUsers) }),
      });
      
      const result = await response.json();
      
      if (response.ok) {
        setMessage({
          type: 'success',
          text: `Successfully sent ${result.sent} invitation(s). ${result.failed > 0 ? `${result.failed} failed.` : ''}`
        });
        // Clear selection
        setSelectedUsers(new Set());
        // Refresh the page after a short delay
        setTimeout(() => window.location.reload(), 2000);
      } else {
        throw new Error(result.error || 'Failed to send invitations');
      }
    } catch (error) {
      console.error('Error sending invites:', error);
      setMessage({
        type: 'error',
        text: error instanceof Error ? error.message : 'Failed to send invitations'
      });
    } finally {
      setIsSending(false);
    }
  };

  return (
    <div className="mt-8">
      <div className="flex items-center justify-between mb-4">
        <h2 className="text-xl font-semibold">Pending Invitations</h2>
        <Button 
          onClick={handleSendInvites} 
          disabled={selectedUsers.size === 0 || isSending}
          className="bg-blue-600 hover:bg-blue-700"
        >
          {isSending ? 'Sending...' : `Send Invites (${selectedUsers.size})`}
        </Button>
      </div>
      
      {message && (
        <div className={`p-3 mb-4 rounded-md ${
          message.type === 'success' ? 'bg-green-100 text-green-800' : 'bg-red-100 text-red-800'
        }`}>
          {message.text}
        </div>
      )}
      
      <div className="rounded-md border">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead className="w-12">
                <Checkbox 
                  checked={selectedUsers.size > 0 && selectedUsers.size === users.length}
                  onCheckedChange={() => {
                    if (selectedUsers.size === users.length) {
                      setSelectedUsers(new Set());
                    } else {
                      setSelectedUsers(new Set(users.map(u => u.id)));
                    }
                  }}
                />
              </TableHead>
              <TableHead>Name</TableHead>
              <TableHead>Email</TableHead>
              <TableHead>Status</TableHead>
              <TableHead>Created</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {users.length > 0 ? (
              users.map((user) => (
                <TableRow key={user.id}>
                  <TableCell>
                    <Checkbox
                      checked={selectedUsers.has(user.id)}
                      onCheckedChange={() => toggleUser(user.id)}
                    />
                  </TableCell>
                  <TableCell>{user.full_name || 'No name'}</TableCell>
                  <TableCell>{user.email}</TableCell>
                  <TableCell>
                    <span className={`px-2 py-1 text-xs font-medium rounded-full ${
                      user.status === 'invited' 
                        ? 'bg-blue-100 text-blue-800' 
                        : user.status === 'active'
                        ? 'bg-green-100 text-green-800'
                        : 'bg-yellow-100 text-yellow-800'
                    }`}>
                      {user.status.charAt(0).toUpperCase() + user.status.slice(1)}
                    </span>
                  </TableCell>
                  <TableCell>{new Date(user.created_at).toLocaleDateString()}</TableCell>
                </TableRow>
              ))
            ) : (
              <TableRow>
                <TableCell colSpan={5} className="text-center py-4 text-gray-500">
                  No pending users found.
                </TableCell>
              </TableRow>
            )}
          </TableBody>
        </Table>
      </div>
    </div>
  );
}
