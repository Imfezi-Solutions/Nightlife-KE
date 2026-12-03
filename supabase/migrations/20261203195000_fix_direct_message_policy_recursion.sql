drop policy if exists "Members and official account can send direct messages" on public.direct_messages;

create policy "Members and official account can send direct messages"
on public.direct_messages
for insert
to authenticated
with check (
  sender_id = (select auth.uid())
  and recipient_id <> (select auth.uid())
  and not exists (
    select 1
    from public.user_blocks b
    where (b.blocker_id = direct_messages.sender_id and b.blocked_user_id = direct_messages.recipient_id)
       or (b.blocker_id = direct_messages.recipient_id and b.blocked_user_id = direct_messages.sender_id)
  )
  and (
    exists (
      select 1
      from public.friend_requests f
      where f.status = 'accepted'
        and (
          (f.sender_id = (select auth.uid()) and f.receiver_id = direct_messages.recipient_id)
          or (f.sender_id = direct_messages.recipient_id and f.receiver_id = (select auth.uid()))
        )
    )
    or exists (
      select 1
      from public.platform_admins a
      where a.user_id = direct_messages.recipient_id
        and a.role = 'super_admin'
    )
    or (select public.get_official_profile_id()) = (select auth.uid())
  )
);
