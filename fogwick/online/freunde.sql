-- Fogwick 1985 – Freunde (40-FREUNDE). Setzt auf online/schema.sql auf: erst schema.sql einspielen, dann diese Datei. Mehrfach ausführbar, löscht nie Daten.
-- Wird diese Datei noch einmal eingespielt, danach immer auch suche.sql (dort stehen neuere Fassungen von karte und fw_freund_melden).
--
-- Gleiche Regeln wie dort: Tabellen im Schema fogwick (nicht über die API sichtbar, RLS an, keine Rechte für anon); Zugriff nur über die fw_-Funktionen
-- in public (security definer, leerer search_path, nur für anon). Antworten {"ok":true,…} oder {"ok":false,"err":"…"}, nie ein Wurf.
-- Wer sieht was?
--   Fremde: nichts. Mit Freundescode: Name und Bild. Freunde: dazu grob „zuletzt da“ und die Schau-Stadt.
--   Nie heraus gehen: Profil-Kennungen, Geräte, Alter, Spielstände, Freundescodes anderer. Nach außen gibt es nur die Kennung der Verbindung (Zeile),
--   und die gilt nur für die zwei Beteiligten.
--   Blockierte und Abgelehnte merken nichts: ihre Anfrage bleibt für sie „offen“, der andere sieht sie nicht.

begin;

-- ---------- Tabellen ----------
create table if not exists fogwick.freundschaften (
  id     uuid primary key default gen_random_uuid(),
  von    uuid not null references fogwick.profile on delete cascade,     -- wer gefragt hat
  an     uuid not null references fogwick.profile on delete cascade,
  stand  text not null default 'offen' check (stand in ('offen', 'nein', 'freund')),   -- nein = abgelehnt, der Fragende sieht weiter „offen“
  weg    boolean not null default false,                                 -- Fragender hat eine abgelehnte Anfrage zurückgezogen (Zeile bleibt als Merker)
  seit   timestamptz not null default now(),
  check (von <> an)
);
create unique index if not exists freundschaften_paar on fogwick.freundschaften (least(von, an), greatest(von, an));   -- je Paar höchstens eine Zeile
create index if not exists freundschaften_von on fogwick.freundschaften (von);
create index if not exists freundschaften_an on fogwick.freundschaften (an);

create table if not exists fogwick.sperren (
  id    uuid primary key default gen_random_uuid(),
  wer   uuid not null references fogwick.profile on delete cascade,
  wen   uuid not null references fogwick.profile on delete cascade,
  seit  timestamptz not null default now(),
  unique (wer, wen), check (wer <> wen)
);
create index if not exists sperren_wen on fogwick.sperren (wen);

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

create table if not exists fogwick.schaustadt (             -- eigener kleiner Schnappschuss, nie der Spielstand. Keine Zeile = Spieler zeigt nichts
  profil   uuid primary key references fogwick.profile on delete cascade,
  stadt    uuid not null references fogwick.staedte on delete cascade,
  dsha     text,
  groesse  integer not null default 0,
  kopf     jsonb,
  zeit     timestamptz,                                     -- null = gewählt, aber noch nichts hochgeladen
  daten    bytea check (daten is null or length(daten) <= 307200)
);
create index if not exists schaustadt_stadt on fogwick.schaustadt (stadt);
alter table fogwick.schaustadt alter column daten set storage external;
alter table fogwick.schaustadt set (autovacuum_vacuum_scale_factor = 0.05, autovacuum_vacuum_threshold = 50,
  toast.autovacuum_vacuum_scale_factor = 0.05, toast.autovacuum_vacuum_threshold = 200);

alter table fogwick.freundschaften enable row level security;
alter table fogwick.sperren        enable row level security;
alter table fogwick.freund_meldungen enable row level security;
alter table fogwick.schaustadt     enable row level security;

