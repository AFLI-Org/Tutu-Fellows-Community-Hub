import { NextResponse } from 'next/server';
import { Database } from '@/types/supabase';
import { getSupabaseServerClient } from '@/lib/supabase-server';
import { getSupabaseAdminClient } from '@/lib/supabase-admin';
import { sendBulkWelcomeEmails } from '@/lib/email-sender';

export const dynamic = 'force-dynamic';

export async function POST(request: Request) {
  const supabase = await getSupabaseServerClient();
  const supabaseAdmin = getSupabaseAdminClient();
  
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

  // Parse request body - accept either email or full_name + role
  const { email, full_name, role } = await request.json();
  
  if (!email) {
    return NextResponse.json({ error: 'Email is required' }, { status: 400 });
  }

  // Validate email format
  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  if (!emailRegex.test(email)) {
    return NextResponse.json({ error: 'Invalid email format' }, { status: 400 });
  }

  try {
    // Check if user already exists in profiles
    const { data: existingProfile } = await supabase
      .from('profiles')
      .select('id, email')
      .eq('email', email)
      .single();

    // Check if user exists in auth
    const { data: { users: existingAuthUsers } } = await supabaseAdmin.auth.admin.listUsers();
    const existingAuthUser = existingAuthUsers.find(u => u.email === email);

    if (existingProfile && existingAuthUser) {
      return NextResponse.json({ 
        error: 'User with this email already exists' 
      }, { status: 400 });
    }

    // Generate a user-friendly password
    const { generateUserFriendlyPassword } = await import('@/lib/password-generator');
    const password = generateUserFriendlyPassword(14);

    // Create or get the user in Supabase Auth
    let authData;
    let isExisting = false;

    if (existingAuthUser) {
      // User exists in auth but not in profiles - use existing user
      authData = { user: existingAuthUser };
      isExisting = true;
      console.log(`User ${email} exists in auth, creating profile`);
    } else {
      // Create new user in auth
      const { data, error: createError } = await supabaseAdmin.auth.admin.createUser({
        email: email,
        password: password,
        email_confirm: true, // Auto-confirm email
        user_metadata: {
          full_name: full_name || email.split('@')[0],
          role: role || null,
        },
      });

      if (createError) {
        console.error('Error creating user:', createError);
        return NextResponse.json({ 
          error: `Failed to create user: ${createError.message}` 
        }, { status: 500 });
      }
      
      authData = data;
    }

    // Create or update profile in database (upsert to handle cases where user exists)
    const { error: profileError } = await supabaseAdmin
      .from('profiles')
      .upsert({
        id: authData.user.id,
        email: email,
        full_name: full_name || email.split('@')[0],
        role: role || null,
        is_verified: false,
        is_approved: true,
        updated_at: new Date().toISOString(),
      } as any, { 
        onConflict: 'id',
        ignoreDuplicates: false 
      });

    if (profileError) {
      console.error('Error creating/updating profile:', profileError);
      return NextResponse.json({ 
        error: `User created but profile failed: ${profileError.message}` 
      }, { status: 500 });
    }

    // Generate a magic link for passwordless login (optional)
    const { data: linkData, error: linkError } = await supabaseAdmin.auth.admin.generateLink({
      type: 'magiclink',
      email: email,
      options: {
        redirectTo: `${process.env.NEXT_PUBLIC_SITE_URL}/auth/callback`,
      },
    });

    const action = isExisting ? 'Fixed orphaned user' : 'Created user';
    console.log(`✅ ${action}: ${email} with role: ${role || 'member'}`);

    // Send welcome email to the new user (only if it's a new user, not existing)
    if (!isExisting) {
      try {
        const emailResults = await sendBulkWelcomeEmails([
          {
            to: email,
            fullName: full_name || email.split('@')[0],
            email: email,
            password: password,
            userType: 'fellow', // Default for single invite
            role: role || null,
          }
        ]);

        if (emailResults.successful > 0) {
          console.log(`📧 Welcome email sent to ${email}`);
        } else {
          console.warn(`⚠️ Failed to send welcome email to ${email}`);
        }
      } catch (emailError) {
        console.error('Error sending welcome email:', emailError);
        // Don't fail the request if email fails, just log it
      }
    }

    return NextResponse.json({
      success: true,
      user: {
        id: authData.user.id,
        email: email,
        full_name: full_name || email.split('@')[0],
        role: role || null,
        password: isExisting ? 'Password not changed - use existing credentials' : password,
        isExisting: isExisting, // Flag to indicate if this was an existing user
      },
      magicLink: linkData?.properties?.action_link || null,
      emailSent: !isExisting, // Indicate if email was sent
    });

  } catch (error) {
    console.error('Unexpected error in invite route:', error);
    return NextResponse.json(
      { error: 'An unexpected error occurred' }, 
      { status: 500 }
    );
  }
}
