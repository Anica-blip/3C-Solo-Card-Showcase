-- 3C-Solo-Card-Showcase/supabase/migrations/rollback/20261228143446_drop_card_showcases_is_active_rollback.sql
-- Every row held true when the column was removed.
alter table public.card_showcases add column is_active boolean default true;
