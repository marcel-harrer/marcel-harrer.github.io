-- Fogwick 1985 – Freunde finden (41-SUCHE). Reihenfolge: schema.sql, freunde.sql, dann diese Datei (danach oder davor meldungen.sql). Mehrfach ausführbar, löscht nichts.
--
-- Gefunden wird nur, wer es selbst eingeschaltet hat (findbar = true). null = noch nie gefragt und damit nicht findbar.
-- Unter 14 (ab14 = false): nie in Treffern, darf nicht suchen und sich nicht findbar schalten. Für sie bleiben Code und Link.
-- Treffer enthalten nur Name, Bild, ein kurzes Zeichen, den eigenen Anfrage-Stand und eine Einmal-Kennung, die nur für den Suchenden und eine Stunde gilt.

begin;

alter table fogwick.profile add column if not exists findbar boolean;
create index if not exists profile_suche on fogwick.profile (lower(name) collate "C", id) where findbar and ab14;

create table if not exists fogwick.treffer (                -- Einmal-Kennung statt Profil-Kennung: außerhalb dieser Suche wertlos
  id   uuid primary key default gen_random_uuid(),
  wer  uuid not null references fogwick.profile on delete cascade,
  wen  uuid not null references fogwick.profile on delete cascade,
  bis  timestamptz not null,
  unique (wer, wen)
);
create index if not exists treffer_wen on fogwick.treffer (wen);
create index if not exists treffer_bis on fogwick.treffer (bis);
alter table fogwick.treffer enable row level security;

-- ---------- Meldungen über Spieler: eigener Tabellenname ----------
-- „meldungen“ hieß hier bis 30.12.2026 auch die Tabelle für gemeldete Spieler. Den Namen braucht meldungen.sql (Tester). Steht unter dem Namen noch die alte
-- Freunde-Tabelle (Spalte „wen“), wird sie nur umbenannt; der Inhalt bleibt.
do $$
begin
  if to_regclass('fogwick.freund_meldungen') is null and exists (select 1 from pg_catalog.pg_attribute where attrelid = to_regclass('fogwick.meldungen') and attname = 'wen' and not attisdropped) then
    alter table fogwick.meldungen rename to freund_meldungen;
  end if;
end $$;
create table if not exists fogwick.freund_meldungen (              -- sieht Marcel im SQL-Editor: select * from fogwick.freund_meldungen order by zeit desc;
  id     bigint generated always as identity primary key,
  von    uuid references fogwick.profile on delete set null,
  wen    uuid not null references fogwick.profile on delete cascade,
  name   text not null,                                     -- Name, wie er bei der Meldung war
  grund  text not null check (grund in ('name', 'stadt', 'nervt')),
  zeit   timestamptz not null default now()
);
create index if not exists freund_meldungen_wen on fogwick.freund_meldungen (wen);
alter table fogwick.freund_meldungen enable row level security;

-- wie in freunde.sql, nur mit dem neuen Tabellennamen
create or replace function fogwick.freunde_aufraeumen() returns void
language sql set search_path = '' as $$
  delete from fogwick.freundschaften where stand <> 'freund' and seit < now() - interval '60 days';
  delete from fogwick.freund_meldungen where zeit < now() - interval '6 months' $$;
