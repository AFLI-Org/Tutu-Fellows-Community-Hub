import { createClient } from '@supabase/supabase-js';
import * as dotenv from 'dotenv';
import * as path from 'path';
import * as fs from 'fs';

// Load environment variables from .env.local
try {
  const envPath = path.resolve(process.cwd(), '.env.local');
  if (fs.existsSync(envPath)) {
    dotenv.config({ path: envPath });
  } else {
    console.error('Error: .env.local file not found at', envPath);
    process.exit(1);
  }
} catch (error) {
  console.error('Error loading .env.local file:', error);
  process.exit(1);
}

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
const supabaseServiceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

if (!supabaseUrl || !supabaseServiceKey) {
  console.error('Error: Missing required environment variables.');
  console.log('NEXT_PUBLIC_SUPABASE_URL:', supabaseUrl ? '***' : 'Not found');
  console.log('SUPABASE_SERVICE_ROLE_KEY:', supabaseServiceKey ? '***' : 'Not found');
  console.log('Make sure these are set in your .env.local file.');
  process.exit(1);
}

// Create a type-safe client
const supabase = createClient(supabaseUrl, supabaseServiceKey, {
  auth: {
    autoRefreshToken: false,
    persistSession: false
  }
});

async function createSuperAdmin(email: string, password: string, fullName: string) {
  try {
    console.log('Creating super admin user...');
    
    // 1. Create auth user
    const { data: authData, error: authError } = await supabase.auth.admin.createUser({
      email,
      password,
      email_confirm: true, // Skip email confirmation
      user_metadata: { full_name: fullName }
    });

    if (authError) {
      console.error('Error creating auth user:', authError);
      throw authError;
    }

    const userId = authData.user.id;
    console.log('Auth user created with ID:', userId);

    // 2. Create profile using raw SQL to avoid type issues
    console.log('Creating profile for user...');
    const { data: profileData, error: profileError } = await supabase.rpc('create_user_profile', {
      user_id: userId,
      user_email: email,
      full_name: fullName,
      user_role: 'super_admin'
    });

    if (profileError) {
      console.error('Error creating profile:', profileError);
      throw profileError;
    }

    console.log('✅ Super admin account created successfully!');
    console.log('Email:', email);
    console.log('Password:', password);
    console.log('\n⚠️ Make sure to change this password after first login!');
    
  } catch (error) {
    console.error('❌ Error creating super admin:', error);
    process.exit(1);
  }
}

// Generate a random password
function generatePassword(length = 16) {
  const charset = 'abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789!@#$%^&*()';
  let password = '';
  for (let i = 0; i < length; i++) {
    password += charset.charAt(Math.floor(Math.random() * charset.length));
  }
  return password;
}

// Get email, password, and full name from command line arguments or generate them
const email = process.argv[2] || `superadmin-${Math.random().toString(36).substring(2, 8)}@example.com`;
const password = process.argv[3] || generatePassword();
const fullName = process.argv[4] || 'Super Admin';

// Run the script
createSuperAdmin(email, password, fullName);
