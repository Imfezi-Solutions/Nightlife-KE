-- Count affiliate referrals only after a complete profile has been saved.
-- Also require a genuine tracked affiliate visit within the 30-day attribution window.
create unique index if not exists affiliate_signups_one_referrer_per_user
  on public.affiliate_signups (user_id)
  where user_id is not null;

create or replace function app_private.validate_affiliate_signup()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_owner_user_id uuid;
begin
  if auth.uid() is null or new.user_id is distinct from auth.uid() then
    raise exception 'Affiliate referral must belong to the signed-in user';
  end if;

  select l.owner_user_id
    into v_owner_user_id
    from public.affiliate_links l
   where l.id = new.affiliate_link_id
     and l.active = true;

  if not found or v_owner_user_id is null or v_owner_user_id = new.user_id then
    raise exception 'Invalid or self-owned affiliate link';
  end if;

  if not exists (
    select 1
      from public.profiles p
     where p.id = new.user_id
       and p.username is not null
       and p.username !~ '^user_'
       and char_length(btrim(p.username)) between 3 and 24
       and p.display_name is not null
       and char_length(btrim(p.display_name)) > 0
  ) then
    raise exception 'Affiliate referral requires a completed Nightlife KE profile';
  end if;

  if not exists (
    select 1
      from public.affiliate_visits v
     where v.affiliate_link_id = new.affiliate_link_id
       and v.visited_at >= now() - interval '30 days'
  ) then
    raise exception 'No qualifying affiliate visit within the 30-day attribution window';
  end if;

  new.signed_up_at := now();
  return new;
end;
$$;

revoke all on function app_private.validate_affiliate_signup() from public, anon, authenticated;

drop trigger if exists validate_affiliate_signup_before_insert on public.affiliate_signups;
create trigger validate_affiliate_signup_before_insert
before insert on public.affiliate_signups
for each row execute function app_private.validate_affiliate_signup();
