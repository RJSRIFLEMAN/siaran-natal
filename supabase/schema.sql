create table if not exists broadcast_rooms(
 room_id text primary key default 'natal-utama',
 active_slide_id text,
 is_visible boolean not null default false,
 global_position text not null default 'left' check(global_position in('left','center')),
 auto_hide_seconds integer not null default 0,
 show_branding boolean not null default false,
 branding_text text not null default 'GKI Jatimurni',
 transition_version bigint not null default 0,
 updated_at timestamptz not null default now());
create table if not exists slides(
 id text primary key,
 room_id text not null references broadcast_rooms(room_id) on delete cascade,
 sort_order integer not null,
 title text not null,
 subtitle text not null default '',
 slide_type text not null check(slide_type in('lower_third','full')),
 position_override text not null default 'global' check(position_override in('global','left','center')),
 theme text not null check(theme in('star-gold','candle-coral','sapphire-silver','incense-plum')),
 is_custom boolean not null default false,
 updated_at timestamptz not null default now());
alter table slides replica identity full;
alter publication supabase_realtime add table broadcast_rooms, slides;
-- KHUSUS INTERNAL/TESTING: pemegang anon key bisa membaca & menulis semua room.
-- Untuk publik: aktifkan Supabase Auth, ganti "to anon" pada tulis menjadi "to authenticated",
-- dan cocokkan room_id dengan tabel keanggotaan operator.
alter table broadcast_rooms enable row level security;
create policy broadcast_rooms_anon on broadcast_rooms for all to anon using (true) with check (room_id ~ '^[a-z0-9-]{1,40}$');
grant select,insert,update,delete on broadcast_rooms to anon;
alter table slides enable row level security;
create policy slides_anon on slides for all to anon using (true) with check (room_id ~ '^[a-z0-9-]{1,40}$');
grant select,insert,update,delete on slides to anon;
insert into broadcast_rooms(room_id) values('natal-utama') on conflict do nothing;
insert into slides(id,room_id,sort_order,title,subtitle,slide_type,theme) values
('seed-1','natal-utama',0,'Warta Lisan','','lower_third','sapphire-silver'),
('seed-2','natal-utama',1,'Saat Hening','Menyiapkan hati dalam hadirat-Nya','full','incense-plum'),
('seed-3','natal-utama',2,'Penyalaan Lilin Kristus','','lower_third','candle-coral'),
('seed-4','natal-utama',3,'Lonceng','','lower_third','star-gold'),
('seed-5','natal-utama',4,'Votum','','lower_third','star-gold'),
('seed-6','natal-utama',5,'Amin - Amin - Amin','','lower_third','star-gold'),
('seed-7','natal-utama',6,'Salam','','lower_third','sapphire-silver'),
('seed-8','natal-utama',7,'Kata Pembuka','','lower_third','sapphire-silver'),
('seed-9','natal-utama',8,'Fragmen','','lower_third','sapphire-silver'),
('seed-10','natal-utama',9,'Doa Epiklesis','','lower_third','incense-plum'),
('seed-11','natal-utama',10,'Bacaan Alkitab','Lukas 2:1-14','lower_third','star-gold'),
('seed-12','natal-utama',11,'KHOTBAH','','lower_third','star-gold'),
('seed-13','natal-utama',12,'Saat Hening','Menyiapkan hati dalam hadirat-Nya','full','incense-plum'),
('seed-14','natal-utama',13,'PENGAKUAN IMAN RASULI','','lower_third','sapphire-silver'),
('seed-15','natal-utama',14,'PENYALAAN LILIN','','lower_third','candle-coral'),
('seed-16','natal-utama',15,'Doa Syafaat','','lower_third','incense-plum'),
('seed-17','natal-utama',16,'PENGUTUSAN','','lower_third','star-gold'),
('seed-18','natal-utama',17,'BERKAT','','lower_third','star-gold'),
('seed-19','natal-utama',18,'Saat Hening','Menyiapkan hati dalam hadirat-Nya','full','incense-plum')
on conflict do nothing;
