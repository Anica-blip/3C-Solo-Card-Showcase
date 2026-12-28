-- 3C-Solo-Card-Showcase/supabase/migrations/20261228163333_card_showcases_owner_write_uses_is_owner.sql
alter policy card_showcases_owner_write on public.card_showcases
  using (public.is_owner())
  with check (public.is_owner());
