export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[]

export interface Database {
  public: {
    Tables: {
      profiles: {
        Row: {
          id: string
          email: string
          full_name: string | null
          avatar_url: string | null
          bio: string | null
          country: string | null
          city: string | null
          class_year: number | null
          expertise: string[] | null
          linkedin_url: string | null
          twitter_url: string | null
          website_url: string | null
          phone: string | null
          is_verified: boolean
          is_approved: boolean
          status: 'pending' | 'invited' | 'active'
          invited_at: string | null
          role: 'fellow' | 'admin' | 'moderator' | 'super_admin'
          created_at: string
          updated_at: string
        }
        Insert: {
          id: string
          email: string
          full_name?: string | null
          avatar_url?: string | null
          bio?: string | null
          country?: string | null
          city?: string | null
          class_year?: number | null
          expertise?: string[] | null
          linkedin_url?: string | null
          twitter_url?: string | null
          website_url?: string | null
          phone?: string | null
          is_verified?: boolean
          is_approved?: boolean
          role?: 'fellow' | 'admin' | 'moderator' | 'super_admin'
          created_at?: string
          updated_at?: string
        }
        Update: {
          id?: string
          email?: string
          full_name?: string | null
          avatar_url?: string | null
          bio?: string | null
          country?: string | null
          city?: string | null
          class_year?: number | null
          expertise?: string[] | null
          linkedin_url?: string | null
          twitter_url?: string | null
          website_url?: string | null
          phone?: string | null
          is_verified?: boolean
          is_approved?: boolean
          role?: 'fellow' | 'admin' | 'moderator' | 'super_admin'
          created_at?: string
          updated_at?: string
        }
      }
      interest_groups: {
        Row: {
          id: string
          name: string
          description: string | null
          image_url: string | null
          is_private: boolean
          created_by: string | null
          created_at: string
          updated_at: string
        }
        Insert: {
          id?: string
          name: string
          description?: string | null
          image_url?: string | null
          is_private?: boolean
          created_by?: string | null
          created_at?: string
          updated_at?: string
        }
        Update: {
          id?: string
          name?: string
          description?: string | null
          image_url?: string | null
          is_private?: boolean
          created_by?: string | null
          created_at?: string
          updated_at?: string
        }
      }
      group_memberships: {
        Row: {
          id: string
          group_id: string
          user_id: string
          role: 'member' | 'moderator' | 'admin'
          joined_at: string
        }
        Insert: {
          id?: string
          group_id: string
          user_id: string
          role?: 'member' | 'moderator' | 'admin'
          joined_at?: string
        }
        Update: {
          id?: string
          group_id?: string
          user_id?: string
          role?: 'member' | 'moderator' | 'admin'
          joined_at?: string
        }
      }
      discussions: {
        Row: {
          id: string
          title: string
          content: string
          author_id: string | null
          group_id: string | null
          is_pinned: boolean
          is_locked: boolean
          tags: string[] | null
          created_at: string
          updated_at: string
        }
        Insert: {
          id?: string
          title: string
          content: string
          author_id?: string | null
          group_id?: string | null
          is_pinned?: boolean
          is_locked?: boolean
          tags?: string[] | null
          created_at?: string
          updated_at?: string
        }
        Update: {
          id?: string
          title?: string
          content?: string
          author_id?: string | null
          group_id?: string | null
          is_pinned?: boolean
          is_locked?: boolean
          tags?: string[] | null
          created_at?: string
          updated_at?: string
        }
      }
      events: {
        Row: {
          id: string
          title: string
          description: string | null
          start_date: string
          end_date: string | null
          location: string | null
          is_virtual: boolean
          meeting_url: string | null
          max_attendees: number | null
          created_by: string | null
          group_id: string | null
          is_public: boolean
          created_at: string
          updated_at: string
        }
        Insert: {
          id?: string
          title: string
          description?: string | null
          start_date: string
          end_date?: string | null
          location?: string | null
          is_virtual?: boolean
          meeting_url?: string | null
          max_attendees?: number | null
          created_by?: string | null
          group_id?: string | null
          is_public?: boolean
          created_at?: string
          updated_at?: string
        }
        Update: {
          id?: string
          title?: string
          description?: string | null
          start_date?: string
          end_date?: string | null
          location?: string | null
          is_virtual?: boolean
          meeting_url?: string | null
          max_attendees?: number | null
          created_by?: string | null
          group_id?: string | null
          is_public?: boolean
          created_at?: string
          updated_at?: string
        }
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      [_ in never]: never
    }
    Enums: {
      user_role: 'fellow' | 'admin' | 'moderator' | 'super_admin'
      group_member_role: 'member' | 'moderator' | 'admin'
      attendance_status: 'registered' | 'attended' | 'cancelled'
      message_type: 'text' | 'image' | 'file' | 'system'
      post_type: 'general' | 'announcement' | 'resource' | 'event_share'
      resource_category: 'document' | 'presentation' | 'video' | 'audio' | 'image' | 'other'
      activity_type: 'login' | 'logout' | 'profile_update' | 'post_create' | 'post_like' | 'comment_create' | 'group_join' | 'group_leave' | 'event_register' | 'message_send' | 'resource_upload' | 'resource_download'
    }
    CompositeTypes: {
      [_ in never]: never
    }
  }
}
