-- Fogwick 1985 – Online-Profil und Städte-Abgleich (38-ONLINE)
-- Einspielen: ganze Datei im SQL-Editor als „postgres“ ausführen. Mehrfach ausführbar, löscht nie Daten.
--
-- Aufbau
--   Schema fogwick  = Tabellen + innere Helfer. Nicht über die API sichtbar, RLS an, keine Regeln, keine Rechte für anon.
--   Schema public   = nur die Funktionen fw_…, security definer, fester leerer search_path, ausführbar nur für anon.
-- Alle fw_-Funktionen antworten mit {"ok":true,…} oder {"ok":false,"err":"…"}. Fehler werden NICHT geworfen, weil ein Wurf
-- auch die Zähler der Bremsen zurückrollen würde.
-- Anmeldung: jedes Gerät hat einen eigenen Zufalls-Schlüssel (160 Bit). Hier liegt nur der SHA-256 davon.
-- Gespeichert wird KEINE E-Mail, KEINE IP, KEIN Gerätemodell (nur „handy“, „tablet“ oder „pc“).

begin;

create schema if not exists fogwick;
revoke all on schema fogwick from public, anon, authenticated;

-- ---------- Tabellen ----------
create table if not exists fogwick.profile (
  id        uuid primary key default gen_random_uuid(),
  name      text not null check (char_length(name) between 1 and 16),
  bild      smallint not null default 0 check (bild between 0 and 99),   -- Nummer eines gezeichneten Porträts im Spiel, keine Uploads
  ab14      boolean not null,
  sicher    bytea unique,                                   -- SHA-256 des Sicherungsschlüssels
  erstellt  timestamptz not null default now(),
  gesehen   timestamptz not null default now()
);
create table if not exists fogwick.geraete (
  id          uuid primary key default gen_random_uuid(),
  profil      uuid not null references fogwick.profile on delete cascade,
  schluessel  bytea not null unique,                        -- SHA-256 des Geräte-Schlüssels
  art         text not null check (art in ('handy', 'tablet', 'pc')),
  erstellt    timestamptz not null default now(),
  gesehen     timestamptz not null default now()
);
create index if not exists geraete_profil on fogwick.geraete (profil);

-- Öffentlicher Freundescode (Anzeige: FOG-7K2M-9Q, hier nur die 6 Zeichen). NUR zum Hinzufügen: öffnet keine Stadt, verbindet kein Gerät, steht mit
-- Geräte-Schlüssel und Kurzcode in keinem Zusammenhang. Eigene Tabelle, damit nach dem Zusammenlegen zweier Profile beide Codes zum selben Profil führen.
create table if not exists fogwick.freundcodes (
  code      text primary key check (code ~ '^[2-9A-HJ-NP-Z]{6}$'),
  profil    uuid not null references fogwick.profile on delete cascade,
  haupt     boolean not null default true,                  -- der Code, den das Spiel anzeigt
  erstellt  timestamptz not null default now()
);
create unique index if not exists freundcodes_haupt on fogwick.freundcodes (profil) where haupt;
create index if not exists freundcodes_profil on fogwick.freundcodes (profil);
-- SPÄTER (Etappe 2, noch nicht gebaut) kommen nur neue Tabellen dazu, an den bestehenden ändert sich nichts:
--   freundschaften (von, an → profile, stand: offen/angenommen/blockiert, seit; Schlüssel (von, an)). Beim Zusammenlegen in fw_verbinden mit umhängen.
--   schaustadt     (profil → profile, stadt → staedte, eigenes kleines Schaubild + Kurzdaten, zeit). Nie den Spielstand aus „fassungen“ herausgeben:
--                  der gehört nur den eigenen Geräten.
--   Freunde sehen dann höchstens name, bild und schaustadt, nie Geräte, Alter-Antwort oder Kennungen.

create table if not exists fogwick.staedte (
  id        uuid primary key,                               -- feste Kennung, vom Spiel vergeben
  profil    uuid not null references fogwick.profile on delete cascade,
  name      text not null check (char_length(name) between 1 and 20),
  farbe     smallint not null check (farbe between 0 and 9),
  sorte     text not null check (sorte in ('stadt', 'kreativ')),
  archiv    boolean not null default false,                 -- true = aufgehobene Kopie, wird nirgends von selbst geladen
  version   integer not null,                               -- aktuelle Fassung
  erstellt  timestamptz not null default now()
);
create index if not exists staedte_profil on fogwick.staedte (profil);

