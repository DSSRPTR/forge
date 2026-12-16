create table if not exists graphics (
  id text primary key,
  owner_sub text not null,
  owner_name text not null,
  quote_id text,
  body text not null,
  author text not null,
  style text not null,
  width integer not null,
  height integer not null,
  watermark boolean not null default true,
  background_kind text not null default 'none',
  background_id text,
  background_b64 text,
  published boolean not null default false,
  created_at timestamptz not null default now()
);

create index if not exists graphics_published_idx on graphics (published, created_at);
create index if not exists graphics_owner_idx on graphics (owner_sub, created_at);

create table if not exists pins (
  owner_sub text not null,
  graphic_id text not null references graphics (id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (owner_sub, graphic_id)
);

create table if not exists quote_favorites (
  owner_sub text not null,
  quote_id text not null,
  created_at timestamptz not null default now(),
  primary key (owner_sub, quote_id)
);
