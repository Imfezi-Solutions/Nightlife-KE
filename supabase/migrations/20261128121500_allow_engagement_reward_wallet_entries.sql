alter table public.wallet_transactions
  drop constraint if exists wallet_transactions_entry_type_check;
alter table public.wallet_transactions
  add constraint wallet_transactions_entry_type_check
  check (entry_type = any (array['purchase'::text, 'spend'::text, 'adjustment'::text, 'engagement_reward'::text]));
