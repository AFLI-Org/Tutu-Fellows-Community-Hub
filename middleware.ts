import { createServerClient, type CookieOptions } from '@supabase/ssr'
import { NextResponse, type NextRequest } from 'next/server'

export async function middleware(request: NextRequest) {
  const url = request.nextUrl;
  console.log('[MIDDLEWARE] ========== REQUEST RECEIVED ==========');
  console.log('[MIDDLEWARE] Path:', url.pathname);
  console.log('[MIDDLEWARE] Search params:', url.search);
  
  // Create the response - we'll update it with cookies
  let response = NextResponse.next({
    request: {
      headers: request.headers,
    },
  });

  // Create a Supabase client configured to use cookies
  const supabase = createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    {
      cookies: {
        get(name: string) {
          const value = request.cookies.get(name)?.value;
          if (name.includes('sb-') && !name.includes('.')) {
            console.log('[MIDDLEWARE] Cookie GET:', name, value ? '***exists***' : 'missing');
          }
          return value;
        },
        set(name: string, value: string, options: CookieOptions) {
          if (name.includes('sb-') && !name.includes('.')) {
            console.log('[MIDDLEWARE] Cookie SET:', name);
          }
          // Set cookie in response
          response.cookies.set({
            name,
            value,
            ...options,
            sameSite: 'lax',
            httpOnly: true,
          });
        },
        remove(name: string, options: CookieOptions) {
          if (name.includes('sb-') && !name.includes('.')) {
            console.log('[MIDDLEWARE] Cookie REMOVE:', name);
          }
          // Remove cookie from response
          response.cookies.set({
            name,
            value: '',
            ...options,
            maxAge: 0,
          });
        },
      },
    }
  );

  // Get the user's session
  console.log('[MIDDLEWARE] Checking for session...');
  const { data: { session }, error } = await supabase.auth.getSession();
  
  // Handle potential errors when getting the session
  if (error) {
    console.error('[MIDDLEWARE] ❌ Error getting session:', error);
  }

  console.log('[MIDDLEWARE] Session check result:', {
    hasSession: !!session,
    userEmail: session?.user?.email,
    expiresAt: session?.expires_at,
  });

  const requestUrl = new URL(request.url);
  
  // Define public paths that don't require authentication
  const publicPaths = ['/auth/login', '/_next', '/api/auth', '/favicon.ico', '/.well-known'];
  const isPublicPath = publicPaths.some(path => 
    url.pathname === path || url.pathname.startsWith(`${path}/`)
  );

  console.log('[MIDDLEWARE] Is public path?', isPublicPath);

  // If this is an auth callback URL, allow it
  if (url.pathname.startsWith('/auth/callback')) {
    console.log('[MIDDLEWARE] Auth callback detected, allowing through');
    return NextResponse.next();
  }

  // If user is not signed in and trying to access a protected path, redirect to login
  if (!session) {
    if (!isPublicPath) {
      console.log('[MIDDLEWARE] ❌ No session + protected path → Redirecting to login');
      const loginUrl = new URL('/auth/login', request.url);
      // Store the original URL for redirecting back after login
      if (url.pathname !== '/') {
        loginUrl.searchParams.set('redirectedFrom', url.pathname);
      }
      console.log('[MIDDLEWARE] Redirect URL:', loginUrl.toString());
      return NextResponse.redirect(loginUrl);
    }
    console.log('[MIDDLEWARE] No session but public path, allowing through');
    return NextResponse.next();
  }

  // If user is signed in and trying to access login page, redirect to home or the original destination
  if (session && url.pathname === '/auth/login') {
    const redirectTo = url.searchParams.get('redirectedFrom') || '/';
    console.log('[MIDDLEWARE] ✅ Session exists + login page → Redirecting to:', redirectTo);
    return NextResponse.redirect(new URL(redirectTo, request.url));
  }

  console.log('[MIDDLEWARE] ✅ Session exists + allowed path → Allowing through');
  return response;
}

export const config = {
  matcher: [
    /*
     * Match all request paths except for the ones starting with:
     * - _next/static (static files)
     * - _next/image (image optimization files)
     * - favicon.ico (favicon file)
     */
    '/((?!_next/static|_next/image|favicon.ico).*)',
  ],
};
