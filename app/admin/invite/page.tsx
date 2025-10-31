import { redirect } from 'next/navigation';
import { SingleInvite } from '@/components/admin/SingleInvite';
import { getSupabaseServerClient } from '@/lib/supabase-server';
import Link from 'next/link';
import { Users } from 'lucide-react';

export default async function InvitePage() {
  const supabase = await getSupabaseServerClient();
  const { data: { user } } = await supabase.auth.getUser();

  // Redirect to login if not authenticated
  if (!user) {
    redirect('/login?message=You must be logged in to access this page');
  }

  // Check if user is admin
  const { data: profile } = await supabase
    .from('profiles')
    .select('role')
    .eq('id', user.id)
    .single() as { data: { role: string } | null };

  if (!profile || (profile.role !== 'admin' && profile.role !== 'super_admin')) {
    redirect('/dashboard?error=unauthorized');
  }

  return (
    <div className="container mx-auto px-4 py-8">
      <div className="max-w-2xl mx-auto">
        {/* Header with navigation */}
        <div className="mb-6 flex items-center justify-between">
          <div>
            <h1 className="text-3xl font-bold text-gray-900">User Management</h1>
            <p className="text-gray-600 mt-1">Invite individual users or bulk create accounts</p>
          </div>
          <Link 
            href="/admin/bulk-invite"
            className="flex items-center gap-2 px-4 py-2 bg-gray-100 hover:bg-gray-200 rounded-lg transition-colors"
          >
            <Users className="h-5 w-5" />
            <span className="font-medium">Bulk Invite</span>
          </Link>
        </div>

        {/* Single Invite Component */}
        <SingleInvite />

        {/* Help Section */}
        <div className="mt-8 p-6 bg-blue-50 border border-blue-200 rounded-lg">
          <h3 className="font-semibold text-blue-900 mb-2">How it works</h3>
          <ul className="text-sm text-blue-800 space-y-2">
            <li>• Enter the user's email address (required)</li>
            <li>• Optionally add their full name and assign a role</li>
            <li>• A secure password will be automatically generated</li>
            <li>• Share the credentials with the new user</li>
            <li>• User can log in immediately and change their password</li>
          </ul>
        </div>
      </div>
    </div>
  );
}
