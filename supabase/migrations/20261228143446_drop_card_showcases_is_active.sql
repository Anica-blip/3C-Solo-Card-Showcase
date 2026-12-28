-- 3C-Solo-Card-Showcase/supabase/migrations/20261228143446_drop_card_showcases_is_active.sql
alter table public.card_showcases drop column is_active;
