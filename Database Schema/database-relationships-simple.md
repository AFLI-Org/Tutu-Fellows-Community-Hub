# Community Hub Database - Simplified Relationships

## High-Level Architecture Overview

```mermaid
graph TB
    subgraph "Core User Management"
        U[👤 Users/Profiles]
    end
    
    subgraph "Community Organization"
        G[🏢 Interest Groups]
        GM[👥 Group Memberships]
    end
    
    subgraph "Content & Communication"
        D[💬 Discussions]
        DR[↳ Discussion Replies]
        P[📱 Posts]
        PC[↳ Post Comments]
        PL[❤️ Post Likes]
    end
    
    subgraph "Events & Calendar"
        E[📅 Events]
        EA[🎫 Event Attendees]
    end
    
    subgraph "Messaging"
        C[💌 Conversations]
        CP[👥 Conversation Participants]
        M[📨 Messages]
    end
    
    subgraph "Resources & Files"
        R[📚 Resources]
    end
    
    subgraph "Analytics"
        A[📊 User Activities]
    end
    
    %% Core relationships
    U --> G
    U --> GM
    G --> GM
    
    %% Content relationships
    U --> D
    G --> D
    D --> DR
    U --> DR
    
    U --> P
    G --> P
    P --> PC
    P --> PL
    U --> PC
    U --> PL
    
    %% Event relationships
    U --> E
    G --> E
    E --> EA
    U --> EA
    
    %% Messaging relationships
    U --> C
    C --> CP
    U --> CP
    C --> M
    U --> M
    
    %% Resource relationships
    U --> R
    G --> R
    
    %% Analytics
    U --> A
    
    style U fill:#3498db,stroke:#2980b9,stroke-width:3px,color:#fff
    style G fill:#e74c3c,stroke:#c0392b,stroke-width:2px,color:#fff
    style D fill:#f39c12,stroke:#e67e22,stroke-width:2px,color:#fff
    style E fill:#9b59b6,stroke:#8e44ad,stroke-width:2px,color:#fff
    style C fill:#1abc9c,stroke:#16a085,stroke-width:2px,color:#fff
    style R fill:#27ae60,stroke:#229954,stroke-width:2px,color:#fff
    style A fill:#34495e,stroke:#2c3e50,stroke-width:2px,color:#fff
```

## Entity Relationship Summary

### 🎯 Central Hub: Users (Profiles)
- **Primary Entity**: All activities revolve around user profiles
- **Key Features**: Authentication, verification, roles, social links
- **Relationships**: Connected to every other major entity

### 🏢 Community Structure: Interest Groups
- **Purpose**: Organize users into communities of interest
- **Membership**: Many-to-many relationship with users via `group_memberships`
- **Content**: Contains discussions, posts, events, and resources

### 💬 Content & Engagement
- **Discussions**: Forum-style conversations within groups
- **Posts**: Social media-style content sharing
- **Interactions**: Likes, comments, replies with nested structures

### 📅 Events & Activities
- **Event Management**: Group-organized events with attendance tracking
- **Calendar Integration**: Start/end dates, virtual/physical locations
- **RSVP System**: User registration and attendance status

### 💌 Private Communication
- **Conversations**: One-on-one or group chats
- **Messages**: Text, images, files with timestamps
- **Participants**: Flexible membership in conversations

### 📚 Knowledge Sharing
- **Resources**: File uploads and sharing within groups
- **Categories**: Documents, presentations, videos, etc.
- **Access Control**: Public/private visibility settings

### 📊 Analytics & Insights
- **Activity Tracking**: All user interactions logged
- **Metadata**: Flexible JSONB storage for additional context
- **Reporting**: Foundation for usage analytics and insights

## Key Design Patterns

### 1. **Hub and Spoke Model**
```
Users (Hub) ← → All Other Entities (Spokes)
```
- Users are central to all activities
- Every action traces back to a user
- Enables comprehensive user activity tracking

### 2. **Group-Centric Organization**
```
Interest Groups → Content (Discussions, Posts, Events, Resources)
```
- Content is organized within groups
- Groups provide context and access control
- Enables community-focused features

### 3. **Hierarchical Content**
```
Posts → Comments → Nested Comments
Discussions → Replies → Nested Replies
```
- Supports threaded conversations
- Self-referencing foreign keys for nesting
- Flexible depth for discussions

### 4. **Many-to-Many Relationships**
```
Users ↔ Groups (via group_memberships)
Users ↔ Events (via event_attendees)
Users ↔ Conversations (via conversation_participants)
Users ↔ Posts (via post_likes)
```
- Junction tables with additional metadata
- Flexible relationship management
- Supports role-based permissions

## Database Statistics

| Category | Count | Examples |
|----------|-------|----------|
| **Core Tables** | 15 | profiles, interest_groups, discussions, etc. |
| **Junction Tables** | 5 | group_memberships, event_attendees, etc. |
| **Custom Types** | 6 | user_role, post_type, message_type, etc. |
| **Indexes** | 12+ | Performance optimization for searches |
| **Storage Buckets** | 5 | avatars, group-images, post-media, etc. |

## Security & Performance Features

### 🔒 Row Level Security (RLS)
- Enabled on all tables
- User-based access control
- Group membership validation
- Privacy protection

### ⚡ Performance Optimizations
- Strategic indexes on frequently queried fields
- Full-text search capabilities
- Efficient foreign key relationships
- Optimized for read-heavy workloads

### 🗄️ Storage Integration
- Supabase storage buckets for files
- Public/private file access control
- Organized by content type
- CDN-ready for global distribution
