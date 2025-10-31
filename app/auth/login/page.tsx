"use client"

import { useState, useEffect } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { useForm } from "react-hook-form"
import { z } from "zod"
import { zodResolver } from "@hookform/resolvers/zod"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { getSupabaseBrowserClient } from '@/lib/supabase-browser';
import { toast } from 'sonner';
import { Loader2 } from 'lucide-react';

const schema = z.object({
  email: z.string().email('Please enter a valid email address'),
  password: z.string().min(6, 'Password must be at least 6 characters'),
})

type FormData = z.infer<typeof schema>

export default function LoginPage() {
  const [isLoading, setIsLoading] = useState(true);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const router = useRouter();
  const searchParams = useSearchParams();
  const redirectTo = searchParams?.get('redirectedFrom') || '/';
  
  const supabase = getSupabaseBrowserClient();

  // Check for existing session on mount
  useEffect(() => {
    let isMounted = true;
    
    // Clean up old cookie format from previous auth library
    const cleanupOldCookies = () => {
      const cookies = document.cookie.split(';');
      cookies.forEach(cookie => {
        const [name] = cookie.split('=');
        const trimmedName = name.trim();
        // Remove old base64- prefixed cookies
        if (trimmedName.startsWith('sb-') && document.cookie.includes(`${trimmedName}=base64-`)) {
          document.cookie = `${trimmedName}=; expires=Thu, 01 Jan 1970 00:00:00 UTC; path=/;`;
          console.log('[LOGIN PAGE] Cleaned up old cookie:', trimmedName);
        }
      });
    };
    
    const checkSession = async () => {
      console.log('[LOGIN PAGE] Checking for existing session on mount...');
      cleanupOldCookies();
      
      try {
        const { data: { session }, error } = await supabase.auth.getSession();
        
        if (error) {
          console.error('[LOGIN PAGE] Error getting session:', error);
          return;
        }
        
        console.log('[LOGIN PAGE] Session check result:', {
          hasSession: !!session,
          userEmail: session?.user?.email,
          expiresAt: session?.expires_at,
        });
        
        if (session && isMounted) {
          console.log('[LOGIN PAGE] Session found! Redirecting to:', redirectTo);
          // Redirect immediately using window.location for a hard refresh
          window.location.replace(redirectTo);
          return; // Stop execution
        }
        
        console.log('[LOGIN PAGE] No session found, showing login form');
      } catch (error) {
        console.error('[LOGIN PAGE] Session check error:', error);
      } finally {
        if (isMounted) {
          console.log('[LOGIN PAGE] Setting isLoading to false');
          setIsLoading(false);
        }
      }
    };

    checkSession();
    
    return () => {
      isMounted = false;
    };
  }, [router, redirectTo, supabase.auth]);

  const { register, handleSubmit, formState: { errors } } = useForm<FormData>({
    resolver: zodResolver(schema)
  });

  const onSubmit = async (data: FormData) => {
    try {
      setIsSubmitting(true);
      console.log('[LOGIN PAGE] ========== LOGIN ATTEMPT STARTED ==========');
      console.log('[LOGIN PAGE] Email:', data.email);
      console.log('[LOGIN PAGE] Redirect target:', redirectTo);
      
      // Sign in with email and password
      console.log('[LOGIN PAGE] Calling supabase.auth.signInWithPassword...');
      const { data: authData, error } = await supabase.auth.signInWithPassword({
        email: data.email,
        password: data.password,
      });

      if (error) {
        console.error('[LOGIN PAGE] ❌ Login failed:', error.message);
        console.error('[LOGIN PAGE] Error details:', error);
        throw error;
      }
      
      console.log('[LOGIN PAGE] ✅ Login API call successful!');
      console.log('[LOGIN PAGE] Session details:', {
        hasSession: !!authData.session,
        userEmail: authData.session?.user?.email,
        userId: authData.session?.user?.id,
        expiresAt: authData.session?.expires_at,
        accessToken: authData.session?.access_token ? '***exists***' : 'missing',
        refreshToken: authData.session?.refresh_token ? '***exists***' : 'missing',
      });
      
      if (!authData.session) {
        console.error('[LOGIN PAGE] ❌ No session returned after login');
        throw new Error('No session returned after login');
      }
      
      // Show success message
      toast.success('Login successful! Redirecting...');
      
      console.log('[LOGIN PAGE] Waiting 1000ms for cookies to be fully set...');
      // Wait longer for cookies to be set properly
      await new Promise(resolve => setTimeout(resolve, 1000));
      
      // Verify session one more time before redirect
      const { data: { session: verifySession } } = await supabase.auth.getSession();
      console.log('[LOGIN PAGE] Pre-redirect session verification:', {
        hasSession: !!verifySession,
        userEmail: verifySession?.user?.email,
      });
      
      console.log('[LOGIN PAGE] Performing redirect to:', redirectTo || '/');
      console.log('[LOGIN PAGE] Using window.location.replace for full page reload');
      
      // Use window.location.replace for a full page reload to ensure middleware picks up the session
      window.location.replace(redirectTo || '/');
      
    } catch (error: any) {
      console.error('Login error:', error);
      toast.error(error.message || 'Invalid login credentials. Please try again.');
    } finally {
      setIsSubmitting(false);
    }
  };

  if (isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <Loader2 className="w-8 h-8 animate-spin" />
      </div>
    );
  }

  return (
    <div className="min-h-screen flex items-center justify-center bg-background p-4">
      <Card className="w-full max-w-md">
        <CardHeader className="space-y-1">
          <CardTitle className="text-2xl font-bold tracking-tight">Welcome back</CardTitle>
          <CardDescription>
            Enter your credentials to access the community hub
          </CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="email">Email</Label>
              <Input
                id="email"
                type="email"
                placeholder="name@example.com"
                autoComplete="email"
                disabled={isSubmitting}
                {...register('email')}
              />
              {errors.email && (
                <p className="text-sm font-medium text-destructive">{errors.email.message}</p>
              )}
            </div>
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <Label htmlFor="password">Password</Label>
                <button
                  type="button"
                  className="text-sm font-medium text-primary hover:underline"
                  onClick={() => toast.info('Please contact an administrator to reset your password')}
                >
                  Forgot password?
                </button>
              </div>
              <Input
                id="password"
                type="password"
                placeholder="••••••••"
                autoComplete="current-password"
                disabled={isSubmitting}
                {...register('password')}
              />
              {errors.password && (
                <p className="text-sm font-medium text-destructive">{errors.password.message}</p>
              )}
            </div>
            <Button type="submit" className="w-full" disabled={isSubmitting}>
              {isSubmitting ? (
                <>
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                  Signing in...
                </>
              ) : 'Sign In'}
            </Button>
          </form>
        </CardContent>
      </Card>
    </div>
  );
}