create table if not exists fogwick.fassungen (
  stadt    uuid not null references fogwick.staedte on delete cascade,
  version  integer not null,
  sha      text not null,                                   -- SHA-256 des Spielstands, wie er auf dem Gerät liegt
  dsha     text not null,                                   -- SHA-256 der gepackten Daten (hier nachgerechnet)
  groesse  integer not null,
  kopf     jsonb not null,                                  -- Tag, Einwohner, Kapitel, Format- und Spielversion (nur Zahlen)
  geraet   uuid,
  art      text not null,
  zeit     timestamptz not null default now(),
  daten    bytea not null,
  primary key (stadt, version)
);
alter table fogwick.fassungen alter column daten set storage external;   -- ist schon gepackt, nicht nochmal versuchen
alter table fogwick.fassungen set (autovacuum_vacuum_scale_factor = 0.05, autovacuum_vacuum_threshold = 50,
  toast.autovacuum_vacuum_scale_factor = 0.05, toast.autovacuum_vacuum_threshold = 200);

create table if not exists fogwick.geloescht (              -- endgültig gelöschte Kennungen: kein Gerät lädt sie versehentlich wieder hoch
  id      uuid primary key,
  profil  uuid not null references fogwick.profile on delete cascade,
  zeit    timestamptz not null default now()
);
create index if not exists geloescht_profil on fogwick.geloescht (profil);

create table if not exists fogwick.codes (
  hash    bytea primary key,
  profil  uuid not null unique references fogwick.profile on delete cascade,   -- je Profil höchstens ein Code
  bis     timestamptz not null
);
create table if not exists fogwick.bremse (
  topf     text not null,
  fenster  timestamptz not null,
  n        integer not null,
  primary key (topf, fenster)
);
create table if not exists fogwick.salz (tag date primary key, wert uuid not null default gen_random_uuid());

alter table fogwick.profile   enable row level security;
alter table fogwick.geraete   enable row level security;
alter table fogwick.freundcodes enable row level security;
alter table fogwick.staedte   enable row level security;
alter table fogwick.fassungen enable row level security;
alter table fogwick.geloescht enable row level security;
alter table fogwick.codes     enable row level security;
alter table fogwick.bremse    enable row level security;
alter table fogwick.salz      enable row level security;

-- ---------- innere Helfer (nicht über die API erreichbar) ----------
create or replace function fogwick.nein(p_err text, p_mehr jsonb default '{}') returns jsonb
language sql immutable set search_path = '' as $$ select jsonb_build_object('ok', false, 'err', p_err) || p_mehr $$;

create or replace function fogwick.hash(p text) returns bytea
language sql immutable set search_path = '' as $$ select sha256(convert_to(p, 'UTF8')) $$;

-- Zahl aus fremdem JSON: nur ganze Zahlen in Grenzen, sonst 0
create or replace function fogwick.zahl(j jsonb, k text, p_max integer) returns integer
language sql immutable set search_path = '' as $$
  select case when jsonb_typeof(j -> k) = 'number' and (j ->> k) ~ '^[0-9]{1,9}$' then least((j ->> k)::integer, p_max) else 0 end $$;

-- Text ohne Steuerzeichen und Richtungs-/Nullbreiten-Tricks
create or replace function fogwick.sauber(p text, p_max integer) returns text
language sql immutable set search_path = '' as $$
  select btrim(left(btrim(regexp_replace(coalesce(p, ''), '[\u0001-\u001f\u007f-\u009f\u200b-\u200f\u2028-\u202e\u2060-\u2069\ufeff]', '', 'g')), p_max)) $$;

-- Zähler je Zeitfenster. true = noch erlaubt (und gezählt)
create or replace function fogwick.bremsen(p_topf text, p_max integer, p_sek integer) returns boolean
language plpgsql set search_path = '' as $$
declare v_n integer;
begin
  insert into fogwick.bremse as b (topf, fenster, n)
    values (p_topf, to_timestamp(floor(extract(epoch from now()) / p_sek) * p_sek), 1)
    on conflict (topf, fenster) do update set n = b.n + 1 returning n into v_n;
  return v_n <= p_max;
end $$;
create or replace function fogwick.gezaehlt(p_topf text, p_sek integer) returns integer
language sql stable set search_path = '' as $$
  select coalesce((select n from fogwick.bremse where topf = p_topf and fenster = to_timestamp(floor(extract(epoch from now()) / p_sek) * p_sek)), 0) $$;

