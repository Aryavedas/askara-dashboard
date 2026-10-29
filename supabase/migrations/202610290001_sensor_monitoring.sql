-- Monitoring publik untuk satu perangkat. Penulisan hanya melalui backend.
create table public.device_telemetry (
  device_id text primary key check (device_id = 'esp32-01'),
  recorded_at timestamptz not null,
  ph double precision check (ph >= 0 and ph <= 14),
  tds double precision check (tds >= 0 and tds <= 10000),
  temperature double precision check (temperature >= -55 and temperature <= 125),
  water_full boolean,
  ph_calibrated boolean not null default false,
  tds_calibrated boolean not null default false
);

create table public.sensor_readings (
  device_id text not null check (device_id = 'esp32-01'),
  minute timestamptz not null,
  recorded_at timestamptz not null,
  ph double precision check (ph >= 0 and ph <= 14),
  tds double precision check (tds >= 0 and tds <= 10000),
  temperature double precision check (temperature >= -55 and temperature <= 125),
  water_full boolean,
  ph_calibrated boolean not null default false,
  tds_calibrated boolean not null default false,
  primary key (device_id, minute)
);

alter table public.device_telemetry enable row level security;
alter table public.sensor_readings enable row level security;
revoke all on public.device_telemetry, public.sensor_readings from anon, authenticated;
grant select on public.device_telemetry, public.sensor_readings to anon, authenticated;
grant all on public.device_telemetry, public.sensor_readings to service_role;

create policy "Read public device telemetry" on public.device_telemetry
  for select to anon, authenticated using (device_id = 'esp32-01');
create policy "Read public sensor history" on public.sensor_readings
  for select to anon, authenticated using (device_id = 'esp32-01');

-- Simpan sampel pertama setiap menit, bukan setiap update realtime.
create function public.archive_sensor_minute() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  insert into public.sensor_readings (
    device_id, minute, recorded_at, ph, tds, temperature,
    water_full, ph_calibrated, tds_calibrated
  ) values (
    new.device_id, date_trunc('minute', new.recorded_at), new.recorded_at,
    new.ph, new.tds, new.temperature, new.water_full,
    new.ph_calibrated, new.tds_calibrated
  ) on conflict (device_id, minute) do nothing;
  return new;
end;
$$;
revoke all on function public.archive_sensor_minute() from public, anon, authenticated;

create trigger archive_sensor_minute
after insert or update on public.device_telemetry
for each row execute function public.archive_sensor_minute();

alter publication supabase_realtime add table public.device_telemetry;
