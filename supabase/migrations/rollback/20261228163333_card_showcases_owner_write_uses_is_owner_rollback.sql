-- 3C-Solo-Card-Showcase/supabase/migrations/rollback/20261228163333_card_showcases_owner_write_uses_is_owner_rollback.sql
-- Replace <owner email> with the owner's sign-in email before running.
alter policy card_showcases_owner_write on public.card_showcases
  using ((auth.jwt() ->> 'email') = '<owner email>')
  with check ((auth.jwt() ->> 'email') = '<owner email>');