-- Kurzzeit-Kennung der Leitung: gesalzener Hash, das Salz wechselt täglich und wird danach gelöscht. Die Adresse selbst wird nie gespeichert.
create or replace function fogwick.leitung() returns text
language plpgsql set search_path = '' as $$
declare h jsonb; ip text; w uuid;
begin
  begin h := nullif(current_setting('request.headers', true), '')::jsonb; exception when others then h := null; end;
  ip := btrim(coalesce(h ->> 'cf-connecting-ip', split_part(h ->> 'x-forwarded-for', ',', 1), ''));
  if ip = '' then return null; end if;
  begin   -- IPv6: ein Anschluss hat ein ganzes /64
    if family(ip::inet) = 6 then ip := host(network(set_masklen(ip::inet, 64))); end if;
  exception when others then ip := left(ip, 60); end;
  insert into fogwick.salz (tag) values (current_date) on conflict (tag) do nothing;
  select wert into w from fogwick.salz where tag = current_date;
  return left(encode(sha256(convert_to(w::text || '|' || ip, 'UTF8')), 'hex'), 24);
end $$;

-- n Zufalls-Zeichen ohne verwechselbare (kein 0/O, 1/I). Quelle: gen_random_uuid (kryptografisch), Bytes 6 und 8 tragen feste Bits und bleiben weg
create or replace function fogwick.zeichen(p_n integer) returns text
language plpgsql volatile set search_path = '' as $$
declare b bytea := uuid_send(gen_random_uuid()); c text := ''; i integer;
begin
  foreach i in array array[0, 1, 2, 3, 4, 5, 10, 11] loop
    c := c || substr('23456789ABCDEFGHJKLMNPQRSTUVWXYZ', (get_byte(b, i) % 32) + 1, 1); end loop;
  return left(c, p_n);
end $$;
create or replace function fogwick.freundcode_neu(p_profil uuid) returns void
language plpgsql volatile set search_path = '' as $$
begin
  for i in 1..20 loop
    insert into fogwick.freundcodes (code, profil) values (fogwick.zeichen(6), p_profil) on conflict (code) do nothing;
    if found then return; end if;
  end loop;
  raise exception 'kein freier Freundescode';
end $$;

-- Gerät zum Schlüssel (null = unbekannt)
create or replace function fogwick.wer(p_key text) returns fogwick.geraete
language sql stable set search_path = '' as $$
  select g from fogwick.geraete g where char_length(p_key) between 32 and 64 and g.schluessel = fogwick.hash(p_key) $$;

-- Kurzcode (8 Zeichen) oder Sicherungsschlüssel (32 Zeichen) → Profil
create or replace function fogwick.code_profil(p_code text) returns uuid
language plpgsql stable set search_path = '' as $$
declare c text := upper(regexp_replace(left(coalesce(p_code, ''), 80), '[^A-Za-z0-9]', '', 'g')); r uuid;
begin
  if char_length(c) = 8 then select profil into r from fogwick.codes where hash = fogwick.hash(c) and bis > now();
  elsif char_length(c) = 32 then select id into r from fogwick.profile where sicher = fogwick.hash(c); end if;
  return r;
end $$;

-- Bremse gegen Durchprobieren: 10 Fehlversuche je Leitung und 10 Minuten, 3000 insgesamt je Stunde (bei 32^8 Codes)
create or replace function fogwick.raten_zu(p_leitung text) returns boolean
language sql stable set search_path = '' as $$
  select fogwick.gezaehlt('rat:alle', 3600) >= 3000 or (p_leitung is not null and fogwick.gezaehlt('rat:' || p_leitung, 600) >= 10) $$;
create or replace function fogwick.raten_fehl(p_leitung text) returns void
language plpgsql set search_path = '' as $$
begin
  perform fogwick.bremsen('rat:alle', 3000, 3600);
  if p_leitung is not null then perform fogwick.bremsen('rat:' || p_leitung, 10, 600); end if;
end $$;

-- Aufräumen: Profile, die 24 Monate niemand benutzt hat, und Kurzzeit-Daten. Noch NICHT geplant. Später z. B.:
--   select cron.schedule('fogwick-aufraeumen', '17 3 * * *', 'select fogwick.aufraeumen()');
create or replace function fogwick.aufraeumen() returns jsonb
language plpgsql set search_path = '' as $$
declare n integer;
begin
  delete from fogwick.profile where gesehen < now() - interval '24 months'; get diagnostics n = row_count;
  delete from fogwick.codes where bis < now();
  delete from fogwick.bremse where fenster < now() - interval '1 day';
  delete from fogwick.salz where tag < current_date;
  return jsonb_build_object('profile', n);
