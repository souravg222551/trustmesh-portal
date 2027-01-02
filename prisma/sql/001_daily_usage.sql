-- Run once in Supabase: SQL Editor > New query > paste > Run.
-- It deletes nothing and is safe to run twice.

create table if not exists "DailyUsage" (
  "key"   text    not null,
  "day"   text    not null,
  "count" integer not null default 0,
  primary key ("key", "day")
);

-- Supabase also offers every table through a public web API. TrustMesh does not
-- use that API, so this closes it. The app itself keeps working as before.
alter table "DailyUsage"    enable row level security;
alter table "ImageRegistry" enable row level security;
alter table "Certificate"   enable row level security;
