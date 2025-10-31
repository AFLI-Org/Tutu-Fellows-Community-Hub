import { redirect } from 'next/navigation';
import { BulkInvite } from '@/components/admin/BulkInvite';
import { getSupabaseServerClient } from '@/lib/supabase-server';
import Link from 'next/link';
import { UserPlus } from 'lucide-react';

export default async function BulkInvitePage() {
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
      <div className="max-w-4xl mx-auto">
        {/* Header with navigation */}
        <div className="mb-6 flex items-center justify-between">
          <div>
            <h1 className="text-3xl font-bold text-gray-900">Bulk User Creation</h1>
            <p className="text-gray-600 mt-1">Upload a CSV file to create multiple users at once</p>
          </div>
          <Link 
            href="/admin/invite"
            className="flex items-center gap-2 px-4 py-2 bg-gray-100 hover:bg-gray-200 rounded-lg transition-colors"
          >
            <UserPlus className="h-5 w-5" />
            <span className="font-medium">Single Invite</span>
          </Link>
        </div>

        <div className="bg-white rounded-lg shadow-md p-6">
          <BulkInvite />
        </div>
      </div>
    </div>
  );
}