end $$;

-- ---------- öffentliche Funktionen ----------

-- Profil anlegen. Der Schlüssel kommt vom Gerät: geht die Antwort verloren, liefert derselbe Aufruf dasselbe Profil.
create or replace function public.fw_profil_neu(p_key text, p_name text, p_bild integer, p_ab14 boolean, p_art text) returns jsonb
language plpgsql volatile security definer set search_path = '' as $$
declare g fogwick.geraete; v_name text := fogwick.sauber(p_name, 16); v_id uuid; l text;
begin
  if p_key is null or p_key !~ '^[0-9A-Z]{32}$' or v_name = '' or p_bild is null or p_bild not between 0 and 99 or p_ab14 is null or p_art is null or p_art not in ('handy', 'tablet', 'pc') then return fogwick.nein('eingabe'); end if;
  if not p_ab14 and v_name !~ '^(Nebelfuchs|Mondeule|Waldkauz|Laternenkater|Moosigel|Sternhase|Bachotter|Tannenmaus|Herbstdachs|Wolkenschaf|Fog Fox|Moon Owl|Wood Owl|Lantern Cat|Moss Hedgehog|Star Hare|Brook Otter|Pine Mouse|Autumn Badger|Cloud Sheep) [1-9][0-9]?$' then return fogwick.nein('name'); end if;
  g := fogwick.wer(p_key);
  if g.id is not null then return jsonb_build_object('ok', true, 'name', (select name from fogwick.profile where id = g.profil)); end if;
  l := fogwick.leitung();
  if not fogwick.bremsen('neu:alle', 300, 3600) or (l is not null and (not fogwick.bremsen('neu:' || l, 5, 3600) or not fogwick.bremsen('neut:' || l, 15, 86400))) then return fogwick.nein('bald'); end if;
  delete from fogwick.bremse where fenster < now() - interval '1 day'; delete from fogwick.salz where tag < current_date; delete from fogwick.codes where bis < now();
  insert into fogwick.profile (name, bild, ab14) values (v_name, p_bild, p_ab14) returning id into v_id;
  perform fogwick.freundcode_neu(v_id);
  insert into fogwick.geraete (profil, schluessel, art) values (v_id, fogwick.hash(p_key), p_art);
  return jsonb_build_object('ok', true, 'name', v_name);
exception when unique_violation then return fogwick.nein('nochmal');
end $$;

-- Übersicht: Geräte und Städte ohne die Stadt-Daten
create or replace function public.fw_stand(p_key text) returns jsonb
language plpgsql volatile security definer set search_path = '' as $$
declare g fogwick.geraete; p fogwick.profile;
begin
  g := fogwick.wer(p_key); if g.id is null then return fogwick.nein('schluessel'); end if;
  if not fogwick.bremsen('stand:' || g.id, 300, 3600) then return fogwick.nein('bald'); end if;
  update fogwick.profile set gesehen = now() where id = g.profil and gesehen < now() - interval '1 hour';
  update fogwick.geraete set gesehen = now() where id = g.id and gesehen < now() - interval '1 hour';
  select * into p from fogwick.profile where id = g.profil;
  return jsonb_build_object('ok', true, 'name', p.name, 'bild', p.bild, 'freundcode', (select c.code from fogwick.freundcodes c where c.profil = g.profil and c.haupt), 'sicher', p.sicher is not null,
    'geraete', (select coalesce(jsonb_agg(jsonb_build_object('id', d.id, 'art', d.art, 'ich', d.id = g.id, 'vor', extract(epoch from now() - d.gesehen)::integer) order by d.erstellt), '[]') from fogwick.geraete d where d.profil = g.profil),
    'weg', (select coalesce(jsonb_agg(w.id), '[]') from fogwick.geloescht w where w.profil = g.profil),
    'staedte', (select coalesce(jsonb_agg(jsonb_build_object('id', s.id, 'name', s.name, 'farbe', s.farbe, 'sorte', s.sorte, 'archiv', s.archiv, 'version', s.version,
        'sha', f.sha, 'kopf', f.kopf, 'art', f.art, 'ich', f.geraet is not distinct from g.id, 'vor', extract(epoch from now() - f.zeit)::integer,
        'alt', (select coalesce(jsonb_agg(jsonb_build_object('version', a.version, 'kopf', a.kopf, 'art', a.art, 'vor', extract(epoch from now() - a.zeit)::integer) order by a.version desc), '[]') from fogwick.fassungen a where a.stadt = s.id and a.version < s.version)
      ) order by f.zeit desc), '[]') from fogwick.staedte s join fogwick.fassungen f on f.stadt = s.id and f.version = s.version where s.profil = g.profil));
