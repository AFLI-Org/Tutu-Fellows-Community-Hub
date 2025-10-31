import { NextResponse } from 'next/server';
import { Database } from '@/types/supabase';
import { generateUserFriendlyPassword } from '@/lib/password-generator';
import { sendBulkWelcomeEmails } from '@/lib/email-sender';
import { getSupabaseServerClient } from '@/lib/supabase-server';
import { getSupabaseAdminClient } from '@/lib/supabase-admin';

export const dynamic = 'force-dynamic';

interface BulkUserData {
  email: string;
  full_name: string;
  user_type?: 'fellow' | 'staff' | 'guest';
  role?: 'admin' | 'moderator' | 'super_admin' | null;
}

export async function POST(request: Request) {
  const supabase = await getSupabaseServerClient();
  
  // Verify admin access
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  const { data: profile } = await supabase
    .from('profiles')
    .select('role')
    .eq('id', user.id)
    .single() as { data: { role: string } | null };

  if (!profile || (profile.role !== 'admin' && profile.role !== 'super_admin')) {
    return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
  }

  // Parse request body
  const { csvData } = await request.json();
  if (!csvData) {
    return NextResponse.json({ error: 'CSV data is required' }, { status: 400 });
  }

  // Parse CSV data
  const lines = csvData.split('\n').filter((line: string) => line.trim() !== '');
  const usersToCreate: Array<BulkUserData> = [];
  
  // Skip header row if it exists
  const dataRows = lines[0].toLowerCase().includes('email') || lines[0].toLowerCase().includes('name') 
    ? lines.slice(1) 
    : lines;
  
  for (const line of dataRows) {
    const parts = line.split(',').map((s: string) => s.trim().replace(/^"|"/g, ''));
    const [email, fullName, userTypeStr, roleStr] = parts;
      
    if (email && email.includes('@')) {
      // Parse user type - default to 'fellow' if not provided or invalid
      let userType: 'fellow' | 'staff' | 'guest' = 'fellow';
      if (userTypeStr) {
        const normalizedType = userTypeStr.toLowerCase().trim();
        if (['staff', 'guest'].includes(normalizedType)) {
          userType = normalizedType as 'staff' | 'guest';
        }
      }

      // Parse additional role (optional)
      let role: 'admin' | 'moderator' | 'super_admin' | null = null;
      if (roleStr) {
        const normalizedRole = roleStr.toLowerCase().replace(/\s+/g, '_');
        if (['admin', 'moderator', 'super_admin'].includes(normalizedRole)) {
          role = normalizedRole as 'admin' | 'moderator' | 'super_admin';
        }
      }

      usersToCreate.push({
        email,
        full_name: fullName || email.split('@')[0],
        user_type: userType,
        role,
      });
    }
  }

  if (usersToCreate.length === 0) {
    return NextResponse.json({ error: 'No valid user data found in CSV' }, { status: 400 });
  }

  try {
    // Create admin client for user creation
    const supabaseAdmin = getSupabaseAdminClient();

    const createdUsers: Array<{
      email: string;
      password: string;
      full_name: string;
      user_type: 'fellow' | 'staff' | 'guest';
      role: 'admin' | 'moderator' | 'super_admin' | null;
      success: boolean;
      error?: string;
    }> = [];

    // Process each user
    for (const userData of usersToCreate) {
      try {
        // Ensure role is properly set
        const userRole = userData.role || null;
        
        // Generate a strong password
        const password = generateUserFriendlyPassword(14);

        // Create the user in Supabase Auth
        const { data: authData, error: authError } = await supabaseAdmin.auth.admin.createUser({
          email: userData.email,
          password: password,
          email_confirm: true, // Auto-confirm email
          user_metadata: {
            full_name: userData.full_name,
            role: userRole,
          },
        });

        if (authError) {
          console.error(`Failed to create auth user for ${userData.email}:`, authError);
          createdUsers.push({
            email: userData.email,
            password: '',
            full_name: userData.full_name,
            user_type: userData.user_type || 'fellow',
            role: userRole,
            success: false,
            error: authError.message,
          });
          continue;
        }

        // Create/update profile
        const { error: profileError } = await supabaseAdmin
          .from('profiles')
          .upsert({
            id: authData.user.id,
            email: userData.email,
            full_name: userData.full_name,
            role: userRole,
            is_verified: false,
            is_approved: true,
            created_at: new Date().toISOString(),
            updated_at: new Date().toISOString(),
          } as any, { onConflict: 'id' });

        if (profileError) {
          console.error(`Failed to create profile for ${userData.email}:`, profileError);
          createdUsers.push({
            email: userData.email,
            password: password,
            full_name: userData.full_name,
            user_type: userData.user_type || 'fellow',
            role: userRole,
            success: false,
            error: profileError.message,
          });
          continue;
        }

        createdUsers.push({
          email: userData.email,
          password: password,
          full_name: userData.full_name,
          user_type: userData.user_type || 'fellow',
          role: userRole,
          success: true,
        });

        const roleDisplay = userRole || 'member';
        console.log(`✅ Created user: ${userData.email} with role: ${roleDisplay}`);

      } catch (error) {
        console.error(`Error processing user ${userData.email}:`, error);
        createdUsers.push({
          email: userData.email,
          password: '',
          full_name: userData.full_name,
          user_type: userData.user_type || 'fellow',
          role: userData.role || null,
          success: false,
          error: error instanceof Error ? error.message : 'Unknown error',
        });
      }
    }

    // Send welcome emails to successful users
    const successfulUsers = createdUsers.filter(u => u.success);
    
    if (successfulUsers.length > 0) {
      const emailResults = await sendBulkWelcomeEmails(
        successfulUsers.map(user => ({
          to: user.email,
          fullName: user.full_name,
          email: user.email,
          password: user.password,
          userType: user.user_type,
          role: user.role,
        }))
      );

      console.log(`📧 Sent ${emailResults.successful} welcome emails`);
      if (emailResults.failed > 0) {
        console.warn(`⚠️  ${emailResults.failed} emails failed to send`);
      }
    }

    const successful = createdUsers.filter(u => u.success);
    const failed = createdUsers.filter(u => !u.success);

    return NextResponse.json({
      success: true,
      total: usersToCreate.length,
      created: successful.length,
      failed: failed.length,
      users: createdUsers.map(u => ({
        email: u.email,
        full_name: u.full_name,
        user_type: u.user_type,
        role: u.role,
        success: u.success,
        password: u.success ? u.password : undefined, // Return passwords for successful users
        error: u.error,
      })),
    });

  } catch (error) {
    console.error('Unexpected error in bulk user creation:', error);
    return NextResponse.json(
      { error: 'An unexpected error occurred', details: error instanceof Error ? error.message : 'Unknown error' }, 
      { status: 500 }
    );
  }
}
