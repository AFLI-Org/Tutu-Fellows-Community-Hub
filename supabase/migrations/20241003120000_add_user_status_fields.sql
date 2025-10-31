-- Add status and invited_at columns to profiles table
ALTER TABLE public.profiles 
  ADD COLUMN IF NOT EXISTS status TEXT NOT NULL DEFAULT 'pending'::TEXT,
  ADD COLUMN IF NOT EXISTS invited_at TIMESTAMPTZ;

-- Create an index on status for faster filtering
CREATE INDEX IF NOT EXISTS idx_profiles_status ON public.profiles (status);

-- Update existing users to have status 'active' if they've logged in
UPDATE public.profiles 
SET status = 'active' 
WHERE id IN (
  SELECT id FROM auth.users 
  WHERE last_sign_in_at IS NOT NULL
);
