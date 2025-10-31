import { createServerClient } from '@supabase/ssr';
import { cookies } from 'next/headers';
import { NextResponse } from 'next/server';
import { generateUserFriendlyPassword } from '@/lib/password-generator';
import { sendWelcomeEmail } from '@/lib/email-sender';

export async function POST(request: Request) {
  try {
    const cookieStore = cookies();
    
    const supabase = createServerClient(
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
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
    }

    // Parse request body
    const body = await request.json();
    const { email, full_name, role, userId, user_type } = body;

    console.log('[API] Creating/updating user:', { email, full_name, role, userId });

    // Use the service role key for admin operations
    const supabaseAdmin = createServerClient(
      process.env.NEXT_PUBLIC_SUPABASE_URL!,
      process.env.SUPABASE_SERVICE_ROLE_KEY!,
      {
        cookies: {
          get(name: string) {
            return cookieStore.get(name)?.value;
          },
        },
      }
    );

    if (userId) {
      // Update existing user
      const { data, error } = await supabaseAdmin
        .from('profiles')
        .update({
          full_name,
          role,
          updated_at: new Date().toISOString(),
        })
        .eq('id', userId)
        .select()
        .single();

      if (error) {
        console.error('[API] Error updating user:', error);
        return NextResponse.json({ error: error.message }, { status: 500 });
      }

      return NextResponse.json({ success: true, user: data });
    } else {
      // Create new user
      // Validate and default user type
      const allowedUserTypes: Array<'fellow' | 'staff' | 'guest'> = ['fellow', 'staff', 'guest'];
      const userType: 'fellow' | 'staff' | 'guest' = 
        allowedUserTypes.includes(user_type) ? user_type : 'fellow';

      // Validate additional role (optional)
      const allowedRoles: Array<'admin' | 'moderator' | 'super_admin'> = ['admin', 'moderator', 'super_admin'];
      const userRole: 'admin' | 'moderator' | 'super_admin' | null = 
        (role && allowedRoles.includes(role)) ? role : null;

      // Generate a strong password
      const password = generateUserFriendlyPassword(14);

      // First, create the auth user with password
      const { data: authData, error: authError } = await supabaseAdmin.auth.admin.createUser({
        email,
        password: password,
        email_confirm: true,
        user_metadata: { 
          full_name,
          user_type: userType,
          role: userRole
        },
      });

      if (authError) {
        console.error('[API] Error creating auth user:', authError);
        return NextResponse.json({ error: authError.message }, { status: 500 });
      }

      console.log('[API] Auth user created:', authData.user.id);

      // Wait a moment for the trigger to create the profile
      await new Promise(resolve => setTimeout(resolve, 500));

      // Then update the profile with the correct role and user_type
      const { data: profileData, error: profileError } = await supabaseAdmin
        .from('profiles')
        .update({
          full_name,
          user_type: userType,
          role: userRole,
          updated_at: new Date().toISOString(),
        })
        .eq('id', authData.user.id)
        .select()
        .single();

      if (profileError) {
        console.error('[API] Error updating profile:', profileError);
        
        // If update failed, try to insert
        const { data: insertData, error: insertError } = await supabaseAdmin
          .from('profiles')
          .insert({
            id: authData.user.id,
            email,
            full_name,
            user_type: userType,
            role: userRole,
            created_at: new Date().toISOString(),
            updated_at: new Date().toISOString(),
          })
          .select()
          .single();

        if (insertError) {
          console.error('[API] Error inserting profile:', insertError);
          return NextResponse.json({ error: insertError.message }, { status: 500 });
        }

        // Send welcome email with credentials
        const emailSent = await sendWelcomeEmail({
          to: email,
          fullName: full_name,
          email: email,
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
          user: insertData,
          password: password,
          email_sent: emailSent
        });
      }

      // Send welcome email with credentials
      const emailSent = await sendWelcomeEmail({
        to: email,
        fullName: full_name,
        email: email,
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

      console.log('[API] Profile updated with role:', profileData.role);
      return NextResponse.json({ 
        success: true, 
        user: profileData,
        password: password,
        email_sent: emailSent,
        message: emailSent 
          ? 'User created successfully and welcome email sent' 
          : 'User created successfully but email failed to send. Please share the password manually.'
      });
    }
  } catch (error: any) {
    console.error('[API] Unexpected error:', error);
    return NextResponse.json({ error: error.message || 'An unexpected error occurred' }, { status: 500 });
  }
}
