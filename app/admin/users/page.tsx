import { createServerClient } from '@supabase/ssr';
import { cookies } from 'next/headers';
import { redirect } from 'next/navigation';
import { Database } from '@/types/supabase';
import { UserTable } from '@/components/admin/UserTable';
import { BulkInvite } from '@/components/admin/BulkInvite';
import { CreateSingleUser } from '@/components/admin/CreateSingleUser';

type AuthUser = {
  id: string;
  email: string;
  last_sign_in_at: string | null;
  email_confirmed_at: string | null;
  phone_confirmed_at: string | null;
  created_at: string;
};

type Profile = Database['public']['Tables']['profiles']['Row'];

type FormattedUser = {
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

export const dynamic = 'force-dynamic';

export default async function UsersAdminPage() {
  const cookieStore = cookies();
  
  const supabase = createServerClient<Database>(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    {
      cookies: {
        get(name: string) {
          return cookieStore.get(name)?.value;
        },
      },
    }
  );
  
  const { data: { session } } = await supabase.auth.getSession();
  
  // Redirect to login if not authenticated
  if (!session) {
    redirect('/auth/login?redirectTo=/admin/users');
  }

  // Verify admin access
  const { data: profile, error: profileError } = await supabase
    .from('profiles')
    .select('*')
    .eq('id', session.user.id)
    .single<Profile>();

  console.log('[ADMIN/USERS] User ID:', session.user.id);
  console.log('[ADMIN/USERS] User Email:', session.user.email);
  console.log('[ADMIN/USERS] Profile:', profile);
  console.log('[ADMIN/USERS] Profile Error:', profileError);

  if (!profile) {
    return (
      <div className="container mx-auto p-6">
        <h1 className="text-2xl font-bold">Profile Not Found</h1>
        <p>Your profile could not be found in the database.</p>
        <p className="text-sm text-gray-600 mt-2">User ID: {session.user.id}</p>
        <p className="text-sm text-gray-600">Email: {session.user.email}</p>
      </div>
    );
  }

  if (profile?.role !== 'admin' && profile?.role !== 'super_admin') {
    return (
      <div className="container mx-auto p-6">
        <h1 className="text-2xl font-bold">Access Denied</h1>
        <p>You don't have permission to access this page.</p>
        <p className="text-sm text-gray-600 mt-2">Your current role: {profile?.role || 'none'}</p>
        <p className="text-sm text-gray-600">Required role: admin or super_admin</p>
      </div>
    );
  }

  // First, get all profiles
  const { data: profiles, error: profilesError } = await supabase
    .from('profiles')
    .select('*')
    .order('created_at', { ascending: false });

  if (profilesError) {
    console.error('Error fetching profiles:', profilesError);
    throw new Error('Failed to fetch user profiles');
  }

  // Create admin client to fetch auth users
  const supabaseAdmin = createServerClient<Database>(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.SUPABASE_SERVICE_ROLE_KEY!,
    {
      cookies: {
        get() { return undefined; },
        set() {},
        remove() {},
      },
      auth: {
        persistSession: false,
        autoRefreshToken: false,
        detectSessionInUrl: false,
      }
    }
  );

  // Get all auth users using admin client
  const { data: { users: authUsers = [] }, error: authError } = await supabaseAdmin.auth.admin.listUsers();

  if (authError) {
    console.error('Error fetching auth users:', authError);
    throw new Error('Failed to fetch auth users');
  }

  // Combine the data
  const formattedUsers: FormattedUser[] = (profiles || []).map((profile: Profile) => {
    const authUser = authUsers.find(au => au.id === profile.id);
    
    return {
      id: profile.id,
      email: profile.email || '',
      full_name: profile.full_name || null,
      role: profile.role || 'member',
      status: profile.status || 'pending',
      created_at: profile.created_at || new Date().toISOString(),
      last_sign_in: authUser?.last_sign_in_at || null,
      is_verified: !!authUser?.email_confirmed_at,
      is_active: (profile.status === 'active' && !!authUser?.last_sign_in_at) || false
    };
  });

  return (
    <div className="container mx-auto p-6">
      <div className="mb-6">
        <h1 className="text-3xl font-bold mb-2">User Management</h1>
        <p className="text-gray-600">Create and manage fellows on the Community Hub platform</p>
      </div>

      {/* Create Users Section */}
      <div className="grid lg:grid-cols-2 gap-6 mb-8">
        <CreateSingleUser />
        <BulkInvite />
      </div>

      {/* Users Table */}
      <div className="bg-white rounded-lg shadow overflow-hidden">
        <div className="px-6 py-4 border-b">
          <h2 className="text-xl font-semibold">All Users ({formattedUsers.length})</h2>
        </div>
        <UserTable users={formattedUsers} />
      </div>
    </div>
  );
}