-- ---------- innere Helfer ----------
-- Kurze Schimpfwortliste (DE/EN), gleich wie in spiel/js/freunde-spiel.js. Teilwörter nur, wo sie in keinem normalen Namen stecken (Marsch, Ignazio, Niggl).
create or replace function fogwick.wort_ok(p text) returns boolean
language sql immutable set search_path = '' as $$
  with t as (select translate(lower(replace(p, 'ß', 'ss')), '013457@$!äöü', 'oieastasiaou') x)
  select regexp_replace(x, '[^a-z]', '', 'g') !~ '(fick|fotze|hurens|nutte|wichser|schlampe|arschloch|scheiss|missgeburt|schwuchtel|spasti|nigger|nigga|kanake|hitler|siegheil|fuck|bitch|whore|faggot|asshole|penis|vagina|kinderporn|paedoph|padoph|pedoph)'
     and x !~ '(^|[^a-z])(arsch|hure|huren|nazi|nazis|neger|mongo|spast|porno|porn|cunt|slut|rape|rapist|pussy|retard|kkk|vergasen)([^a-z]|$)' from t $$;

-- Name, wie ihn andere sehen: passt er nicht, steht dort ein Name aus Rosies Liste (immer derselbe)
create or replace function fogwick.zeigname(p fogwick.profile) returns text
language sql immutable set search_path = '' as $$
  select case when fogwick.wort_ok(p.name) then p.name else (array['Nebelfuchs', 'Mondeule', 'Waldkauz', 'Laternenkater', 'Moosigel', 'Sternhase', 'Bachotter', 'Tannenmaus', 'Herbstdachs', 'Wolkenschaf'])
    [get_byte(uuid_send(p.id), 0) % 10 + 1] || ' ' || (get_byte(uuid_send(p.id), 1) % 99 + 1) end $$;

create or replace function fogwick.karte(p_profil uuid) returns jsonb
language sql stable set search_path = '' as $$ select jsonb_build_object('name', fogwick.zeigname(p), 'bild', p.bild) from fogwick.profile p where p.id = p_profil $$;

-- 0 = heute, 1 = diese Woche, 2 = diesen Monat, 3 = länger her. Genauer erfährt es niemand
create or replace function fogwick.grob(t timestamptz) returns integer
language sql stable set search_path = '' as $$ select case when t > now() - interval '20 hours' then 0 when t > now() - interval '7 days' then 1 when t > now() - interval '31 days' then 2 else 3 end $$;

create or replace function fogwick.fcode_profil(p_code text) returns uuid
language sql stable set search_path = '' as $$
  select c.profil from fogwick.freundcodes c where c.code = (select case when char_length(x) = 9 and left(x, 3) = 'FOG' then right(x, 6) when char_length(x) = 6 then x end
    from (select upper(regexp_replace(left(coalesce(p_code, ''), 40), '[^A-Za-z0-9]', '', 'g')) x) y) $$;

create or replace function fogwick.freunde_zahl(p uuid) returns integer
language sql stable set search_path = '' as $$ select count(*)::integer from fogwick.freundschaften where stand = 'freund' and (von = p or an = p) $$;

-- Zwei Profile immer in derselben Reihenfolge sperren (keine Verklemmung). false = eines gibt es nicht mehr
create or replace function fogwick.paar(a uuid, b uuid) returns boolean
language plpgsql set search_path = '' as $$
declare n integer;
begin
  perform 1 from fogwick.profile where id in (a, b) order by id for update; get diagnostics n = row_count; return n = 2;
end $$;

-- Aufräumen, noch NICHT geplant: täglich zusammen mit fogwick.aufraeumen() laufen lassen
create or replace function fogwick.freunde_aufraeumen() returns void
language sql set search_path = '' as $$
  delete from fogwick.freundschaften where stand <> 'freund' and seit < now() - interval '60 days';
  delete from fogwick.freund_meldungen where zeit < now() - interval '6 months' $$;

-- Zwei Profile werden eines (fw_verbinden in schema.sql): die Freundescodes ziehen um, damit auch Freunde, Sperren und Schau-Stadt. So bleibt schema.sql unverändert.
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
create or replace trigger freunde_umzug after update of profil on fogwick.freundcodes for each row execute function fogwick.freunde_umzug();

-- ---------- öffentliche Funktionen ----------

