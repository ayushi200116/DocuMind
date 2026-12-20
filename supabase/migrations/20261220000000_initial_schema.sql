create extension if not exists vector with schema extensions;

create table if not exists public.users (
    id uuid primary key default gen_random_uuid(),
    full_name text not null,
    email text not null,
    password_hash text not null,
    role text not null default 'user' check (role in ('user', 'admin')),
    created_at timestamptz not null default now(),
    last_login_at timestamptz
);

create unique index if not exists users_email_lower_idx
    on public.users (lower(email));

create table if not exists public.documents (
    id uuid primary key default gen_random_uuid(),
    owner_id uuid not null references public.users (id) on delete cascade,
    title text not null,
    file_name text not null,
    mime_type text not null,
    status text not null default 'uploaded'
        check (status in ('uploaded', 'processing', 'ready', 'failed')),
    created_at timestamptz not null default now(),
    updated_at timestamptz not null default now(),
    unique (id, owner_id)
);

create table if not exists public.document_chunks (
    id uuid primary key default gen_random_uuid(),
    owner_id uuid not null references public.users (id) on delete cascade,
    document_id uuid not null,
    chunk_index integer not null check (chunk_index >= 0),
    content text not null,
    embedding extensions.vector(384),
    metadata jsonb not null default '{}'::jsonb,
    created_at timestamptz not null default now(),
    unique (document_id, chunk_index),
    foreign key (document_id, owner_id)
        references public.documents (id, owner_id) on delete cascade
);

create table if not exists public.conversations (
    id uuid primary key default gen_random_uuid(),
    owner_id uuid not null references public.users (id) on delete cascade,
    title text not null default 'New conversation',
    created_at timestamptz not null default now(),
    updated_at timestamptz not null default now(),
    unique (id, owner_id)
);

create table if not exists public.messages (
    id uuid primary key default gen_random_uuid(),
    owner_id uuid not null references public.users (id) on delete cascade,
    conversation_id uuid not null,
    role text not null check (role in ('user', 'assistant')),
    content text not null,
    sources jsonb not null default '[]'::jsonb,
    model_parameters jsonb not null default '{}'::jsonb,
    created_at timestamptz not null default now(),
    foreign key (conversation_id, owner_id)
        references public.conversations (id, owner_id) on delete cascade
);

create table if not exists public.feedback (
    id uuid primary key default gen_random_uuid(),
    owner_id uuid not null references public.users (id) on delete cascade,
    message_id uuid not null references public.messages (id) on delete cascade,
    rating smallint not null check (rating between 1 and 5),
    comment text,
    created_at timestamptz not null default now(),
    unique (message_id, owner_id)
);

create index if not exists document_chunks_embedding_idx
    on public.document_chunks using hnsw (embedding extensions.vector_cosine_ops);

create index if not exists documents_owner_created_idx
    on public.documents (owner_id, created_at desc);

create index if not exists document_chunks_owner_document_idx
    on public.document_chunks (owner_id, document_id);

create index if not exists conversations_owner_updated_idx
    on public.conversations (owner_id, updated_at desc);

create index if not exists messages_conversation_created_idx
    on public.messages (conversation_id, created_at);

create or replace function public.match_document_chunks(
    query_embedding extensions.vector(384),
    filter_owner_id uuid,
    match_count integer default 5,
    filter_document_id uuid default null
)
returns table (
    chunk_id uuid,
    document_id uuid,
    chunk_index integer,
    content text,
    metadata jsonb,
    similarity double precision
)
language sql
stable
as $$
    select
        chunks.id,
        chunks.document_id,
        chunks.chunk_index,
        chunks.content,
        chunks.metadata,
        1 - (chunks.embedding <=> query_embedding) as similarity
    from public.document_chunks as chunks
    where chunks.owner_id = filter_owner_id
      and chunks.embedding is not null
      and (filter_document_id is null or chunks.document_id = filter_document_id)
    order by chunks.embedding <=> query_embedding
    limit greatest(1, least(match_count, 50));
$$;