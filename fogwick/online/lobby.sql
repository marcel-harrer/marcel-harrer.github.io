-- Fogwick 1985 – Lobby und Live-Einladung (64-LOBBY). Reihenfolge: schema.sql, freunde.sql, suche.sql, dann diese Datei. Mehrfach ausführbar.
-- Nur zusätzliche Tabellen und Funktionen; an den bestehenden ändert sich nichts. Werden freunde.sql oder suche.sql später noch einmal eingespielt, ist hier nichts zu tun.
--
-- Zwei Funktionen für das Spiel: fw_lobby (regelmäßige Abfrage: „ich bin da“, Einladungen an mich, meine Lobby samt anwesenden Freunden) und fw_lobby_tat (alles, was man tippt).
-- Wer sieht was? Nur angenommene Freunde: ob jemand gerade da ist (letzte 45 Sekunden) und ob er schon mit jemandem baut. Wer „sichtbar“ ausschaltet, ist nie da und bekommt keine Einladung;
--   für den anderen sieht das genauso aus wie „nicht da“. Nach außen gehen nur Name, Bild, Zeichen (wie bisher), die Kennung der Freundschaft und Einmal-Kennungen von Lobby und Einladung.
-- Der Raumcode kommt erst mit „Los geht's“ auf den Server, geht nur an das eine Gerät, das auf dem zweiten Platz sitzt, und verschwindet, sobald es ihn hat (spätestens nach 3 Minuten).
-- Alles läuft von selbst ab: Einladung 3 Minuten, Lobby 3 Minuten ohne den Gastgeber. Profil gelöscht = alles davon weg.

begin;

-- ---------- Tabellen ----------
create table if not exists fogwick.da (                     -- je Profil eine Zeile, wird überschrieben (kein Verlauf)
  profil    uuid primary key references fogwick.profile on delete cascade,
  zeit      timestamptz,                                    -- null = unsichtbar
  wo        smallint not null default 0 check (wo in (0, 1)),   -- 1 = baut gerade schon mit jemandem
  sichtbar  boolean not null default true
);
create index if not exists da_zeit on fogwick.da (zeit);

create table if not exists fogwick.lobby (
  id           uuid primary key default gen_random_uuid(),
  host         uuid not null unique references fogwick.profile on delete cascade,      -- je Profil höchstens eine
  host_geraet  uuid not null references fogwick.geraete on delete cascade,
  gast         uuid references fogwick.profile on delete set null,
  gast_geraet  uuid references fogwick.geraete on delete set null,
  welt         text check (char_length(welt) between 1 and 20),                        -- null = Name passt nicht für andere
  stand        text not null default 'offen' check (stand in ('offen', 'los')),
  code         text check (code ~ '^[2-9A-HJ-NP-Z]{24}$'),
  zeit         timestamptz not null default now(),          -- Gastgeber zuletzt gesehen; ab „los“ der Zeitpunkt des Starts
  gast_zeit    timestamptz,
  check (host <> gast)
);
create index if not exists lobby_gast on fogwick.lobby (gast);
create index if not exists lobby_host_geraet on fogwick.lobby (host_geraet);
create index if not exists lobby_gast_geraet on fogwick.lobby (gast_geraet);
create index if not exists lobby_zeit on fogwick.lobby (zeit);

create table if not exists fogwick.einladungen (
  id     uuid primary key default gen_random_uuid(),
  lobby  uuid not null references fogwick.lobby on delete cascade,
  an     uuid not null references fogwick.profile on delete cascade,
  stand  text not null default 'offen' check (stand in ('offen', 'nein', 'ja')),
  bis    timestamptz not null default now() + interval '3 minutes',
  unique (lobby, an)
);
create index if not exists einladungen_an on fogwick.einladungen (an);

alter table fogwick.da          enable row level security;
alter table fogwick.lobby       enable row level security;
alter table fogwick.einladungen enable row level security;

-- ---------- innere Helfer ----------
create or replace function fogwick.sind_freunde(a uuid, b uuid) returns boolean
language sql stable set search_path = '' as $$
  select exists (select 1 from fogwick.freundschaften f where f.stand = 'freund' and least(f.von, f.an) = least(a, b) and greatest(f.von, f.an) = greatest(a, b))
     and not exists (select 1 from fogwick.sperren s where (s.wer = a and s.wen = b) or (s.wer = b and s.wen = a)) $$;

-- Abgelaufenes weg (gerade benutzte Zeilen überspringen, damit sich nie zwei Abfragen blockieren)
create or replace function fogwick.lobby_putzen() returns void
language sql volatile set search_path = '' as $$
  delete from fogwick.lobby where id in (select id from fogwick.lobby where zeit < now() - interval '3 minutes' order by id limit 200 for update skip locked);
  delete from fogwick.da where profil in (select profil from fogwick.da where sichtbar and zeit < now() - interval '1 day' order by profil limit 200 for update skip locked) $$;