create or replace function fogwick.freunde_umzug() returns trigger
language plpgsql set search_path = '' as $$
declare r record; x record;
begin
  if new.profil = old.profil then return null; end if;
  for r in select * from fogwick.freundschaften where von = old.profil or an = old.profil loop
    if r.von = new.profil or r.an = new.profil then delete from fogwick.freundschaften where id = r.id; continue; end if;   -- war mit sich selbst befreundet
    select * into x from fogwick.freundschaften f where least(f.von, f.an) = least(new.profil, case when r.von = old.profil then r.an else r.von end)
      and greatest(f.von, f.an) = greatest(new.profil, case when r.von = old.profil then r.an else r.von end);
    if found then   -- beide kannten dieselbe Person: die Freundschaft gewinnt
      if r.stand = 'freund' and x.stand <> 'freund' then update fogwick.freundschaften set stand = 'freund', weg = false where id = x.id; end if;
      delete from fogwick.freundschaften where id = r.id; continue;
    end if;
    update fogwick.freundschaften set von = case when von = old.profil then new.profil else von end, an = case when an = old.profil then new.profil else an end where id = r.id;
  end loop;
  delete from fogwick.sperren where (wer = old.profil and wen = new.profil) or (wer = new.profil and wen = old.profil);
  insert into fogwick.sperren (wer, wen, seit) select new.profil, wen, seit from fogwick.sperren where wer = old.profil on conflict do nothing;
  insert into fogwick.sperren (wer, wen, seit) select wer, new.profil, seit from fogwick.sperren where wen = old.profil on conflict do nothing;
  delete from fogwick.freundschaften f using fogwick.sperren s where f.stand = 'freund' and ((s.wer = new.profil and s.wen in (f.von, f.an)) or (s.wen = new.profil and s.wer in (f.von, f.an))) and new.profil in (f.von, f.an);
  update fogwick.freund_meldungen set wen = new.profil where wen = old.profil;
  update fogwick.schaustadt set profil = new.profil where profil = old.profil and not exists (select 1 from fogwick.schaustadt where profil = new.profil);
  return null;
end $$;
create or replace function public.fw_freund_melden(p_key text, p_id uuid, p_grund text, p_sperren boolean) returns jsonb
language plpgsql volatile security definer set search_path = '' as $$
declare g fogwick.geraete; v uuid;
begin
  g := fogwick.wer(p_key); if g.id is null then return fogwick.nein('schluessel'); end if;
  if p_grund is null or p_grund not in ('name', 'stadt', 'nervt') then return fogwick.nein('eingabe'); end if;
  select case when von = g.profil then an else von end into v from fogwick.freundschaften where id = p_id and g.profil in (von, an) and (stand = 'freund' or (an = g.profil and stand = 'offen'));
  if v is null then return fogwick.nein('fehlt'); end if;
  if not fogwick.bremsen('meld:' || g.profil, 10, 86400) then return fogwick.nein('bald'); end if;
  if not exists (select 1 from fogwick.freund_meldungen where von = g.profil and wen = v and grund = p_grund and zeit > now() - interval '1 day') then
    delete from fogwick.freund_meldungen where zeit < now() - interval '6 months';                -- so steht es im Datenschutz
    insert into fogwick.freund_meldungen (von, wen, name, grund) select g.profil, v, name, p_grund from fogwick.profile where id = v; end if;
  if p_sperren is true then perform fogwick.sperre(g.profil, p_id); end if;
  return jsonb_build_object('ok', true);
end $$;

-- Zwei Profile werden eines: war das alte unter 14, ist das gemeinsame danach nicht findbar, bis es jemand wieder einschaltet
create or replace function fogwick.suche_umzug() returns trigger
language plpgsql set search_path = '' as $$
begin
  if new.profil <> old.profil and exists (select 1 from fogwick.profile where id = old.profil and not ab14) then
    update fogwick.profile set findbar = false where id = new.profil;
    delete from fogwick.treffer where wen = new.profil;
  end if;
  return null;
end $$;
create or replace trigger suche_umzug after update of profil on fogwick.freundcodes for each row execute function fogwick.suche_umzug();

-- Abgelaufene Einmal-Kennungen weg (gerade von anderen benutzte Zeilen überspringen, damit zwei Suchen sich nie gegenseitig blockieren)
create or replace function fogwick.treffer_putzen() returns void
language sql volatile set search_path = '' as $$
  delete from fogwick.treffer where id in (select id from fogwick.treffer where bis < now() order by id limit 500 for update skip locked) $$;

