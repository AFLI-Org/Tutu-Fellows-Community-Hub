import { createRouteHandlerClient } from '@supabase/auth-helpers-nextjs';
import { cookies } from 'next/headers';
import { NextResponse } from 'next/server';
import { Database } from '@/types/supabase';
import { generateUserFriendlyPassword } from '@/lib/password-generator';
import { sendWelcomeEmail } from '@/lib/email-sender';

export const dynamic = 'force-dynamic';

export async function POST(request: Request) {
  const supabase = createRouteHandlerClient<Database>({ cookies });
  
  // Verify admin access
  const { data: { session } } = await supabase.auth.getSession();
  if (!session) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  const { data: profile } = await supabase
    .from('profiles')
    .select('role')
    .eq('id', session.user.id)
    .single();

  if (profile?.role !== 'admin' && profile?.role !== 'super_admin') {
    return NextResponse.json({ error: 'Forbidden - Admin access required' }, { status: 403 });
  }

  // Parse request body
  const { email, full_name, user_type, role } = await request.json();

  // Validation
  if (!email || !email.includes('@')) {
    return NextResponse.json({ error: 'Valid email is required' }, { status: 400 });
  }

  if (!full_name || full_name.trim().length < 2) {
    return NextResponse.json({ error: 'Full name is required (minimum 2 characters)' }, { status: 400 });
  }

  // Validate and default user type
  const allowedUserTypes: Array<'fellow' | 'staff' | 'guest'> = ['fellow', 'staff', 'guest'];
  const userType: 'fellow' | 'staff' | 'guest' = 
    allowedUserTypes.includes(user_type) ? user_type : 'fellow';

  // Validate additional role (optional)
  const allowedRoles: Array<'admin' | 'moderator' | 'super_admin'> = ['admin', 'moderator', 'super_admin'];
  const userRole: 'admin' | 'moderator' | 'super_admin' | null = 
    (role && allowedRoles.includes(role)) ? role : null;

  try {
    // Generate a strong password
    const password = generateUserFriendlyPassword(14);

    // Create the user in Supabase Auth
    const { data: authData, error: authError } = await supabase.auth.admin.createUser({
      email: email.trim(),
      password: password,
      email_confirm: true, // Auto-confirm email
      user_metadata: {
        full_name: full_name.trim(),
        user_type: userType,
        role: userRole,
      },
    });

    if (authError) {
      console.error('Failed to create auth user:', authError);
      return NextResponse.json(
        { error: 'Failed to create user account', details: authError.message }, 
        { status: 400 }
      );
    }

    if (!authData.user) {
      return NextResponse.json(
        { error: 'User creation failed - no user data returned' }, 
        { status: 500 }
      );
    }

    // Create/update profile in database
    const { error: profileError } = await supabase
      .from('profiles')
      .upsert({
        id: authData.user.id,
        email: email.trim(),
        full_name: full_name.trim(),
        user_type: userType,
        role: userRole,
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString(),
      }, { onConflict: 'id' });

    if (profileError) {
      console.error('Failed to create profile:', profileError);
      // Try to delete the auth user since profile creation failed
      await supabase.auth.admin.deleteUser(authData.user.id);
      return NextResponse.json(
        { error: 'Failed to create user profile', details: profileError.message }, 
        { status: 500 }
      );
    }

    // Send welcome email with credentials
    const emailSent = await sendWelcomeEmail({
      to: email.trim(),
      fullName: full_name.trim(),
      email: email.trim(),
      password: password,
      userType: userType,
      role: userRole,
    });

    const roleDisplay = userRole ? `${userType} + ${userRole}` : userType;
    console.log(`✅ Created user: ${email} as ${roleDisplay}`);
    if (emailSent) {
      console.log(`📧 Welcome email sent to ${email}`);
    } else {
      console.warn(`⚠️ Welcome email failed to send to ${email}`);
    }

    return NextResponse.json({
      success: true,
      user: {
        id: authData.user.id,
        email: email.trim(),
        full_name: full_name.trim(),
        user_type: userType,
        role: userRole,
        password: password, // Return password so admin can copy it
        email_sent: emailSent,
      },
      message: emailSent 
        ? 'User created successfully and welcome email sent' 
        : 'User created successfully but email failed to send. Please share the password manually.',
    });

  } catch (error) {
    console.error('Unexpected error creating user:', error);
    return NextResponse.json(
      { 
        error: 'An unexpected error occurred', 
        details: error instanceof Error ? error.message : 'Unknown error' 
      }, 
      { status: 500 }
    );
  }
}