-- Alles für das Freunde-Fenster
create or replace function public.fw_freunde(p_key text) returns jsonb
language plpgsql volatile security definer set search_path = '' as $$
declare g fogwick.geraete;
begin
  g := fogwick.wer(p_key); if g.id is null then return fogwick.nein('schluessel'); end if;
  if not fogwick.bremsen('fliste:' || g.profil, 300, 3600) then return fogwick.nein('bald'); end if;
  return jsonb_build_object('ok', true,
    'freunde', (select coalesce(jsonb_agg(jsonb_build_object('id', f.id, 'zuletzt', fogwick.grob(p.gesehen),
        'stadt', case when s.zeit is null then null else jsonb_build_object('day', s.kopf -> 'day', 'pop', s.kopf -> 'pop') end) || fogwick.karte(p.id) order by p.gesehen > now() - interval '7 days' desc, lower(p.name)), '[]')
      from fogwick.freundschaften f join fogwick.profile p on p.id = case when f.von = g.profil then f.an else f.von end left join fogwick.schaustadt s on s.profil = p.id
      where f.stand = 'freund' and g.profil in (f.von, f.an)),
    'rein', (select coalesce(jsonb_agg(jsonb_build_object('id', f.id) || fogwick.karte(f.von) order by f.seit desc), '[]') from fogwick.freundschaften f
      where f.an = g.profil and f.stand = 'offen' and not exists (select 1 from fogwick.sperren s where s.wer = g.profil and s.wen = f.von)),
    'raus', (select coalesce(jsonb_agg(jsonb_build_object('id', f.id) || fogwick.karte(f.an) order by f.seit desc), '[]') from fogwick.freundschaften f where f.von = g.profil and f.stand <> 'freund' and not f.weg),
    'sperren', (select coalesce(jsonb_agg(jsonb_build_object('id', s.id) || fogwick.karte(s.wen) order by s.seit desc), '[]') from fogwick.sperren s where s.wer = g.profil),
    'schau', (select jsonb_build_object('stadt', s.stadt, 'vor', extract(epoch from now() - s.zeit)::integer) from fogwick.schaustadt s where s.profil = g.profil));
end $$;

-- Bremse fürs Nachschlagen: 20 Codes je Profil und Stunde (auch richtige, sonst ließen sich Namen abernten), 30 falsche je Leitung und Tag (höchstens 3 neue Profile am Tag).
-- Es gibt 32^6 = 1,07 Milliarden Codes: bei 10.000 Spielern trifft im Schnitt einer von 107.000 Versuchen.
create or replace function fogwick.fcode_suche(p_profil uuid, p_code text, out err text, out ziel uuid)
language plpgsql set search_path = '' as $$
declare l text := fogwick.leitung();
begin
  if l is not null and fogwick.gezaehlt('fcf:' || l, 86400) >= 30 then err := 'bald'; return; end if;
  if not fogwick.bremsen('fc:' || p_profil, 20, 3600) then err := 'bald'; return; end if;
  ziel := fogwick.fcode_profil(p_code);
  if ziel is null then if l is not null then perform fogwick.bremsen('fcf:' || l, 30, 86400); end if; err := 'fcode';
  elsif ziel = p_profil then err := 'selbst'; end if;
end $$;

-- Wem gehört der Freundescode? Nur Name und Bild
create or replace function public.fw_freund_schau(p_key text, p_code text) returns jsonb
language plpgsql volatile security definer set search_path = '' as $$
declare g fogwick.geraete; x record;
begin
  g := fogwick.wer(p_key); if g.id is null then return fogwick.nein('schluessel'); end if;
  select * into x from fogwick.fcode_suche(g.profil, p_code); if x.err is not null then return fogwick.nein(x.err); end if;
  return jsonb_build_object('ok', true, 'schon', exists (select 1 from fogwick.freundschaften f where f.stand = 'freund' and ((f.von = g.profil and f.an = x.ziel) or (f.von = x.ziel and f.an = g.profil)))) || fogwick.karte(x.ziel);
end $$;

