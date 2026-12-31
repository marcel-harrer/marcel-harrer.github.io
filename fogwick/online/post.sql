-- Fogwick 1985 – Postfach „Nachrichten“ (68-POST). Reihenfolge: schema.sql, freunde.sql, suche.sql, lobby.sql, dann diese Datei. Mehrfach ausführbar.
-- Nur Zusätzliches: eine Tabelle, vier Auslöser, drei Funktionen. fw_lobby und fw_lobby_tat bleiben, wie sie sind; schon geladene alte Spielseiten merken nichts.
--
-- Was landet im Postfach? Nur zwei Sorten, nie ein freier Text zwischen Spielern:
--   bau     „NAME wollte mit dir bauen“: jede Live-Einladung (bis sie beantwortet ist) und jedes „Bescheid geben“
--   freund  „NAME hat deine Anfrage angenommen“
-- Laufende Einladungen kommen weiter aus fw_lobby, offene Freundschaftsanfragen aus fw_freunde.
-- Nur angenommene Freunde, Gesperrte nie. Je Absender und Sorte höchstens eine Zeile (eine neue ersetzt die alte), je Profil höchstens 30, nach 14 Tagen weg, Profil gelöscht = alles davon weg.

begin;

create table if not exists fogwick.post (
  id    uuid primary key default gen_random_uuid(),
  an    uuid not null references fogwick.profile on delete cascade,
  von   uuid not null references fogwick.profile on delete cascade,
  art   text not null check (art in ('bau', 'freund')),
  welt  text check (char_length(welt) between 1 and 20),      -- geprüft wie der Weltname in lobby.sql; null = keiner
  neu   boolean not null default true,
  zeit  timestamptz not null default now(),
  unique (an, von, art), check (an <> von)
);
create index if not exists post_von on fogwick.post (von);
create index if not exists post_zeit on fogwick.post (zeit);
alter table fogwick.post enable row level security;

-- ---------- innere Helfer ----------
create or replace function fogwick.post_legen(p_an uuid, p_von uuid, p_art text, p_welt text) returns void
language plpgsql volatile set search_path = '' as $$
begin
  insert into fogwick.post (an, von, art, welt) values (p_an, p_von, p_art, p_welt)
    on conflict (an, von, art) do update set neu = true, zeit = now(), welt = excluded.welt;
  delete from fogwick.post where id in (select id from fogwick.post where an = p_an order by zeit desc, id offset 30);
end $$;

-- Live-Einladung verschickt: gleich vormerken. Beantwortet: Zettel wieder weg. Läuft sie ab oder wird sie zurückgezogen, bleibt er als „wollte mit dir bauen“ liegen.
-- Geht hier etwas schief, darf das die Einladung selbst nie aufhalten.
create or replace function fogwick.post_einladung() returns trigger
language plpgsql set search_path = '' as $$
declare l fogwick.lobby;
begin
  select * into l from fogwick.lobby where id = new.lobby; if not found then return null; end if;
  if tg_op = 'INSERT' then perform fogwick.post_legen(new.an, l.host, 'bau', l.welt);
  elsif new.stand in ('ja', 'nein') and old.stand = 'offen' then delete from fogwick.post where art = 'bau' and ((an = new.an and von = l.host) or (new.stand = 'ja' and an = l.host and von = new.an)); end if;   -- zusammengefunden: auf beiden Seiten erledigt
  return null;
exception when others then return null;
end $$;
create or replace trigger post_einladung_neu after insert on fogwick.einladungen for each row execute function fogwick.post_einladung();
create or replace trigger post_einladung_antwort after update of stand on fogwick.einladungen for each row execute function fogwick.post_einladung();

-- Anfrage angenommen: der Fragende erfährt es. Beim Zusammenlegen zweier Profile (Auslöser im Auslöser) nicht
create or replace function fogwick.post_freund() returns trigger
language plpgsql set search_path = '' as $$
begin
  if new.stand = 'freund' and old.stand <> 'freund' and pg_catalog.pg_trigger_depth() = 1 then perform fogwick.post_legen(new.von, new.an, 'freund', null); end if;
  return null;
exception when others then return null;
end $$;
create or replace trigger post_freund after update of stand on fogwick.freundschaften for each row execute function fogwick.post_freund();

-- Zwei Profile werden eines: die Post zieht mit um
create or replace function fogwick.post_umzug() returns trigger
language plpgsql set search_path = '' as $$
begin
  if new.profil = old.profil then return null; end if;
  update fogwick.post p set an = new.profil where p.an = old.profil and p.von <> new.profil and not exists (select 1 from fogwick.post q where q.an = new.profil and q.von = p.von and q.art = p.art);
  update fogwick.post p set von = new.profil where p.von = old.profil and p.an <> new.profil and not exists (select 1 from fogwick.post q where q.von = new.profil and q.an = p.an and q.art = p.art);
  return null;
end $$;
create or replace trigger post_umzug after update of profil on fogwick.freundcodes for each row execute function fogwick.post_umzug();

-- ---------- öffentliche Funktionen ----------