end $$;

-- Stadt sichern.
--   p_basis   = Fassung, auf der dieses Gerät aufbaut (0 = neu)
--   p_bekannt = Prüfsummen eigener Versuche ohne Antwort: ist die aktuelle Fassung eine davon, war es unser eigener abgerissener Versuch
--   p_trotz   = vom Spieler gesehene fremde Fassung, die zur Kopie werden soll; nur gültig, wenn sie noch die aktuelle ist
create or replace function public.fw_hoch(p_key text, p_id uuid, p_name text, p_farbe integer, p_sorte text, p_archiv boolean, p_basis integer, p_bekannt text[],
  p_trotz integer, p_kopie text, p_sha text, p_dsha text, p_kopf jsonb, p_daten text) returns jsonb
language plpgsql volatile security definer set search_path = '' as $$
declare g fogwick.geraete; s fogwick.staedte; f record; d bytea; v_kopf jsonb; v_name text := fogwick.sauber(p_name, 20); v_neu boolean := false; v_n integer; v_summe bigint; v_alle bigint; v_kopie uuid; v_ver integer;
begin
  g := fogwick.wer(p_key); if g.id is null then return fogwick.nein('schluessel'); end if;
  if p_id is null or v_name = '' or p_farbe is null or p_farbe not between 0 and 9 or p_sorte is null or p_sorte not in ('stadt', 'kreativ') or p_basis is null or p_basis < 0
     or p_sha is null or p_sha !~ '^[0-9a-f]{64}$' or p_dsha is null or p_dsha !~ '^[0-9a-f]{64}$' or p_kopf is null or jsonb_typeof(p_kopf) <> 'object' or p_daten is null
     or coalesce(cardinality(p_bekannt), 0) > 12 then return fogwick.nein('eingabe'); end if;
  if char_length(p_daten) > 2000000 then return fogwick.nein('gross'); end if;                     -- 1,5 MB gepackt
  perform 1 from fogwick.profile where id = g.profil for update;                                   -- je Profil immer nur ein Schreiber
  g := fogwick.wer(p_key); if g.id is null then return fogwick.nein('schluessel'); end if;         -- inzwischen abgemeldet oder umgezogen
  select * into s from fogwick.staedte where id = p_id;
  if s.id is not null then
    if s.profil <> g.profil then return fogwick.nein('id'); end if;
    select sha, version into f from fogwick.fassungen where stadt = s.id and version = s.version;
    if f.sha = p_sha then return jsonb_build_object('ok', true, 'version', s.version, 'schon', true); end if;
    if s.version <> p_basis and not (f.sha = any (coalesce(p_bekannt, '{}'))) and p_trotz is distinct from s.version then
      return fogwick.nein('andere', jsonb_build_object('version', s.version)); end if;
  else
    if exists (select 1 from fogwick.geloescht where id = p_id) then return fogwick.nein('weg'); end if;
    v_neu := true;
  end if;
  if not fogwick.bremsen('hoch:' || p_id, 20, 3600) or not fogwick.bremsen('hochp:' || g.profil, 90, 3600) then
    return fogwick.nein('bald', jsonb_build_object('warte', 3600 - (extract(epoch from now())::bigint % 3600))); end if;
  begin d := decode(p_daten, 'base64'); exception when others then return fogwick.nein('daten'); end;
  if length(d) < 40 or encode(sha256(d), 'hex') <> p_dsha then return fogwick.nein('daten'); end if;   -- halb angekommen: nichts ändern

  select coalesce(sum(groesse), 0) into v_alle from fogwick.fassungen;                              -- gratis sind 500 MB; Rest bleibt Luft fürs Aufräumen der Datenbank
  if v_alle > (case when v_neu then 330 else 370 end) * 1048576::bigint then return fogwick.nein('voll'); end if;
  select coalesce(sum(x.groesse), 0) into v_summe from fogwick.fassungen x join fogwick.staedte t on t.id = x.stadt where t.profil = g.profil;
  if v_summe + length(d) > 24 * 1048576 then return fogwick.nein('viele'); end if;
  if v_neu or p_trotz = s.version then
    select count(*) into v_n from fogwick.staedte where profil = g.profil;
    if v_n >= (case when coalesce(p_archiv, false) or not v_neu then 30 else 16 end) then return fogwick.nein('viele'); end if;
  end if;

  v_kopf := jsonb_build_object('v', fogwick.zahl(p_kopf, 'v', 9999), 'day', fogwick.zahl(p_kopf, 'day', 9999999), 'pop', fogwick.zahl(p_kopf, 'pop', 999999),
    'kap', fogwick.zahl(p_kopf, 'kap', 99), 'frei', fogwick.zahl(p_kopf, 'frei', 1), 'bau', fogwick.zahl(p_kopf, 'bau', 99999999));
  if v_neu then
    insert into fogwick.staedte (id, profil, name, farbe, sorte, archiv, version) values (p_id, g.profil, v_name, p_farbe, p_sorte, coalesce(p_archiv, false), 1);
    v_ver := 1;
  else
    if s.version <> p_basis and not (f.sha = any (coalesce(p_bekannt, '{}'))) then                  -- Spieler hat gewählt: die andere Fassung zuerst als eigene Stadt aufheben
      v_kopie := gen_random_uuid();
      insert into fogwick.staedte (id, profil, name, farbe, sorte, archiv, version)
        values (v_kopie, g.profil, coalesce(nullif(fogwick.sauber(p_kopie, 20), ''), s.name), s.farbe, s.sorte, true, 1);
      insert into fogwick.fassungen (stadt, version, sha, dsha, groesse, kopf, geraet, art, zeit, daten)
        select v_kopie, 1, x.sha, x.dsha, x.groesse, x.kopf, x.geraet, x.art, x.zeit, x.daten from fogwick.fassungen x where x.stadt = s.id and x.version = s.version;
    end if;
    v_ver := s.version + 1;
    update fogwick.staedte set version = v_ver, archiv = archiv and coalesce(p_archiv, false) where id = s.id;   -- weitergespielte Kopie wird wieder eine normale Stadt
  end if;
  insert into fogwick.fassungen (stadt, version, sha, dsha, groesse, kopf, geraet, art, daten) values (p_id, v_ver, p_sha, p_dsha, length(d), v_kopf, g.id, g.art, d);
  delete from fogwick.fassungen where stadt = p_id and version < v_ver - 2;                         -- die letzten 2 früheren Fassungen bleiben
  return jsonb_build_object('ok', true, 'version', v_ver, 'kopie', v_kopie);
