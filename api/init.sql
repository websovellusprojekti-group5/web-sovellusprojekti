-- Database is automatically created from POSTGRES_DB environment variable
-- No need to create database manually since PostgreSQL container handles this

create table users ( 
id serial primary key,
username varchar(50) unique not null,
email varchar(100) unique not null,
password_hash varchar(200) not null,
created_at timestamp not null default current_timestamp,
token_version integer NOT NULL DEFAULT 0
);

create table movies (
id serial primary key,
tmdb_id int unique not null,
title varchar(100) not null,
overview text,
release_date date,
poster_path varchar(200)
);

create table reviews (
id serial primary key,
user_id int not null references users(id) on delete cascade,
movie_id int not null references movies(id) on delete cascade,
rating int not null check (rating >= 1 and rating<= 5),
comment text,
created_at timestamp not null default current_timestamp
);

create table groups (
id serial primary key,
is_public boolean not null default false,
name varchar(50) not null,
description text,
created_at timestamp not null default current_timestamp
);

create unique index groups_name_unique
on groups (lower(btrim(name)));

create table group_members(
group_id int not null references groups(id) on delete cascade,
user_id int not null references users(id) on delete cascade,
role varchar(20) not null default 'member'
    check (role in ('owner', 'member')),
request_status varchar(20) not null default 'pending'
    check (request_status in ('pending', 'accepted', 'rejected')),
joined_at timestamp,
primary key (group_id, user_id)

);

ALTER TABLE group_members
ADD COLUMN IF NOT EXISTS joined_at timestamp;

create table lists (
id serial primary key,
user_id int references users(id) on delete cascade,
group_id int references groups(id) on delete cascade,
name varchar(100) not null,
is_public boolean not null default false,
list_token varchar(100) unique,
check ((user_id is not null and group_id is null) or (user_id is null and group_id is not null))
);

ALTER TABLE lists
ALTER COLUMN is_public SET DEFAULT false;

create table list_movies (
list_id int not null references lists(id) on delete cascade,
movie_id int not null references movies(id) on delete cascade,
primary key (list_id, movie_id)
);

create table group_threads (
id serial primary key,
group_id int not null references groups(id) on delete cascade,
movie_id int not null references movies(id) on delete cascade,
created_at timestamp not null default current_timestamp,
unique (group_id, movie_id),
unique (group_id, id)
);

create table group_chat(
id serial primary key,
group_id int not null references groups(id) on delete cascade,
user_id int not null references users(id) on delete cascade,
thread_id int,
message text not null,
sent_time timestamp not null default current_timestamp,
constraint group_chat_thread_fk
    foreign key (group_id, thread_id)
    references group_threads (group_id, id) on delete cascade
);

create index group_chat_thread_history_idx
    on group_chat (group_id, thread_id, id);

create table if not exists public.group_recommendations (
    id serial primary key,
    group_id integer not null
        references public.groups(id) on delete cascade,
    user_id integer not null
        references public.users(id) on delete cascade,
    movie_id integer not null
        references public.movies(id) on delete cascade,
    comment text not null default ''
        check (char_length(comment) <= 2000),
    created_at timestamptz not null default now(),
    unique (group_id, user_id, movie_id)
);

create table cinema_info(
id serial primary key,
movie_id int not null references movies(id) on delete cascade,
cinema_name varchar(50) not null,
movie_time timestamp not null,
location varchar(50) not null
);

CREATE TABLE group_recommendations (
    id serial PRIMARY KEY,
    group_id integer NOT NULL REFERENCES groups(id) ON DELETE CASCADE,
    user_id integer NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    movie_id integer NOT NULL REFERENCES movies(id) ON DELETE CASCADE,
    comment text NOT NULL DEFAULT '',
    created_at timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP,
    UNIQUE (group_id, user_id, movie_id)
);