-- Anfrage stellen. Hat der andere mich schon gefragt, sind wir damit Freunde. stand: „gefragt“ oder „freund“
create or replace function public.fw_freund_neu(p_key text, p_code text) returns jsonb
language plpgsql volatile security definer set search_path = '' as $$
declare g fogwick.geraete; x record; f fogwick.freundschaften;
begin
  g := fogwick.wer(p_key); if g.id is null then return fogwick.nein('schluessel'); end if;
  select * into x from fogwick.fcode_suche(g.profil, p_code); if x.err is not null then return fogwick.nein(x.err); end if;
  if not fogwick.paar(g.profil, x.ziel) then return fogwick.nein('nochmal'); end if;
  g := fogwick.wer(p_key); if g.id is null or fogwick.fcode_profil(p_code) is distinct from x.ziel or g.profil = x.ziel then return fogwick.nein('nochmal'); end if;   -- inzwischen zusammengelegt
  if exists (select 1 from fogwick.sperren where wer = g.profil and wen = x.ziel) then return fogwick.nein('gesperrt'); end if;   -- ICH habe gesperrt; das darf ich wissen
  select * into f from fogwick.freundschaften where least(von, an) = least(g.profil, x.ziel) and greatest(von, an) = greatest(g.profil, x.ziel);
  if f.stand = 'freund' then return jsonb_build_object('ok', true, 'stand', 'freund'); end if;
  if fogwick.freunde_zahl(g.profil) >= 50 then return fogwick.nein('fvoll'); end if;
  if f.von = x.ziel and not f.weg and not exists (select 1 from fogwick.sperren where wer = x.ziel and wen = g.profil) then   -- beide wollen (auch wenn ich früher abgelehnt habe)
    if fogwick.freunde_zahl(x.ziel) >= 50 then return fogwick.nein('fvoll2'); end if;
    update fogwick.freundschaften set stand = 'freund', weg = false, seit = now() where id = f.id;
    return jsonb_build_object('ok', true, 'stand', 'freund');
  end if;
  if f.von = g.profil and not f.weg then return jsonb_build_object('ok', true, 'stand', 'gefragt'); end if;
  if (select count(*) from fogwick.freundschaften where von = g.profil and stand <> 'freund' and not weg) >= 20 then return fogwick.nein('anfragen'); end if;
  if (select count(*) from fogwick.freundschaften q where q.an = x.ziel and q.stand = 'offen' and not exists (select 1 from fogwick.sperren s where s.wer = x.ziel and s.wen = q.von)) >= 20 then return fogwick.nein('anfragen2'); end if;
  if f.id is null then insert into fogwick.freundschaften (von, an) values (g.profil, x.ziel);
  elsif f.von = g.profil then   -- schon einmal abgelehnt und zurückgezogen: erst nach 30 Tagen fragt es wirklich wieder
    update fogwick.freundschaften set weg = false, stand = case when seit < now() - interval '30 days' then 'offen' else stand end, seit = case when seit < now() - interval '30 days' then now() else seit end where id = f.id;
  else   -- der andere hatte seine Anfrage zurückgezogen, oder er hat mich blockiert (dann merke ich nichts)
    update fogwick.freundschaften set von = g.profil, an = x.ziel, stand = 'offen', weg = false, seit = now() where id = f.id;
  end if;
  return jsonb_build_object('ok', true, 'stand', 'gefragt');
end $$;

create or replace function public.fw_freund_antwort(p_key text, p_id uuid, p_ja boolean) returns jsonb
language plpgsql volatile security definer set search_path = '' as $$
declare g fogwick.geraete; f fogwick.freundschaften;
begin
  g := fogwick.wer(p_key); if g.id is null then return fogwick.nein('schluessel'); end if;
  select * into f from fogwick.freundschaften where id = p_id and an = g.profil and stand = 'offen'; if not found then return fogwick.nein('fehlt'); end if;
  if not fogwick.paar(f.von, f.an) then return fogwick.nein('fehlt'); end if;
  select * into f from fogwick.freundschaften where id = p_id and an = g.profil and stand = 'offen'; if not found then return fogwick.nein('fehlt'); end if;   -- inzwischen zurückgezogen
  if exists (select 1 from fogwick.sperren where wer = g.profil and wen = f.von) then return fogwick.nein('fehlt'); end if;
  if p_ja is true then
    if fogwick.freunde_zahl(g.profil) >= 50 then return fogwick.nein('fvoll'); end if;
    if fogwick.freunde_zahl(f.von) >= 50 then return fogwick.nein('fvoll2'); end if;
    update fogwick.freundschaften set stand = 'freund', seit = now() where id = p_id;
  else update fogwick.freundschaften set stand = 'nein', seit = now() where id = p_id; end if;
  return jsonb_build_object('ok', true);
