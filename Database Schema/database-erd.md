# Community Hub Database Entity Relationship Diagram

## Mermaid ER Diagram

```mermaid
erDiagram
    %% Core User Management
    profiles {
        uuid id PK
        text email UK
        text full_name
        text avatar_url
        text bio
        text country
        text city
        integer class_year
        text_array expertise
        text linkedin_url
        text twitter_url
        text website_url
        text phone
        boolean is_verified
        boolean is_approved
        user_role role
        timestamp created_at
        timestamp updated_at
    }

    %% Interest Groups
    interest_groups {
        uuid id PK
        text name
        text description
        text image_url
        boolean is_private
        uuid created_by FK
        timestamp created_at
        timestamp updated_at
    }

    group_memberships {
        uuid id PK
        uuid group_id FK
        uuid user_id FK
        group_member_role role
        timestamp joined_at
    }

    %% Discussions & Forums
    discussions {
        uuid id PK
        text title
        text content
        uuid author_id FK
        uuid group_id FK
        boolean is_pinned
        boolean is_locked
        text_array tags
        timestamp created_at
        timestamp updated_at
    }

    discussion_replies {
        uuid id PK
        uuid discussion_id FK
        uuid author_id FK
        text content
        uuid parent_reply_id FK
        timestamp created_at
        timestamp updated_at
    }

    %% Events & Calendar
    events {
        uuid id PK
        text title
        text description
        timestamp start_date
        timestamp end_date
        text location
        boolean is_virtual
        text meeting_url
        integer max_attendees
        uuid created_by FK
        uuid group_id FK
        boolean is_public
        timestamp created_at
        timestamp updated_at
    }

    event_attendees {
        uuid id PK
        uuid event_id FK
        uuid user_id FK
        attendance_status status
        timestamp registered_at
    }

    %% Messaging System
    conversations {
        uuid id PK
        boolean is_group_chat
        text name
        uuid created_by FK
        timestamp created_at
    }

    conversation_participants {
        uuid id PK
        uuid conversation_id FK
        uuid user_id FK
        timestamp joined_at
        timestamp last_read_at
    }

    messages {
        uuid id PK
        uuid conversation_id FK
        uuid sender_id FK
        text content
        message_type message_type
        text file_url
        timestamp created_at
    }

    %% Content & News Feed
    posts {
        uuid id PK
        uuid author_id FK
        text content
        text_array media_urls
        post_type post_type
        uuid group_id FK
        boolean is_pinned
        text_array tags
        timestamp created_at
        timestamp updated_at
    }

    post_likes {
        uuid id PK
        uuid post_id FK
        uuid user_id FK
        timestamp created_at
    }

    post_comments {
        uuid id PK
        uuid post_id FK
        uuid author_id FK
        text content
        uuid parent_comment_id FK
        timestamp created_at
    }

    %% Resource Library
    resources {
        uuid id PK
        text title
        text description
        text file_url
        text file_type
        integer file_size
        resource_category category
        text_array tags
        uuid uploaded_by FK
        uuid group_id FK
        boolean is_public
        integer download_count
        timestamp created_at
    }

    %% Analytics & Tracking
    user_activities {
        uuid id PK
        uuid user_id FK
        activity_type activity_type
        text entity_type
        uuid entity_id
        jsonb metadata
        timestamp created_at
    }

    %% Relationships
    profiles ||--o{ interest_groups : "creates"
    profiles ||--o{ group_memberships : "joins"
    interest_groups ||--o{ group_memberships : "has_members"
    
    profiles ||--o{ discussions : "authors"
    interest_groups ||--o{ discussions : "contains"
    discussions ||--o{ discussion_replies : "has_replies"
    profiles ||--o{ discussion_replies : "authors"
    discussion_replies ||--o{ discussion_replies : "parent_child"
    
    profiles ||--o{ events : "creates"
    interest_groups ||--o{ events : "hosts"
    events ||--o{ event_attendees : "has_attendees"
    profiles ||--o{ event_attendees : "attends"
    
    profiles ||--o{ conversations : "creates"
    conversations ||--o{ conversation_participants : "has_participants"
    profiles ||--o{ conversation_participants : "participates"
    conversations ||--o{ messages : "contains"
    profiles ||--o{ messages : "sends"
    
    profiles ||--o{ posts : "authors"
    interest_groups ||--o{ posts : "contains"
    posts ||--o{ post_likes : "receives_likes"
    profiles ||--o{ post_likes : "likes"
    posts ||--o{ post_comments : "has_comments"
    profiles ||--o{ post_comments : "authors"
    post_comments ||--o{ post_comments : "parent_child"
    
    profiles ||--o{ resources : "uploads"
    interest_groups ||--o{ resources : "contains"
    
    profiles ||--o{ user_activities : "performs"
```

## How to View This Diagram

### Option 1: VS Code with Mermaid Extension
1. Install the "Mermaid Markdown Syntax Highlighting" extension
2. Install the "Markdown Preview Mermaid Support" extension
3. Open this file and use Ctrl+Shift+V to preview

### Option 2: Online Mermaid Editor
1. Copy the mermaid code block above
2. Go to https://mermaid.live/
3. Paste the code to see the interactive diagram

### Option 3: GitHub/GitLab
- Both platforms render Mermaid diagrams automatically in markdown files

## Key Relationships Summary

### Core Entity Relationships:
- **Users (profiles)** are central to all activities
- **Interest Groups** organize community content and activities
- **Group Memberships** link users to groups with roles
- **Discussions** and **Posts** provide content within groups
- **Events** are organized by groups and attended by users
- **Messages** enable private communication between users
- **Resources** are shared within groups
- **User Activities** track all user interactions for analytics

### Important Notes:
- All tables use UUID primary keys for scalability
- Foreign key relationships maintain data integrity
- Many tables include soft delete capabilities through status fields
- Timestamps track creation and modification times
- Arrays and JSONB fields provide flexibility for tags and metadata