end $$;

-- Stadt holen (p_version null = aktuelle Fassung)
create or replace function public.fw_runter(p_key text, p_id uuid, p_version integer) returns jsonb
language plpgsql volatile security definer set search_path = '' as $$
declare g fogwick.geraete; r record;
begin
  g := fogwick.wer(p_key); if g.id is null then return fogwick.nein('schluessel'); end if;
  if not fogwick.bremsen('runter:' || g.profil, 90, 3600) then return fogwick.nein('bald'); end if;
  select f.*, s.name, s.farbe, s.sorte into r from fogwick.staedte s join fogwick.fassungen f on f.stadt = s.id and f.version = coalesce(p_version, s.version) where s.id = p_id and s.profil = g.profil;
  if not found then return fogwick.nein('fehlt'); end if;
  return jsonb_build_object('ok', true, 'version', r.version, 'sha', r.sha, 'dsha', r.dsha, 'kopf', r.kopf, 'name', r.name, 'farbe', r.farbe, 'sorte', r.sorte,
    'daten', replace(encode(r.daten, 'base64'), E'\n', ''));
end $$;

create or replace function public.fw_name(p_key text, p_id uuid, p_name text, p_farbe integer) returns jsonb
language plpgsql volatile security definer set search_path = '' as $$
declare g fogwick.geraete; v_name text := fogwick.sauber(p_name, 20);
begin
  g := fogwick.wer(p_key); if g.id is null then return fogwick.nein('schluessel'); end if;
  if v_name = '' or p_farbe is null or p_farbe not between 0 and 9 then return fogwick.nein('eingabe'); end if;
  update fogwick.staedte set name = v_name, farbe = p_farbe where id = p_id and profil = g.profil;
  if not found then return fogwick.nein('fehlt'); end if;
  return jsonb_build_object('ok', true);
end $$;

