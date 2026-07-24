-- 0004_member_and_audit.sql
create table member (
  id uuid primary key default gen_random_uuid(),
  person_id uuid references person(id),
  role member_role not null default 'member',
  is_verified boolean not null default false,
  phone text,
  created_at timestamptz not null default now()
);
alter table person add constraint person_created_by_fk
  foreign key (created_by) references member(id);

create table audit_log (
  id bigint generated always as identity primary key,
  actor_member_id uuid references member(id),
  action text not null,
  entity_type text not null,
  entity_id uuid,
  before jsonb,
  after jsonb,
  data_source text,
  created_at timestamptz not null default now()
);

-- SECURITY DEFINER so the trigger can write the log even under RLS (added in 0008).
create or replace function audit_row() returns trigger
  language plpgsql security definer set search_path = public as $$
declare
  aid uuid;
  eid uuid;
begin
  begin aid := current_setting('app.actor_member_id', true)::uuid; exception when others then aid := null; end;
  if tg_op = 'DELETE' then eid := old.id; else eid := new.id; end if;
  insert into audit_log(actor_member_id, action, entity_type, entity_id, before, after)
  values (aid, tg_op, tg_table_name, eid,
          case when tg_op in ('UPDATE','DELETE') then to_jsonb(old) end,
          case when tg_op in ('INSERT','UPDATE') then to_jsonb(new) end);
  if tg_op = 'DELETE' then return old; else return new; end if;
end $$;

create trigger audit_person after insert or update or delete on person
  for each row execute function audit_row();
create trigger audit_union after insert or update or delete on marital_union
  for each row execute function audit_row();
create trigger audit_house after insert or update or delete on house
  for each row execute function audit_row();
create trigger audit_parent_child after insert or update or delete on parent_child
  for each row execute function audit_row();

-- Append-only: silently ignore any update/delete, even from the table owner.
-- The audit trail is the record of who changed the family's history; it must
-- not be editable by anyone, including an administrator.
create rule audit_log_no_update as on update to audit_log do instead nothing;
create rule audit_log_no_delete as on delete to audit_log do instead nothing;
