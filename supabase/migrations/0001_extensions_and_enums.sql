-- 0001_extensions_and_enums.sql
create extension if not exists pgcrypto;   -- gen_random_uuid()
create extension if not exists pg_trgm;    -- trigram search
create extension if not exists unaccent;   -- diacritic folding

create type sex as enum ('male','female','unknown');
create type life_status as enum ('living','late','unknown');
create type date_precision as enum ('exact','year','unknown');
create type verification_status as enum ('verified','pending','disputed');
create type marriage_type as enum ('traditional','church','court','unknown');
create type union_status as enum ('active','ended','widowed','unknown');
create type parentage_type as enum ('biological','adopted','fostered');
create type member_role as enum ('child','member','family_head','elder','admin','developer');