-- Ist dieser Freund gerade da? null = nein, 0 = ja, 1 = da, aber schon mit jemandem beim Bauen
create or replace function fogwick.da_wo(p uuid) returns integer
language sql stable set search_path = '' as $$
  select case when d.wo = 1 or exists (select 1 from fogwick.lobby l where l.gast = p and l.zeit > now() - interval '3 minutes' and l.gast_zeit > now() - interval '45 seconds') then 1 else 0 end
  from fogwick.da d where d.profil = p and d.sichtbar and d.zeit > now() - interval '45 seconds' $$;

-- Eine Lobby, wie sie dieses Gerät sehen darf (null = gibt es für dieses Gerät nicht oder nicht mehr)
create or replace function fogwick.lobby_bild(g fogwick.geraete, p_id uuid) returns jsonb
language plpgsql stable set search_path = '' as $$
declare l fogwick.lobby;
begin
  select * into l from fogwick.lobby where id = p_id and zeit > now() - interval '3 minutes' and ((host = g.profil and host_geraet = g.id) or (gast = g.profil and gast_geraet = g.id));
  if not found then return null; end if;
  if l.host = g.profil then
    return jsonb_build_object('id', l.id, 'ich', 'host', 'stand', l.stand, 'welt', l.welt,
      'gast', case when l.gast is null then null else jsonb_build_object('weg', coalesce(l.gast_zeit < now() - interval '20 seconds', true),
        'id', (select f.id from fogwick.freundschaften f where least(f.von, f.an) = least(l.host, l.gast) and greatest(f.von, f.an) = greatest(l.host, l.gast))) || fogwick.karte(l.gast) end,
      'da', (select coalesce(jsonb_object_agg(x.id, x.w), '{}') from (select f.id, fogwick.da_wo(case when f.von = g.profil then f.an else f.von end) w
        from fogwick.freundschaften f where f.stand = 'freund' and g.profil in (f.von, f.an)) x where x.w is not null),
      'einl', (select coalesce(jsonb_object_agg(f.id, jsonb_build_object('stand', e.stand, 'sek', greatest(0, extract(epoch from e.bis - now())::integer))), '{}')
        from fogwick.einladungen e join fogwick.freundschaften f on f.stand = 'freund' and least(f.von, f.an) = least(g.profil, e.an) and greatest(f.von, f.an) = greatest(g.profil, e.an) where e.lobby = l.id));
  end if;
  return jsonb_build_object('id', l.id, 'ich', 'gast', 'stand', l.stand, 'welt', l.welt, 'code', case when l.stand = 'los' then l.code end,
    'host', jsonb_build_object('weg', l.stand = 'offen' and l.zeit < now() - interval '20 seconds') || fogwick.karte(l.host));
end $$;

-- ---------- öffentliche Funktionen ----------

-- Die eine regelmäßige Abfrage: alle 3 Sekunden in der Lobby, sonst alle 12. Höchstens 2000 je Gerät und Stunde.
--   p_wo: 0 = frei, 1 = baut gerade mit jemandem · p_drin: Lobby, in der dieses Gerät gerade sitzt (hält sie am Leben) · p_sichtbar: Schalter umlegen, null = lassen
create or replace function public.fw_lobby(p_key text, p_wo integer, p_drin uuid, p_sichtbar boolean) returns jsonb
language plpgsql volatile security definer set search_path = '' as $$
declare g fogwick.geraete; v_s boolean; v_wo smallint := case when p_wo = 1 then 1 else 0 end;
begin
  g := fogwick.wer(p_key); if g.id is null then return fogwick.nein('schluessel'); end if;
  if not fogwick.bremsen('lobby:' || g.id, 2000, 3600) then return fogwick.nein('bald'); end if;
  perform fogwick.lobby_putzen();
  insert into fogwick.da as d (profil, zeit, wo, sichtbar) values (g.profil, case when p_sichtbar is false then null else now() end, v_wo, coalesce(p_sichtbar, true))
    on conflict (profil) do update set sichtbar = coalesce(p_sichtbar, d.sichtbar), zeit = case when coalesce(p_sichtbar, d.sichtbar) then now() end, wo = excluded.wo
    where p_sichtbar is not null or (d.sichtbar and (d.zeit is null or d.zeit < now() - interval '10 seconds' or d.wo <> excluded.wo));   -- nicht jede Abfrage schreibt
  select sichtbar into v_s from fogwick.da where profil = g.profil;
  if p_sichtbar is false then update fogwick.einladungen set stand = 'nein' where an = g.profil and stand = 'offen'; end if;
  if p_drin is not null then
    update fogwick.lobby set gast = null, gast_geraet = null, gast_zeit = null where id = p_drin and stand = 'offen' and gast is not null and host = g.profil   -- Gast 3 Minuten weg oder kein Freund mehr
      and (coalesce(gast_zeit < now() - interval '3 minutes', true) or not fogwick.sind_freunde(host, gast));
    update fogwick.lobby set zeit = now() where id = p_drin and host = g.profil and host_geraet = g.id and stand = 'offen' and zeit < now() - interval '2 seconds';
    update fogwick.lobby set gast_zeit = now() where id = p_drin and gast = g.profil and gast_geraet = g.id and coalesce(gast_zeit < now() - interval '2 seconds', true);
  end if;
  return jsonb_build_object('ok', true, 'sichtbar', v_s, 'lobby', case when p_drin is null then null else fogwick.lobby_bild(g, p_drin) end,
    'einl', case when not v_s then '[]' else (select coalesce(jsonb_agg(x.j), '[]') from (
      select jsonb_build_object('id', e.id, 'welt', l.welt, 'sek', extract(epoch from e.bis - now())::integer) || fogwick.karte(l.host) j
      from fogwick.einladungen e join fogwick.lobby l on l.id = e.lobby
      where e.an = g.profil and e.stand = 'offen' and e.bis > now() and l.stand = 'offen' and l.gast is null and l.zeit > now() - interval '3 minutes' and fogwick.sind_freunde(l.host, g.profil)
      order by e.bis desc limit 3) x) end);
