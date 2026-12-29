# Data Model

<!-- sdlc:auto:start entities -->
### users

| Field | Type | PK | FK | Nullable |
|---|---|---|---|---|
| id | bigint | True | — | False |
| email | citext | False | — | False |
| password_hash | text | False | — | False |
| role | text | False | — | False |
| plan | text | False | — | False |
| is_active | boolean | False | — | False |
| created_at | timestamptz | False | — | False |

### sessions

| Field | Type | PK | FK | Nullable |
|---|---|---|---|---|
| token | text | True | — | False |
| user_id | bigint | False | users.id | False |
| created_at | timestamptz | False | — | False |
| last_seen_at | timestamptz | False | — | False |
| expires_at | timestamptz | False | — | False |

### tickets

| Field | Type | PK | FK | Nullable |
|---|---|---|---|---|
| id | bigint | True | — | False |
| requester_id | bigint | False | users.id | False |
| subject | text | False | — | False |
| description | text | False | — | False |
| status | text | False | — | False |
| created_at | timestamptz | False | — | False |
| updated_at | timestamptz | False | — | False |

### ticket_messages

| Field | Type | PK | FK | Nullable |
|---|---|---|---|---|
| id | bigint | True | — | False |
| ticket_id | bigint | False | tickets.id | False |
| author_id | bigint | False | users.id | False |
| body | text | False | — | False |
| created_at | timestamptz | False | — | False |

### attachments

| Field | Type | PK | FK | Nullable |
|---|---|---|---|---|
| id | bigint | True | — | False |
| ticket_id | bigint | False | tickets.id | False |
| message_id | bigint | False | ticket_messages.id | True |
| s3_key | text | False | — | False |
| filename | text | False | — | False |
| content_type | text | False | — | False |
| size_bytes | bigint | False | — | False |
| created_at | timestamptz | False | — | False |

### documents

| Field | Type | PK | FK | Nullable |
|---|---|---|---|---|
| id | bigint | True | — | False |
| uploaded_by | bigint | False | users.id | False |
| filename | text | False | — | False |
| s3_key | text | False | — | False |
| content_type | text | False | — | False |
| status | text | False | — | False |
| error_message | text | False | — | True |
| created_at | timestamptz | False | — | False |

### document_chunks

| Field | Type | PK | FK | Nullable |
|---|---|---|---|---|
| id | bigint | True | — | False |
| document_id | bigint | False | documents.id | False |
| chunk_index | integer | False | — | False |
| passage_text | text | False | — | False |
| embedding | vector(384) | False | — | False |

### email_failures

| Field | Type | PK | FK | Nullable |
|---|---|---|---|---|
| id | bigint | True | — | False |
| ticket_id | bigint | False | tickets.id | False |
| message_id | bigint | False | ticket_messages.id | False |
| error | text | False | — | False |
| created_at | timestamptz | False | — | False |
| resolved | boolean | False | — | False |
<!-- sdlc:auto:end entities -->

<!-- sdlc:auto:start relationships -->
| Source | Target | Type |
|---|---|---|
| users | sessions | one-to-many |
| users | tickets | one-to-many |
| tickets | ticket_messages | one-to-many |
| users | ticket_messages | one-to-many |
| tickets | attachments | one-to-many |
| ticket_messages | attachments | one-to-many |
| users | documents | one-to-many |
| documents | document_chunks | one-to-many |
| tickets | email_failures | one-to-many |
<!-- sdlc:auto:end relationships -->

<!-- sdlc:auto:start er-diagram -->
```mermaid
erDiagram
  users {
    bigint id PK
    citext email
    text password_hash
    text role
    text plan
    boolean is_active
    timestamptz created_at
  }
  sessions {
    text token PK
    bigint user_id FK
    timestamptz created_at
    timestamptz last_seen_at
    timestamptz expires_at
  }
  tickets {
    bigint id PK
    bigint requester_id FK
    text subject
    text description
    text status
    timestamptz created_at
    timestamptz updated_at
  }
  ticket_messages {
    bigint id PK
    bigint ticket_id FK
    bigint author_id FK
    text body
    timestamptz created_at
  }
  attachments {
    bigint id PK
    bigint ticket_id FK
    bigint message_id FK
    text s3_key
    text filename
    text content_type
    bigint size_bytes
    timestamptz created_at
  }
  documents {
    bigint id PK
    bigint uploaded_by FK
    text filename
    text s3_key
    text content_type
    text status
    text error_message
    timestamptz created_at
  }
  document_chunks {
    bigint id PK
    bigint document_id FK
    integer chunk_index
    text passage_text
    vector_384_ embedding
  }
  email_failures {
    bigint id PK
    bigint ticket_id FK
    bigint message_id FK
    text error
    timestamptz created_at
    boolean resolved
  }
  users ||--o{ sessions : "one-to-many"
  users ||--o{ tickets : "one-to-many"
  tickets ||--o{ ticket_messages : "one-to-many"
  users ||--o{ ticket_messages : "one-to-many"
  tickets ||--o{ attachments : "one-to-many"
  ticket_messages ||--o{ attachments : "one-to-many"
  users ||--o{ documents : "one-to-many"
  documents ||--o{ document_chunks : "one-to-many"
  tickets ||--o{ email_failures : "one-to-many"
```
<!-- sdlc:auto:end er-diagram -->
