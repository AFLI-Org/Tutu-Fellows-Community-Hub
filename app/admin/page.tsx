'use client'

import { useEffect, useState } from 'react'
import { getSupabaseBrowserClient } from '@/lib/supabase-browser'
import { useRouter } from 'next/navigation'
import { Button } from '@/components/ui/button'

export default function AdminDashboard() {
  const [user, setUser] = useState<any>(null)
  const [loading, setLoading] = useState(true)
  const supabase = getSupabaseBrowserClient()
  const router = useRouter()

  useEffect(() => {
    const getUser = async () => {
      console.log('[ADMIN PAGE] Checking session...');
      try {
        const { data: { session }, error } = await supabase.auth.getSession()
        
        console.log('[ADMIN PAGE] Session check result:', {
          hasSession: !!session,
          userEmail: session?.user?.email,
          error: error?.message
        });
        
        if (!session) {
          console.log('[ADMIN PAGE] No session, redirecting to login');
          router.push('/auth/login?redirectedFrom=/admin')
          return
        }
        
        console.log('[ADMIN PAGE] Session found, setting user');
        setUser(session.user)
      } catch (error) {
        console.error('[ADMIN PAGE] Error getting user:', error)
        router.push('/auth/login?redirectedFrom=/admin')
      } finally {
        setLoading(false)
      }
    }

    getUser()
  }, [router, supabase.auth])

  const handleSignOut = async () => {
    console.log('[ADMIN PAGE] Signing out...');
    await supabase.auth.signOut()
    window.location.href = '/auth/login'
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-primary"></div>
      </div>
    )
  }

  if (!user) {
    return null
  }

  return (
    <div className="min-h-screen bg-gray-50">
      <nav className="bg-white shadow-sm">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between h-16">
            <div className="flex items-center">
              <h1 className="text-xl font-bold text-gray-900">Admin Dashboard</h1>
            </div>
            <div className="flex items-center space-x-4">
              <span className="text-sm text-gray-700">{user.email}</span>
              <Button variant="outline" onClick={handleSignOut}>
                Sign out
              </Button>
            </div>
          </div>
        </div>
      </nav>

      <main className="max-w-7xl mx-auto py-6 sm:px-6 lg:px-8">
        <div className="px-4 py-6 sm:px-0">
          <div className="border-2 border-dashed border-gray-200 rounded-lg p-6">
            <h2 className="text-lg font-medium text-gray-900 mb-4">Welcome to the Admin Dashboard</h2>
            <p className="text-gray-600">You are now logged in as an administrator.</p>
            
            <div className="mt-6">
              <h3 className="text-md font-medium text-gray-900 mb-2">Quick Links</h3>
              <ul className="space-y-2">
                <li>
                  <a href="/admin/users" className="text-blue-600 hover:underline">
                    Manage Users
                  </a>
                </li>
                {/* Add more admin links as needed */}
              </ul>
            </div>
          </div>
        </div>
      </main>
    </div>
  )
}