end $$;

-- Alles, was man in der Lobby tut. Antwort: {"ok":true,"lobby":…} wie oben
--   auf       p_text = Name der Welt     Lobby aufmachen (eine alte eigene geht zu)
--   einladen  p_id = Freundschaft        nur Freunde, die gerade da sind; höchstens 5 zugleich, 4 je Freund in 10 Minuten, 40 je Stunde
--   zurueck   p_id = Freundschaft        Einladung zurückziehen oder den zweiten Platz wieder frei machen
--   ja, nein  p_id = Einladung
--   gehen     p_id = Lobby               Gast steht auf (nach dem Start: Code ist angekommen, Zeile weg)
--   zu                                   Gastgeber macht zu
--   start     p_text = Raumcode          nur, wenn jemand auf dem zweiten Platz sitzt
create or replace function public.fw_lobby_tat(p_key text, p_was text, p_id uuid, p_text text) returns jsonb
language plpgsql volatile security definer set search_path = '' as $$
declare g fogwick.geraete; l fogwick.lobby; e fogwick.einladungen; v uuid; v_id uuid; w text; n integer;
begin
  g := fogwick.wer(p_key); if g.id is null then return fogwick.nein('schluessel'); end if;
  if p_was is null or p_was not in ('auf', 'einladen', 'zurueck', 'ja', 'nein', 'gehen', 'zu', 'start') then return fogwick.nein('eingabe'); end if;
  if not fogwick.bremsen('lobt:' || g.profil, 400, 3600) then return fogwick.nein('bald'); end if;

  if p_was = 'auf' then
    perform 1 from fogwick.profile where id = g.profil for update;                                 -- zwei Geräte zugleich: nacheinander
    perform 1 from fogwick.lobby where host = g.profil or gast = g.profil order by id for update;
    delete from fogwick.lobby where host = g.profil;
    update fogwick.lobby set gast = null, gast_geraet = null, gast_zeit = null where gast = g.profil;
    w := nullif(fogwick.sauber(p_text, 20), ''); if w is not null and not fogwick.wort_ok(w) then w := null; end if;
    insert into fogwick.lobby (host, host_geraet, welt) values (g.profil, g.id, w) returning id into v_id;
    return jsonb_build_object('ok', true, 'lobby', fogwick.lobby_bild(g, v_id));
  end if;

  if p_was = 'zu' then delete from fogwick.lobby where host = g.profil and host_geraet = g.id; return jsonb_build_object('ok', true, 'lobby', null); end if;

  if p_was = 'gehen' then
    select * into l from fogwick.lobby where id = p_id and gast = g.profil and gast_geraet = g.id for update;
    if found then
      if l.stand = 'los' then delete from fogwick.lobby where id = l.id;
      else update fogwick.lobby set gast = null, gast_geraet = null, gast_zeit = null where id = l.id; delete from fogwick.einladungen where lobby = l.id and an = g.profil; end if;
    end if;
    return jsonb_build_object('ok', true, 'lobby', null);
  end if;

  if p_was = 'nein' then update fogwick.einladungen set stand = 'nein' where id = p_id and an = g.profil and stand = 'offen'; return jsonb_build_object('ok', true, 'lobby', null); end if;

  if p_was = 'ja' then
    select * into e from fogwick.einladungen where id = p_id and an = g.profil; if not found then return fogwick.nein('vorbei'); end if;
    perform 1 from fogwick.lobby where id = e.lobby or host = g.profil or gast = g.profil order by id for update;   -- immer in derselben Reihenfolge: zwei, die sich gegenseitig annehmen, verklemmen nicht
    select * into e from fogwick.einladungen where id = p_id and an = g.profil and stand = 'offen' and bis > now(); if not found then return fogwick.nein('vorbei'); end if;
    select * into l from fogwick.lobby where id = e.lobby and stand = 'offen' and zeit > now() - interval '3 minutes';
    if not found or not fogwick.sind_freunde(l.host, g.profil) then return fogwick.nein('vorbei'); end if;
    if l.gast is not null and l.gast <> g.profil then return fogwick.nein('voll'); end if;
    delete from fogwick.lobby where host = g.profil;
    update fogwick.lobby set gast = null, gast_geraet = null, gast_zeit = null where gast = g.profil and id <> l.id;
    update fogwick.lobby set gast = g.profil, gast_geraet = g.id, gast_zeit = now() where id = l.id;
    update fogwick.einladungen set stand = 'ja' where id = e.id;
    delete from fogwick.einladungen where lobby = l.id and stand = 'offen';                        -- der Platz ist weg, andere Einladungen erlöschen
    return jsonb_build_object('ok', true, 'lobby', fogwick.lobby_bild(g, l.id));
  end if;

  -- ab hier nur für den Gastgeber
  select * into l from fogwick.lobby where host = g.profil and host_geraet = g.id and stand = 'offen' and zeit > now() - interval '3 minutes' for update;
  if not found then return fogwick.nein('zu'); end if;
  if p_was = 'start' then
    if p_text is null or p_text !~ '^[2-9A-HJ-NP-Z]{24}$' then return fogwick.nein('eingabe'); end if;
    if l.gast is null or l.gast_geraet is null or not fogwick.sind_freunde(l.host, l.gast) then return fogwick.nein('leer'); end if;
    update fogwick.lobby set stand = 'los', code = p_text, zeit = now() where id = l.id;
    return jsonb_build_object('ok', true, 'lobby', fogwick.lobby_bild(g, l.id));
  end if;
  select case when f.von = g.profil then f.an else f.von end into v from fogwick.freundschaften f where f.id = p_id and f.stand = 'freund' and g.profil in (f.von, f.an);
  if v is null then return fogwick.nein('fehlt'); end if;
  if p_was = 'zurueck' then
    delete from fogwick.einladungen where lobby = l.id and an = v;
    update fogwick.lobby set gast = null, gast_geraet = null, gast_zeit = null where id = l.id and gast = v;
  else   -- einladen
    if not fogwick.sind_freunde(g.profil, v) then return fogwick.nein('fehlt'); end if;
    if l.gast is not null then return fogwick.nein('voll'); end if;
    n := fogwick.da_wo(v); if n is null then return fogwick.nein('nichtda'); elsif n = 1 then return fogwick.nein('besetzt'); end if;
    if exists (select 1 from fogwick.einladungen where lobby = l.id and an = v and stand = 'offen' and bis > now()) then return jsonb_build_object('ok', true, 'lobby', fogwick.lobby_bild(g, l.id)); end if;
    if (select count(*) from fogwick.einladungen where lobby = l.id and stand = 'offen' and bis > now()) >= 5 then return fogwick.nein('viele'); end if;
    if not fogwick.bremsen('einlp:' || g.profil || ':' || v, 4, 600) or not fogwick.bremsen('einl:' || g.profil, 40, 3600) then return fogwick.nein('bald'); end if;
    delete from fogwick.einladungen where lobby = l.id and an = v;
    insert into fogwick.einladungen (lobby, an) values (l.id, v);
  end if;
  return jsonb_build_object('ok', true, 'lobby', fogwick.lobby_bild(g, l.id));
end $$;

-- ---------- Rechte ----------
revoke all on all tables    in schema fogwick from public, anon, authenticated;
revoke all on all functions in schema fogwick from public, anon, authenticated;
do $$
declare f regprocedure;
begin
  for f in select p.oid::regprocedure from pg_catalog.pg_proc p where p.pronamespace = 'public'::regnamespace and p.proname in ('fw_lobby', 'fw_lobby_tat')
  loop
    execute format('revoke all on function %s from public, anon, authenticated, service_role', f);
    execute format('grant execute on function %s to anon', f);
  end loop;
end $$;

commit;
notify pgrst, 'reload schema';
