create extension if not exists pg_cron;
create extension if not exists pg_net;
create extension if not exists supabase_vault;

select vault.create_secret(replace(gen_random_uuid()::text || gen_random_uuid()::text, '-', ''), 'mqtt_archive_token')
where not exists (select 1 from vault.secrets where name = 'mqtt_archive_token');

create function public.check_archive_token(candidate text) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (select 1 from vault.decrypted_secrets
    where name = 'mqtt_archive_token' and decrypted_secret = candidate);
$$;
revoke all on function public.check_archive_token(text) from public, anon, authenticated;
grant execute on function public.check_archive_token(text) to service_role;

-- The existing archive_sensor_minute trigger owns the unique per-minute history.
create function public.save_mqtt_reading(reading jsonb) returns boolean
language plpgsql set search_path = '' as $$
begin
  insert into public.device_telemetry
    select * from jsonb_populate_record(null::public.device_telemetry, reading)
    on conflict (device_id) do update set
      recorded_at = excluded.recorded_at, ph = excluded.ph, tds = excluded.tds,
      temperature = excluded.temperature, water_full = excluded.water_full,
      ph_calibrated = excluded.ph_calibrated, tds_calibrated = excluded.tds_calibrated
    where public.device_telemetry.recorded_at < excluded.recorded_at;
  return found;
end;
$$;
revoke all on function public.save_mqtt_reading(jsonb) from public, anon, authenticated;
grant execute on function public.save_mqtt_reading(jsonb) to service_role;

select cron.schedule('archive-mqtt', '* * * * *', $job$
  select net.http_post(
    url := 'https://tvnaqvznvnqdmkxrjtqj.supabase.co/functions/v1/archive-mqtt',
    headers := jsonb_build_object('Content-Type', 'application/json', 'x-archive-token',
      (select decrypted_secret from vault.decrypted_secrets where name = 'mqtt_archive_token')),
    body := '{}'::jsonb, timeout_milliseconds := 40000
  );
$job$);
