-- Run this in the Neon / Supabase SQL editor. Safe to run again (it also upgrades older installs).
--
-- Caregiver mode: a "user" is the CAREGIVER who chats with the bot on WhatsApp
-- (a son, daughter, grandchild or caretaker). The elderly people they look after
-- are "patients". Visits, prescriptions, medicines and reminders belong to a patient.

create extension if not exists vector;

-- One row per caregiver (identified by their WhatsApp ID).
create table if not exists users (
    id               bigserial primary key,
    wa_id            text unique not null,
    name             text,
    language         text not null default 'en',
    step             text not null default 'language',   -- onboarding step; 'done' when finished
    consent          boolean not null default false,
    family_wa_id     text,                                -- another family member who gets copies
    family_join_code text unique,
    created_at       timestamptz not null default now()
);
alter table users add column if not exists family_language text not null default 'en';
alter table users add column if not exists reminder_times jsonb not null default '{}';  -- e.g. {"morning": "07:30"}
-- A voice note, photo or question waiting for the caregiver to tap "Who is this for?"
alter table users add column if not exists pending jsonb;

-- The elderly family members a caregiver looks after ("Papa", "Mummy", "Dadi").
create table if not exists patients (
    id         bigserial primary key,
    user_id    bigint not null references users(id) on delete cascade,
    name       text not null,
    created_at timestamptz not null default now()
);
create index if not exists patients_user_idx on patients (user_id);

-- WhatsApp can deliver the same webhook more than once. We skip IDs we've already seen.
-- Rows older than 2 days are deleted by the reminders job.
create table if not exists processed_messages (
    message_id text primary key,
    created_at timestamptz not null default now()
);

-- AI-powered requests per caregiver per day (to cap costs).
create table if not exists usage (
    user_id bigint not null references users(id) on delete cascade,
    day     date not null,
    count   int not null default 0,
    primary key (user_id, day)
);

-- One row per doctor visit recording.
create table if not exists visits (
    id           bigserial primary key,
    user_id      bigint not null references users(id) on delete cascade,
    transcript   text not null,
    summary      jsonb not null,
    summary_text text not null,
    created_at   timestamptz not null default now()
);
alter table visits add column if not exists patient_id bigint references patients(id) on delete cascade;

-- The original audio of each visit, so it can be played again.
-- STORAGE_BACKEND=postgres keeps the audio here; =supabase keeps only a storage_key.
create table if not exists recordings (
    visit_id  bigint primary key references visits(id) on delete cascade,
    audio     bytea,
    mime_type text not null
);
alter table recordings alter column audio drop not null;
alter table recordings add column if not exists storage_key text;

-- Small pieces of each visit, with embeddings, for "ask later" questions.
create table if not exists visit_chunks (
    id        bigserial primary key,
    visit_id  bigint not null references visits(id) on delete cascade,
    user_id   bigint not null references users(id) on delete cascade,
    content   text not null,
    embedding vector(1536) not null      -- must match EMBEDDING_DIM
);
alter table visit_chunks add column if not exists patient_id bigint references patients(id) on delete cascade;
create index if not exists visit_chunks_patient_idx on visit_chunks (patient_id);
create index if not exists visit_chunks_embedding_idx
    on visit_chunks using hnsw (embedding vector_cosine_ops);

-- What the AI read from each prescription photo (the photo itself is not stored).
create table if not exists prescriptions (
    id         bigserial primary key,
    user_id    bigint not null references users(id) on delete cascade,
    data       jsonb not null,
    created_at timestamptz not null default now()
);
alter table prescriptions add column if not exists patient_id bigint references patients(id) on delete cascade;

-- Medicines from a visit recording or a prescription.
-- They only get reminders after the caregiver taps "Yes, remind me" (active = true).
create table if not exists medicines (
    id            bigserial primary key,
    user_id       bigint not null references users(id) on delete cascade,
    source        text not null check (source in ('visit', 'prescription')),
    source_id     bigint not null,
    name          text not null,
    dose          text not null default '',
    slots         text[] not null default '{}',   -- morning / afternoon / evening / night
    food          text,                           -- before / after / with
    duration_days int,
    notes         text not null default '',
    active        boolean not null default false,
    start_date    date,
    end_date      date,
    created_at    timestamptz not null default now()
);
alter table medicines add column if not exists patient_id bigint references patients(id) on delete cascade;
create index if not exists medicines_user_idx on medicines (user_id);
create index if not exists medicines_active_idx on medicines (active) where active;

-- One row per reminder sent (per patient, day and time slot).
create table if not exists reminder_log (
    id                 bigserial primary key,
    user_id            bigint not null references users(id) on delete cascade,
    log_date           date not null,
    slot               text not null,
    medicines_text     text not null,
    sent_at            timestamptz,
    taken_at           timestamptz,
    family_notified_at timestamptz
);
alter table reminder_log add column if not exists patient_id bigint references patients(id) on delete cascade;
-- Older installs had one reminder per caregiver per slot; now it's one per patient per slot.
alter table reminder_log drop constraint if exists reminder_log_user_id_log_date_slot_key;
create unique index if not exists reminder_log_patient_slot_idx on reminder_log (patient_id, log_date, slot);
