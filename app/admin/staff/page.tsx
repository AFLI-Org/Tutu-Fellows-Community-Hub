'use client';

import { useEffect, useState } from 'react';
import { getSupabaseBrowserClient } from '@/lib/supabase-browser';
import { useRouter } from 'next/navigation';
import { UserForm } from '@/components/admin/UserForm';
import { UserTable } from '@/components/admin/UserTable';
import { Button } from '@/components/ui/button';
import { Plus, Loader2 } from 'lucide-react';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { UserPlus } from 'lucide-react';

type StaffUser = {
  id: string;
  email: string;
  full_name: string | null;
  role: 'admin' | 'moderator' | 'super_admin';
  status: 'pending' | 'invited' | 'active';
  created_at: string;
};

export default function StaffManagementPage() {
  const [loading, setLoading] = useState(true);
  const [staffUsers, setStaffUsers] = useState<StaffUser[]>([]);
  const [hasAccess, setHasAccess] = useState(false);
  const [dialogOpen, setDialogOpen] = useState(false);
  const router = useRouter();
  const supabase = getSupabaseBrowserClient();

  useEffect(() => {
    const checkAccessAndFetchData = async () => {
      console.log('[STAFF PAGE] Checking access...');
      
      const { data: { session } } = await supabase.auth.getSession();
      
      if (!session) {
        console.log('[STAFF PAGE] No session, redirecting to login');
        router.push('/auth/login?redirectTo=/admin/staff');
        return;
      }

      // Verify admin access
      const { data: profile, error: profileError } = await supabase
        .from('profiles')
        .select('role')
        .eq('id', session.user.id)
        .single();

      console.log('[STAFF PAGE] Profile:', profile);
      console.log('[STAFF PAGE] Profile Error:', profileError);

      if (!profile || (profile.role !== 'admin' && profile.role !== 'super_admin')) {
        console.log('[STAFF PAGE] Access denied');
        setHasAccess(false);
        setLoading(false);
        return;
      }

      setHasAccess(true);

      // Fetch staff users
      const { data: users } = await supabase
        .from('profiles')
        .select('id, email, full_name, role, status, created_at')
        .or('role.eq.admin,role.eq.moderator,role.eq.super_admin')
        .order('created_at', { ascending: false });

      console.log('[STAFF PAGE] Fetched users:', users);
      setStaffUsers(users as StaffUser[] || []);
      setLoading(false);
    };

    checkAccessAndFetchData();
  }, [router, supabase]);

  const handleSuccess = () => {
    setDialogOpen(false);
    // Refresh the page to get updated data
    window.location.reload();
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <Loader2 className="w-8 h-8 animate-spin" />
      </div>
    );
  }

  if (!hasAccess) {
    return (
      <div className="container mx-auto p-6">
        <h1 className="text-2xl font-bold">Access Denied</h1>
        <p>You don't have permission to access this page.</p>
      </div>
    );
  }

  return (
    <div className="container mx-auto p-6">
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-2xl font-bold">Staff Management</h1>
          <p className="text-muted-foreground">
            Manage administrators and moderators
          </p>
        </div>
        
        <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
          <DialogTrigger asChild>
            <Button>
              <Plus className="mr-2 h-4 w-4" />
              Add Staff Member
            </Button>
          </DialogTrigger>
          <DialogContent>
            <DialogHeader>
              <DialogTitle className="flex items-center gap-2">
                <UserPlus className="h-5 w-5" />
                Add New Staff Member
              </DialogTitle>
            </DialogHeader>
            <div className="py-4">
              <UserForm onSuccess={handleSuccess} />
            </div>
          </DialogContent>
        </Dialog>
      </div>

      <div className="rounded-md border bg-card">
        <UserTable users={staffUsers} />
      </div>
    </div>
  );
}