-- Mein Postfach. Etwa jede Minute abgefragt und beim Öffnen. p_gesehen = true: genau das, was hier zurückkommt, gilt danach als gelesen
create or replace function public.fw_post(p_key text, p_gesehen boolean) returns jsonb
language plpgsql volatile security definer set search_path = '' as $$
declare g fogwick.geraete; j jsonb;
begin
  g := fogwick.wer(p_key); if g.id is null then return fogwick.nein('schluessel'); end if;
  if not fogwick.bremsen('post:' || g.id, 400, 3600) then return fogwick.nein('bald'); end if;
  delete from fogwick.post where id in (select id from fogwick.post where zeit < now() - interval '14 days' order by id limit 200 for update skip locked);
  delete from fogwick.post where an = g.profil and not fogwick.sind_freunde(an, von);
  select coalesce(jsonb_agg(x.j order by x.zeit desc), '[]') into j from (
    select p.zeit, jsonb_build_object('id', p.id, 'art', p.art, 'welt', p.welt, 'neu', p.neu, 'vor', greatest(0, extract(epoch from now() - p.zeit))::integer,
      'fid', (select f.id from fogwick.freundschaften f where least(f.von, f.an) = least(p.an, p.von) and greatest(f.von, f.an) = greatest(p.an, p.von))) || fogwick.karte(p.von) j
    from fogwick.post p where p.an = g.profil and p.zeit > now() - interval '14 days'
      and not (p.art = 'bau' and exists (select 1 from fogwick.einladungen e join fogwick.lobby l on l.id = e.lobby   -- läuft noch: die zeigt fw_lobby
        where e.an = p.an and l.host = p.von and e.stand = 'offen' and e.bis > now() and l.stand = 'offen' and l.gast is null and l.zeit > now() - interval '3 minutes'))
    order by p.zeit desc limit 30) x;
  if p_gesehen is true then update fogwick.post set neu = false where an = g.profil and neu and id in (select (e ->> 'id')::uuid from jsonb_array_elements(j) e); end if;
  return jsonb_build_object('ok', true, 'post', j, 'anfr', (select count(*) from fogwick.freundschaften f where f.an = g.profil and f.stand = 'offen'
    and not exists (select 1 from fogwick.sperren s where s.wer = g.profil and s.wen = f.von)));
end $$;

--   bescheid  p_id = Freundschaft, p_text = Name der Welt     auch wenn der Freund nicht da ist; höchstens 2 je Freund und Stunde, 30 am Tag
--   weg       p_id = Nachricht
--   leer                                                       alles Gelesene weg (Neues, das noch niemand gesehen hat, bleibt)
create or replace function public.fw_post_tat(p_key text, p_was text, p_id uuid, p_text text) returns jsonb
language plpgsql volatile security definer set search_path = '' as $$
declare g fogwick.geraete; v uuid; w text;
begin
  g := fogwick.wer(p_key); if g.id is null then return fogwick.nein('schluessel'); end if;
  if p_was is null or p_was not in ('bescheid', 'weg', 'leer') then return fogwick.nein('eingabe'); end if;
  if not fogwick.bremsen('postt:' || g.profil, 200, 3600) then return fogwick.nein('bald'); end if;
  if p_was = 'weg' then delete from fogwick.post where id = p_id and an = g.profil; return jsonb_build_object('ok', true); end if;
  if p_was = 'leer' then delete from fogwick.post where an = g.profil and not neu; return jsonb_build_object('ok', true); end if;
  select case when f.von = g.profil then f.an else f.von end into v from fogwick.freundschaften f where f.id = p_id and f.stand = 'freund' and g.profil in (f.von, f.an);
  if v is null or not fogwick.sind_freunde(g.profil, v) then return fogwick.nein('fehlt'); end if;
  if not fogwick.bremsen('postb:' || g.profil || ':' || v, 2, 3600) or not fogwick.bremsen('postb:' || g.profil, 30, 86400) then return fogwick.nein('bald'); end if;
  w := nullif(fogwick.sauber(p_text, 20), ''); if w is not null and not fogwick.wort_ok(w) then w := null; end if;
  perform fogwick.post_legen(v, g.profil, 'bau', w);
  return jsonb_build_object('ok', true);
end $$;

-- Der Gastgeber sucht nach dem Einladen eine andere Welt aus: nur der Name in seiner offenen Lobby ändert sich, der Gast sieht ihn bei der nächsten Abfrage
create or replace function public.fw_lobby_welt(p_key text, p_text text) returns jsonb
language plpgsql volatile security definer set search_path = '' as $$
declare g fogwick.geraete; w text;
begin
  g := fogwick.wer(p_key); if g.id is null then return fogwick.nein('schluessel'); end if;
  if not fogwick.bremsen('lobw:' || g.profil, 120, 3600) then return fogwick.nein('bald'); end if;
  w := nullif(fogwick.sauber(p_text, 20), ''); if w is not null and not fogwick.wort_ok(w) then w := null; end if;
  update fogwick.lobby set welt = w where host = g.profil and host_geraet = g.id and stand = 'offen'; if not found then return fogwick.nein('zu'); end if;
  return jsonb_build_object('ok', true);
end $$;

-- ---------- Rechte ----------
revoke all on all tables    in schema fogwick from public, anon, authenticated;
revoke all on all functions in schema fogwick from public, anon, authenticated;
do $$
declare f regprocedure;
begin
  for f in select p.oid::regprocedure from pg_catalog.pg_proc p where p.pronamespace = 'public'::regnamespace and p.proname in ('fw_post', 'fw_post_tat', 'fw_lobby_welt')
  loop
    execute format('revoke all on function %s from public, anon, authenticated, service_role', f);
    execute format('grant execute on function %s to anon', f);
  end loop;
end $$;

commit;
notify pgrst, 'reload schema';
