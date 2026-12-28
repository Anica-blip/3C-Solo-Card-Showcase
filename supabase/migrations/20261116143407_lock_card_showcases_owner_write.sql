-- 3C-Solo-Card-Showcase/supabase/migrations/20261116143407_lock_card_showcases_owner_write.sql
-- Applied 16 Nov 2026. Saved here as a record on 28 Dec 2026.
-- The owner's email is replaced by <owner email>: this repo does not hold it.
drop policy if exists "card_showcases_all_anon_authenticated" on public.card_showcases;
create policy card_showcases_owner_write on public.card_showcases
  for all to authenticated
  using ((auth.jwt() ->> 'email') = '<owner email>')
  with check ((auth.jwt() ->> 'email') = '<owner email>');