end $$;

-- Freund entfernen (beide Seiten) oder eigene Anfrage zurückziehen
create or replace function public.fw_freund_weg(p_key text, p_id uuid) returns jsonb
language plpgsql volatile security definer set search_path = '' as $$
declare g fogwick.geraete;
begin
  g := fogwick.wer(p_key); if g.id is null then return fogwick.nein('schluessel'); end if;
  update fogwick.freundschaften set weg = true where id = p_id and von = g.profil and stand = 'nein';
  if not found then
    delete from fogwick.freundschaften where id = p_id and ((stand = 'freund' and g.profil in (von, an)) or (stand = 'offen' and von = g.profil));
    if not found then return fogwick.nein('fehlt'); end if;
  end if;
  return jsonb_build_object('ok', true);
end $$;

create or replace function fogwick.sperre(p_wer uuid, p_id uuid) returns uuid   -- p_id = Freund oder Anfrage an mich. Antwort: wen es traf
language plpgsql set search_path = '' as $$
declare f fogwick.freundschaften; v uuid;
begin
  select * into f from fogwick.freundschaften where id = p_id and p_wer in (von, an) and (stand = 'freund' or (an = p_wer and stand = 'offen')); if not found then return null; end if;
  v := case when f.von = p_wer then f.an else f.von end; if not fogwick.paar(p_wer, v) then return null; end if;
  insert into fogwick.sperren (wer, wen) values (p_wer, v) on conflict do nothing;
  delete from fogwick.freundschaften where id = p_id and (stand = 'freund' or von = p_wer);   -- seine offene Anfrage bleibt für ihn stehen
  return v;
end $$;

create or replace function public.fw_freund_sperren(p_key text, p_id uuid) returns jsonb
language plpgsql volatile security definer set search_path = '' as $$
declare g fogwick.geraete;
begin
  g := fogwick.wer(p_key); if g.id is null then return fogwick.nein('schluessel'); end if;
  if (select count(*) from fogwick.sperren where wer = g.profil) >= 200 then return fogwick.nein('viele'); end if;
  if fogwick.sperre(g.profil, p_id) is null then return fogwick.nein('fehlt'); end if;
  return jsonb_build_object('ok', true);
end $$;

create or replace function public.fw_freund_frei(p_key text, p_id uuid) returns jsonb   -- p_id = Kennung der Sperre
language plpgsql volatile security definer set search_path = '' as $$
declare g fogwick.geraete;
begin
  g := fogwick.wer(p_key); if g.id is null then return fogwick.nein('schluessel'); end if;
  delete from fogwick.sperren where id = p_id and wer = g.profil; if not found then return fogwick.nein('fehlt'); end if;
  return jsonb_build_object('ok', true);
end $$;

-- Melden (feste Gründe, kein freier Text), auf Wunsch gleich blockieren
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

-- Welche Stadt dürfen Freunde ansehen? null = keine: der Schnappschuss ist dann sofort weg
create or replace function public.fw_schau_wahl(p_key text, p_stadt uuid) returns jsonb
language plpgsql volatile security definer set search_path = '' as $$
declare g fogwick.geraete;
begin
  g := fogwick.wer(p_key); if g.id is null then return fogwick.nein('schluessel'); end if;
  if p_stadt is null then delete from fogwick.schaustadt where profil = g.profil; return jsonb_build_object('ok', true); end if;
  if not exists (select 1 from fogwick.staedte where id = p_stadt and profil = g.profil and sorte = 'stadt') then return fogwick.nein('stadt'); end if;
  insert into fogwick.schaustadt as s (profil, stadt) values (g.profil, p_stadt)
    on conflict (profil) do update set stadt = excluded.stadt, daten = null, dsha = null, groesse = 0, kopf = null, zeit = null where s.stadt <> excluded.stadt;
  return jsonb_build_object('ok', true);
end $$;

