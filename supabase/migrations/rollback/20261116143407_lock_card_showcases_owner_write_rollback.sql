-- 3C-Solo-Card-Showcase/supabase/migrations/rollback/20261116143407_lock_card_showcases_owner_write_rollback.sql
-- WARNING: this lets anyone with the public key change and delete showcases.
drop policy if exists card_showcases_owner_write on public.card_showcases;
create policy "card_showcases_all_anon_authenticated" on public.card_showcases
  for all to anon, authenticated using (true) with check (true);