-- Kurzes Zeichen, damit man zwei gleiche Namen unterscheiden kann (3 Zeichen, fest je Profil, kein Teil des Freundescodes)
create or replace function fogwick.zeichen_von(p_profil uuid) returns text
language sql immutable set search_path = '' as $$
  select string_agg(substr('23456789ABCDEFGHJKLMNPQRSTUVWXYZ', get_byte(h, i) % 32 + 1, 1), '' order by i) from (select sha256(convert_to('zeichen|' || p_profil::text, 'UTF8')) h) x, generate_series(0, 2) i $$;

-- wie in freunde.sql, dazu das Zeichen: so sieht man auch bei Anfragen und Freunden, wer gemeint ist
create or replace function fogwick.karte(p_profil uuid) returns jsonb
language sql stable set search_path = '' as $$ select jsonb_build_object('name', fogwick.zeigname(p), 'bild', p.bild, 'zeichen', fogwick.zeichen_von(p.id)) from fogwick.profile p where p.id = p_profil $$;

-- Eigene Angaben zur Suche. findbar: null = noch nicht gefragt
create or replace function public.fw_ich(p_key text) returns jsonb
language plpgsql volatile security definer set search_path = '' as $$
declare g fogwick.geraete;
begin
  g := fogwick.wer(p_key); if g.id is null then return fogwick.nein('schluessel'); end if;
  if not fogwick.bremsen('ich:' || g.profil, 300, 3600) then return fogwick.nein('bald'); end if;
  perform fogwick.treffer_putzen();                                                                -- läuft bei jedem Menü-Start eines Profils: nichts bleibt liegen
  return (select jsonb_build_object('ok', true, 'zeichen', fogwick.zeichen_von(p.id), 'jung', not p.ab14, 'findbar', case when p.ab14 then p.findbar else false end) from fogwick.profile p where p.id = g.profil);
end $$;

create or replace function public.fw_findbar(p_key text, p_an boolean) returns jsonb
language plpgsql volatile security definer set search_path = '' as $$
declare g fogwick.geraete;
begin
  g := fogwick.wer(p_key); if g.id is null then return fogwick.nein('schluessel'); end if;
  if p_an is null then return fogwick.nein('eingabe'); end if;
  if not fogwick.bremsen('findbar:' || g.profil, 60, 3600) then return fogwick.nein('bald'); end if;
  if p_an and not (select ab14 from fogwick.profile where id = g.profil) then return fogwick.nein('jung'); end if;
  update fogwick.profile set findbar = p_an where id = g.profil;
  if not p_an then delete from fogwick.treffer where wen = g.profil; end if;                       -- schon gezeigte Treffer gelten sofort nicht mehr
  return jsonb_build_object('ok', true, 'findbar', p_an);
end $$;