-- Profilbild wechseln (nur eine Nummer)
create or replace function public.fw_bild(p_key text, p_bild integer) returns jsonb
language plpgsql volatile security definer set search_path = '' as $$
declare g fogwick.geraete;
begin
  g := fogwick.wer(p_key); if g.id is null then return fogwick.nein('schluessel'); end if;
  if p_bild is null or p_bild not between 0 and 99 then return fogwick.nein('eingabe'); end if;
  if not fogwick.bremsen('bild:' || g.profil, 60, 3600) then return fogwick.nein('bald'); end if;
  update fogwick.profile set bild = p_bild where id = g.profil;
  return jsonb_build_object('ok', true);
end $$;

-- Endgültig online löschen (das Spiel fragt doppelt; p_sicher muss die Kennung noch einmal enthalten)
create or replace function public.fw_loeschen(p_key text, p_id uuid, p_sicher text) returns jsonb
language plpgsql volatile security definer set search_path = '' as $$
declare g fogwick.geraete;
begin
  g := fogwick.wer(p_key); if g.id is null then return fogwick.nein('schluessel'); end if;
  if p_sicher is distinct from 'LOESCHEN ' || p_id then return fogwick.nein('eingabe'); end if;
  delete from fogwick.staedte where id = p_id and profil = g.profil;
  if not found then return fogwick.nein('fehlt'); end if;
  insert into fogwick.geloescht (id, profil) values (p_id, g.profil) on conflict do nothing;
  return jsonb_build_object('ok', true);
end $$;

-- Kurzcode für ein anderes Gerät: 10 Minuten, einmal benutzbar, ein neuer ersetzt den alten
create or replace function public.fw_code_neu(p_key text) returns jsonb
language plpgsql volatile security definer set search_path = '' as $$
declare g fogwick.geraete; c text := fogwick.zeichen(8);
begin
  g := fogwick.wer(p_key); if g.id is null then return fogwick.nein('schluessel'); end if;
  if not fogwick.bremsen('code:' || g.profil, 12, 3600) then return fogwick.nein('bald'); end if;
  delete from fogwick.codes where profil = g.profil or bis < now();
  insert into fogwick.codes (hash, profil, bis) values (fogwick.hash(c), g.profil, now() + interval '10 minutes');
  return jsonb_build_object('ok', true, 'code', c, 'sek', 600);
exception when unique_violation then return fogwick.nein('nochmal');
end $$;

-- Wem gehört der Code? (verbraucht ihn nicht; das Spiel zeigt den Namen, bevor es verbindet)
create or replace function public.fw_schau(p_code text) returns jsonb
language plpgsql volatile security definer set search_path = '' as $$
declare v_p uuid; l text := fogwick.leitung();
begin
  if fogwick.raten_zu(l) then return fogwick.nein('bald'); end if;
  v_p := fogwick.code_profil(p_code);
  if v_p is null then perform fogwick.raten_fehl(l); return fogwick.nein('code'); end if;
  return jsonb_build_object('ok', true, 'name', (select name from fogwick.profile where id = v_p), 'staedte', (select count(*) from fogwick.staedte where profil = v_p));
end $$;

-- Gerät verbinden. Hatte es schon ein eigenes Profil, ziehen alle Geräte und Städte daraus mit um (nur mit p_zusammen); keine Stadt geht verloren.
create or replace function public.fw_verbinden(p_code text, p_key text, p_art text, p_zusammen boolean) returns jsonb
language plpgsql volatile security definer set search_path = '' as $$
declare v_p uuid; g fogwick.geraete; l text := fogwick.leitung(); v_alt bytea;
begin
  if p_key is null or p_key !~ '^[0-9A-Z]{32}$' or p_art is null or p_art not in ('handy', 'tablet', 'pc') then return fogwick.nein('eingabe'); end if;
  if fogwick.raten_zu(l) then return fogwick.nein('bald'); end if;
  v_p := fogwick.code_profil(p_code);
  g := fogwick.wer(p_key);
  if v_p is null then perform fogwick.raten_fehl(l); return fogwick.nein('code'); end if;
  perform 1 from fogwick.profile where id in (v_p, g.profil) order by id for update;
  v_p := fogwick.code_profil(p_code); if v_p is null then return fogwick.nein('code'); end if;      -- zweites Gerät war schneller
  g := fogwick.wer(p_key);
  if g.id is not null and g.profil <> v_p then
    if p_zusammen is not true then return fogwick.nein('schon'); end if;
    if (select count(*) from fogwick.geraete where profil in (v_p, g.profil)) > 20 then return fogwick.nein('geraete'); end if;
    select sicher into v_alt from fogwick.profile where id = g.profil;
    update fogwick.staedte set profil = v_p where profil = g.profil;
    update fogwick.geloescht set profil = v_p where profil = g.profil;
    update fogwick.geraete set profil = v_p where profil = g.profil;
    update fogwick.freundcodes set profil = v_p, haupt = false where profil = g.profil;             -- der alte Freundescode führt ab jetzt hierher
    delete from fogwick.profile where id = g.profil;
    update fogwick.profile set sicher = v_alt where id = v_p and sicher is null and v_alt is not null;
  elsif g.id is null then
    if (select count(*) from fogwick.geraete where profil = v_p) >= 10 then return fogwick.nein('geraete'); end if;
    insert into fogwick.geraete (profil, schluessel, art) values (v_p, fogwick.hash(p_key), p_art);
  end if;
  delete from fogwick.codes where profil = v_p;                                                    -- einmal benutzbar
  update fogwick.profile set gesehen = now() where id = v_p;
  return jsonb_build_object('ok', true, 'name', (select name from fogwick.profile where id = v_p));
