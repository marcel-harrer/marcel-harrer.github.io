-- Fogwick 1985 – Meldungen der Tester (56). Nach schema.sql einspielen. Mehrfach ausführbar.
-- Achtung: fogwick.meldungen (freunde.sql) ist etwas anderes (Spieler melden), darum heißt die Tabelle hier tester_meldungen.
-- Zugangscodes stehen nur als Hash in fogwick.tester, nie hier: insert into fogwick.tester (hash, name, leser) values (fogwick.hash('CODE'), 'Name', false);
create table if not exists fogwick.tester (hash bytea primary key, name text not null check (char_length(name) between 1 and 24), leser boolean not null default false, erstellt timestamptz not null default now());
create table if not exists fogwick.tester_meldungen (
  id bigint generated always as identity primary key, tester text not null, art text not null check (art in ('fehler','frage','gut','idee','bogen','kurz')),
  text text not null check (char_length(text) between 1 and 2000), info jsonb not null default '{}', bild bytea, erledigt boolean not null default false,
  uid uuid not null unique, zeit timestamptz not null default now());
alter table fogwick.tester enable row level security;
alter table fogwick.tester_meldungen enable row level security;
revoke all on fogwick.tester, fogwick.tester_meldungen from public, anon, authenticated;

create or replace function public.fw_meldung(p_code text, p_uid uuid, p_art text, p_text text, p_info jsonb, p_bild text) returns jsonb
language plpgsql volatile security definer set search_path = '' as $$
declare v_name text; l text := fogwick.leitung(); b bytea;
begin
  if l is not null and not fogwick.bremsen('meld:' || l, 60, 3600) then return fogwick.nein('bald'); end if;
  select name into v_name from fogwick.tester where hash = fogwick.hash(coalesce(p_code, ''));
  if v_name is null then return fogwick.nein('code'); end if;
  if p_uid is null or p_text is null or btrim(p_text) = '' or char_length(p_text) > 2000 or p_art is null or p_art not in ('fehler','frage','gut','idee','bogen','kurz') then return fogwick.nein('leer'); end if;
  if p_info is null or jsonb_typeof(p_info) <> 'object' or octet_length(p_info::text) > 4000 then p_info := '{}'; end if;
  if not fogwick.bremsen('meld:alle', 500, 86400) then return fogwick.nein('voll'); end if;
  if p_bild is not null and char_length(p_bild) <= 400000 then begin b := decode(p_bild, 'base64'); exception when others then b := null; end; end if;
  if b is not null and substring(b from 1 for 3) <> '\xffd8ff'::bytea then b := null; end if;   -- nur JPEG
  insert into fogwick.tester_meldungen (tester, art, text, info, bild, uid) values (v_name, p_art, btrim(p_text), p_info, b, p_uid) on conflict (uid) do nothing;
  delete from fogwick.tester_meldungen where zeit < now() - interval '6 months';
  update fogwick.tester_meldungen set bild = null where bild is not null and zeit < now() - interval '3 months';
  return jsonb_build_object('ok', true, 'name', v_name);
end $$;

create or replace function public.fw_meldungen(p_code text, p_id bigint default null, p_fertig boolean default null) returns jsonb
language plpgsql volatile security definer set search_path = '' as $$
declare l text := fogwick.leitung(); r jsonb;
begin
  if l is not null and not fogwick.bremsen('mlies:' || l, 300, 3600) then return fogwick.nein('bald'); end if;
  if not exists (select 1 from fogwick.tester where hash = fogwick.hash(coalesce(p_code, '')) and leser) then return fogwick.nein('code'); end if;
  if p_id is not null and p_fertig is not null then update fogwick.tester_meldungen set erledigt = p_fertig where id = p_id; return jsonb_build_object('ok', true); end if;
  if p_id is not null then select jsonb_build_object('ok', true, 'bild', replace(encode(bild, 'base64'), E'\n', '')) into r from fogwick.tester_meldungen where id = p_id; return coalesce(r, fogwick.nein('leer')); end if;
  select jsonb_build_object('ok', true, 'l', coalesce(jsonb_agg(x order by x.id desc), '[]')) into r from (select id, tester, art, text, info, bild is not null as mitbild, erledigt, zeit from fogwick.tester_meldungen order by id desc limit 200) x;
  return r;
end $$;
revoke all on function public.fw_meldung(text, uuid, text, text, jsonb, text) from public, anon, authenticated, service_role;
revoke all on function public.fw_meldungen(text, bigint, boolean) from public, anon, authenticated, service_role;
grant execute on function public.fw_meldung(text, uuid, text, text, jsonb, text) to anon;
grant execute on function public.fw_meldungen(text, bigint, boolean) to anon;