-- Suche nach Namensanfang, ab 3 Zeichen, höchstens 8 Treffer. „Lena K7Q“ oder „Lena #K7Q“ findet genau eine Lena.
-- Bereichsvergleich statt like: % und _ sind ganz normale Zeichen. Bremse: 40 je Profil und Stunde, 120 je Profil und Tag, 200 je Leitung und Tag.
create or replace function public.fw_suche(p_key text, p_text text) returns jsonb
language plpgsql volatile security definer set search_path = '' as $$
declare g fogwick.geraete; t text := lower(regexp_replace(fogwick.sauber(p_text, 24), '\s+', ' ', 'g')); z text; l text := fogwick.leitung(); n integer; e record; a jsonb := '[]'; v uuid;
begin
  g := fogwick.wer(p_key); if g.id is null then return fogwick.nein('schluessel'); end if;
  if not (select ab14 from fogwick.profile where id = g.profil) then return fogwick.nein('jung'); end if;
  if char_length(t) < 3 then return fogwick.nein('kurz'); end if;
  if not fogwick.bremsen('such:' || g.profil, 40, 3600) or not fogwick.bremsen('sucht:' || g.profil, 120, 86400) or (l is not null and not fogwick.bremsen('suchl:' || l, 200, 86400)) then return fogwick.nein('bald'); end if;
  if t ~ '^.{1,16} ?#[2-9a-z]{3}$' then z := upper(right(t, 3)); t := btrim(left(t, char_length(t) - 4));
  elsif t ~ '^.{1,16} [2-9a-hj-np-z]{3}$' then   -- ohne #: nur, wenn es diese Person wirklich gibt, sonst ist es ein ganz normaler Name
    if exists (select 1 from fogwick.profile p where p.findbar and p.ab14 and lower(p.name) collate "C" = btrim(left(t, char_length(t) - 4)) and fogwick.zeichen_von(p.id) = upper(right(t, 3))) then z := upper(right(t, 3)); t := btrim(left(t, char_length(t) - 4)); end if;
  end if;
  perform fogwick.treffer_putzen();
  n := 0;
  for e in select p.id, p.name from fogwick.profile p
    where p.findbar and p.ab14 and p.id <> g.profil
      and lower(p.name) collate "C" >= t and lower(p.name) collate "C" < t || chr(1114111)            -- = fängt so an; läuft über den Index
      and (z is null or (lower(p.name) collate "C" = t and fogwick.zeichen_von(p.id) = z))             -- mit Zeichen nur der ganze Name: „a #K7Q“ zählt nicht alle mit A auf
      and fogwick.wort_ok(p.name)
      and not exists (select 1 from fogwick.sperren s where (s.wer = g.profil and s.wen = p.id) or (s.wer = p.id and s.wen = g.profil))
    order by lower(p.name) collate "C", p.id limit 9   -- der genaue Name steht so von selbst vorne
  loop
    n := n + 1; exit when n > 8;
    insert into fogwick.treffer as x (wer, wen, bis) values (g.profil, e.id, now() + interval '1 hour') on conflict (wer, wen) do update set bis = excluded.bis returning x.id into v;
    a := a || jsonb_build_array(jsonb_build_object('id', v, 'stand', (select case when f.stand = 'freund' then 'freund' when f.von = g.profil and not f.weg then 'gefragt' when f.von = e.id and f.stand = 'offen' then 'rein' end
      from fogwick.freundschaften f where least(f.von, f.an) = least(g.profil, e.id) and greatest(f.von, f.an) = greatest(g.profil, e.id))) || fogwick.karte(e.id));
  end loop;
  return jsonb_build_object('ok', true, 'treffer', a, 'mehr', n > 8);
end $$;

-- Anfrage an einen Treffer. Läuft durch dieselbe Prüfung wie der Freundescode (fw_freund_neu): 20 offene Anfragen, 50 Freunde, Blockierte merken nichts
create or replace function public.fw_suche_frag(p_key text, p_id uuid) returns jsonb
language plpgsql volatile security definer set search_path = '' as $$
declare g fogwick.geraete; c text;
begin
  g := fogwick.wer(p_key); if g.id is null then return fogwick.nein('schluessel'); end if;
  if not (select ab14 from fogwick.profile where id = g.profil) then return fogwick.nein('jung'); end if;
  select f.code into c from fogwick.treffer t join fogwick.profile p on p.id = t.wen join fogwick.freundcodes f on f.profil = p.id and f.haupt
    where t.id = p_id and t.wer = g.profil and t.bis > now() and p.findbar and p.ab14;
  if c is null then return fogwick.nein('fehlt'); end if;
  if not fogwick.bremsen('sfrag:' || g.profil, 30, 86400) then return fogwick.nein('bald'); end if;
  return public.fw_freund_neu(p_key, c);
end $$;

revoke all on all tables    in schema fogwick from public, anon, authenticated;
revoke all on all functions in schema fogwick from public, anon, authenticated;
do $$
declare f regprocedure;
begin
  for f in select p.oid::regprocedure from pg_catalog.pg_proc p where p.pronamespace = 'public'::regnamespace and p.proname in ('fw_ich', 'fw_findbar', 'fw_suche', 'fw_suche_frag', 'fw_freund_melden')
  loop
    execute format('revoke all on function %s from public, anon, authenticated, service_role', f);
    execute format('grant execute on function %s to anon', f);
  end loop;
end $$;

commit;
notify pgrst, 'reload schema';