exception when unique_violation then return fogwick.nein('nochmal');
end $$;

-- Sicherungsschlüssel: ohne p_neu nur vergleichen („gilt der, den dieses Gerät kennt, noch?“), mit p_neu setzen
create or replace function public.fw_sicherung(p_key text, p_sicher text, p_neu boolean) returns jsonb
language plpgsql volatile security definer set search_path = '' as $$
declare g fogwick.geraete;
begin
  g := fogwick.wer(p_key); if g.id is null then return fogwick.nein('schluessel'); end if;
  if p_neu is true then
    if p_sicher is null or p_sicher !~ '^[0-9A-Z]{32}$' then return fogwick.nein('eingabe'); end if;
    update fogwick.profile set sicher = fogwick.hash(p_sicher) where id = g.profil;
    return jsonb_build_object('ok', true, 'gilt', true);
  end if;
  return (select jsonb_build_object('ok', true, 'gibt', p.sicher is not null, 'gilt', coalesce(p.sicher = fogwick.hash(p_sicher), false)) from fogwick.profile p where p.id = g.profil);
exception when unique_violation then return fogwick.nein('nochmal');
end $$;

-- Gerät abmelden (auch das eigene). Die Städte bleiben im Profil und auf dem Gerät.
create or replace function public.fw_geraet_weg(p_key text, p_geraet uuid) returns jsonb
language plpgsql volatile security definer set search_path = '' as $$
declare g fogwick.geraete;
begin
  g := fogwick.wer(p_key); if g.id is null then return fogwick.nein('schluessel'); end if;
  delete from fogwick.geraete where id = p_geraet and profil = g.profil;
  if not found then return fogwick.nein('fehlt'); end if;
  return jsonb_build_object('ok', true);
end $$;

create or replace function public.fw_profil_weg(p_key text, p_sicher text) returns jsonb
language plpgsql volatile security definer set search_path = '' as $$
declare g fogwick.geraete;
begin
  g := fogwick.wer(p_key); if g.id is null then return fogwick.nein('schluessel'); end if;
  if p_sicher is distinct from 'PROFIL LOESCHEN' then return fogwick.nein('eingabe'); end if;
  delete from fogwick.profile where id = g.profil;
  return jsonb_build_object('ok', true);
end $$;

-- ---------- Rechte ----------
revoke all on all tables    in schema fogwick from public, anon, authenticated;
revoke all on all functions in schema fogwick from public, anon, authenticated;
do $$
declare f regprocedure;
begin   -- Supabase gibt neuen Funktionen in public von selbst Rechte: alles entziehen, dann nur anon erlauben
  for f in select p.oid::regprocedure from pg_catalog.pg_proc p where p.pronamespace = 'public'::regnamespace
    and p.proname in ('fw_profil_neu', 'fw_stand', 'fw_hoch', 'fw_runter', 'fw_name', 'fw_bild', 'fw_loeschen', 'fw_code_neu', 'fw_schau', 'fw_verbinden', 'fw_sicherung', 'fw_geraet_weg', 'fw_profil_weg')
  loop
    execute format('revoke all on function %s from public, anon, authenticated, service_role', f);
    execute format('grant execute on function %s to anon', f);
  end loop;
end $$;

commit;
notify pgrst, 'reload schema';