-- Schnappschuss hochladen: nur die gewählte Stadt, höchstens 300 KB, höchstens alle 30 Minuten (nach einer neuen Wahl sofort, höchstens 6 Mal je Stunde).
-- Alle zusammen höchstens 50 MB (die Datenbank hat gratis 500, davon nehmen die Spielstände bis zu 370).
create or replace function public.fw_schau_hoch(p_key text, p_stadt uuid, p_dsha text, p_kopf jsonb, p_daten text) returns jsonb
language plpgsql volatile security definer set search_path = '' as $$
declare g fogwick.geraete; s fogwick.schaustadt; d bytea; v_rest integer;
begin
  g := fogwick.wer(p_key); if g.id is null then return fogwick.nein('schluessel'); end if;
  if p_stadt is null or p_dsha is null or p_dsha !~ '^[0-9a-f]{64}$' or p_kopf is null or jsonb_typeof(p_kopf) <> 'object' or p_daten is null then return fogwick.nein('eingabe'); end if;
  if char_length(p_daten) > 409600 then return fogwick.nein('gross'); end if;                     -- 300 KB als Base64
  select * into s from fogwick.schaustadt where profil = g.profil for update;
  if not found then return fogwick.nein('aus'); end if;
  if s.stadt <> p_stadt then return fogwick.nein('andere', jsonb_build_object('stadt', s.stadt)); end if;
  v_rest := 1800 - extract(epoch from now() - s.zeit)::integer;
  if v_rest > 0 then return fogwick.nein('bald', jsonb_build_object('warte', v_rest)); end if;
  if not fogwick.bremsen('schau:' || g.profil, 6, 3600) then return fogwick.nein('bald', jsonb_build_object('warte', 1800)); end if;
  begin d := decode(p_daten, 'base64'); exception when others then return fogwick.nein('daten'); end;
  if length(d) < 40 or encode(sha256(d), 'hex') <> p_dsha then return fogwick.nein('daten'); end if;
  if (select coalesce(sum(groesse), 0) from fogwick.schaustadt where profil <> g.profil) + length(d) > 50 * 1048576 then return fogwick.nein('voll', jsonb_build_object('warte', 21600)); end if;
  update fogwick.schaustadt set daten = d, dsha = p_dsha, groesse = length(d), zeit = now(),
    kopf = jsonb_build_object('day', fogwick.zahl(p_kopf, 'day', 9999999), 'pop', fogwick.zahl(p_kopf, 'pop', 999999), 'v', fogwick.zahl(p_kopf, 'v', 9999), 'bau', fogwick.zahl(p_kopf, 'bau', 99999999)) where profil = g.profil;
  return jsonb_build_object('ok', true);
end $$;

-- Schau-Stadt eines Freundes holen
create or replace function public.fw_besuch(p_key text, p_id uuid) returns jsonb
language plpgsql volatile security definer set search_path = '' as $$
declare g fogwick.geraete; v uuid; s fogwick.schaustadt;
begin
  g := fogwick.wer(p_key); if g.id is null then return fogwick.nein('schluessel'); end if;
  if not fogwick.bremsen('besuch:' || g.profil, 40, 3600) then return fogwick.nein('bald'); end if;
  select case when von = g.profil then an else von end into v from fogwick.freundschaften where id = p_id and stand = 'freund' and g.profil in (von, an);
  if v is null then return fogwick.nein('fehlt'); end if;
  select * into s from fogwick.schaustadt where profil = v and zeit is not null; if not found then return fogwick.nein('keine'); end if;
  return jsonb_build_object('ok', true, 'kopf', s.kopf, 'dsha', s.dsha, 'daten', replace(encode(s.daten, 'base64'), E'\n', '')) || fogwick.karte(v);
end $$;

-- ---------- Rechte ----------
revoke all on all tables    in schema fogwick from public, anon, authenticated;
revoke all on all functions in schema fogwick from public, anon, authenticated;
do $$
declare f regprocedure;
begin
  for f in select p.oid::regprocedure from pg_catalog.pg_proc p where p.pronamespace = 'public'::regnamespace
    and p.proname in ('fw_freunde', 'fw_freund_schau', 'fw_freund_neu', 'fw_freund_antwort', 'fw_freund_weg', 'fw_freund_sperren', 'fw_freund_frei', 'fw_freund_melden', 'fw_schau_wahl', 'fw_schau_hoch', 'fw_besuch')
  loop
    execute format('revoke all on function %s from public, anon, authenticated, service_role', f);
    execute format('grant execute on function %s to anon', f);
  end loop;
end $$;

commit;
notify pgrst, 'reload schema';
