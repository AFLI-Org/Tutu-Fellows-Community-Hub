import { createRouteHandlerClient } from '@supabase/auth-helpers-nextjs';
import { cookies } from 'next/headers';
import { NextResponse } from 'next/server';
import { Database } from '@/types/supabase';
import { sendWelcomeEmail } from '@/lib/email-sender';

export const dynamic = 'force-dynamic';

/**
 * POST /api/auth/register
 * Self-registration endpoint - creates a new user account
 * Body: { email, password, full_name }
 */
export async function POST(request: Request) {
  try {
    const supabase = createRouteHandlerClient<Database>({ cookies });
    
    // Parse request body
    const { email, password, full_name } = await request.json();

    // Validation
    if (!email || !email.includes('@')) {
      return NextResponse.json({ 
        error: 'Valid email is required' 
      }, { status: 400 });
    }

    if (!password || password.length < 6) {
      return NextResponse.json({ 
        error: 'Password must be at least 6 characters' 
      }, { status: 400 });
    }

    if (!full_name || full_name.trim().length < 2) {
      return NextResponse.json({ 
        error: 'Full name is required (minimum 2 characters)' 
      }, { status: 400 });
    }

    // Register the user with Supabase Auth
    const { data: authData, error: authError } = await supabase.auth.signUp({
      email: email.trim(),
      password: password,
      options: {
        data: {
          full_name: full_name.trim(),
          user_type: 'fellow', // Default user type for self-registration
        },
        emailRedirectTo: `${process.env.NEXT_PUBLIC_SITE_URL}/auth/callback`,
      },
    });

    if (authError) {
      console.error('Registration error:', authError);
      return NextResponse.json({ 
        error: authError.message 
      }, { status: 400 });
    }

    if (!authData.user) {
      return NextResponse.json({ 
        error: 'Registration failed - no user data returned' 
      }, { status: 500 });
    }

    // Create/update profile in the database
    const { error: profileError } = await supabase
      .from('profiles')
      .upsert({
        id: authData.user.id,
        email: email.trim(),
        full_name: full_name.trim(),
        user_type: 'fellow',
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString(),
      }, { onConflict: 'id' });

    if (profileError) {
      console.error('Failed to create profile:', profileError);
      // Don't fail completely, the auth user is still created
    }

    // Send welcome email (with the password they chose)
    const emailSent = await sendWelcomeEmail({
      to: email.trim(),
      fullName: full_name.trim(),
      email: email.trim(),
      password: password,
      userType: 'fellow',
      role: null,
    });

    console.log(`✅ User registered: ${email}`);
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
        user_type: 'fellow',
      },
      message: authData.session 
        ? 'Registration successful! You are now logged in.' 
        : 'Registration successful! Please check your email to verify your account.',
      email_sent: emailSent,
    }, { status: 201 });

  } catch (error) {
    console.error('Unexpected error during registration:', error);
    return NextResponse.json(
      { 
        error: 'An unexpected error occurred', 
        details: error instanceof Error ? error.message : 'Unknown error' 
      }, 
      { status: 500 }
    );
  }
}
