-- Advisor clean-up: function hardening, RLS initplan caching, FK indexes.
-- Behaviour is unchanged; every policy keeps the same rule.

-- 1. Trigger functions are never called through the API. Postgres only checks
--    EXECUTE when a trigger is created, so closing the RPC door is safe.
revoke all on function public.handle_new_user() from public, anon, authenticated;
revoke all on function public.create_wallet_for_user() from public, anon, authenticated;
revoke all on function public.orders_require_online_provider() from public, anon, authenticated;
revoke all on function public.ledger_guard() from public, anon, authenticated;
revoke all on function public.ledger_immutable() from public, anon, authenticated;

-- 2. Pin the search_path on the ledger guards.
alter function public.ledger_guard() set search_path = public, pg_temp;
alter function public.ledger_immutable() set search_path = public, pg_temp;

-- 3. Tag counters are only touched by security-definer functions. State that
--    explicitly: RLS on, no policy, no direct grants.
revoke all on public.provider_tag_counters from anon, authenticated;
comment on table public.provider_tag_counters is
  'Written only by submit_intake/my_next_tag (security definer). RLS has no policies on purpose.';

-- 4. Evaluate auth.uid() once per query instead of once per row.
alter policy customer_profiles_self on public.customer_profiles
  using ((user_id = (select auth.uid())) or current_role_is('admin'))
  with check (user_id = (select auth.uid()));
alter policy applications_read on public.job_applications
  using ((applicant_id = (select auth.uid())) or current_role_is('admin'));
alter policy ledger_self on public.ledger_entries
  using (exists (select 1 from public.wallets w
                 where w.id = ledger_entries.wallet_id and w.user_id = (select auth.uid()))
         or current_role_is('admin'));
alter policy payment_intents_own on public.payment_intents
  using (user_id = (select auth.uid()));
alter policy payouts_read on public.payouts
  using ((user_id = (select auth.uid())) or current_role_is('admin'));
alter policy members_owner_all on public.provider_members
  using (exists (select 1 from public.providers p
                 where p.id = provider_members.provider_id and p.owner_id = (select auth.uid())))
  with check (exists (select 1 from public.providers p
                 where p.id = provider_members.provider_id and p.owner_id = (select auth.uid())));
alter policy providers_owner_read on public.providers
  using (owner_id = (select auth.uid()));
alter policy providers_owner_update on public.providers
  using (owner_id = (select auth.uid()))
  with check (owner_id = (select auth.uid()));
alter policy reviews_read on public.reviews
  using (provider_is_public(provider_id) or customer_id = (select auth.uid())
         or owns_provider(provider_id) or current_role_is('admin'));
alter policy saved_media_own on public.saved_media
  using (user_id = (select auth.uid()));
alter policy saved_providers_own on public.saved_providers
  using (user_id = (select auth.uid()));
alter policy tickets_read on public.support_tickets
  using ((created_by = (select auth.uid())) or current_role_is('admin'));
alter policy ticket_messages_read on public.ticket_messages
  using (exists (select 1 from public.support_tickets t
                 where t.id = ticket_messages.ticket_id
                   and (current_role_is('admin')
                        or (t.created_by = (select auth.uid()) and not ticket_messages.internal))));
alter policy user_verifications_read on public.user_verifications
  using ((user_id = (select auth.uid())) or current_role_is('admin'));
alter policy users_self_read on public.users
  using ((id = (select auth.uid())) or current_role_is('admin'));
alter policy users_self_update on public.users
  using (id = (select auth.uid()))
  with check (id = (select auth.uid()));
alter policy verifications_owner_read on public.verifications
  using (exists (select 1 from public.providers p
                 where p.id = verifications.provider_id and p.owner_id = (select auth.uid()))
         or current_role_is('admin'));
alter policy wallets_self on public.wallets
  using ((user_id = (select auth.uid())) or current_role_is('admin'));

-- 5. Indexes for foreign keys that joins and cascades hit.
create index if not exists cleaning_prices_area_idx on public.cleaning_prices (property_type, area_id);
create index if not exists finance_entries_created_by_idx on public.finance_entries (created_by);
create index if not exists laundry_items_provider_idx on public.laundry_items (provider_id);
create index if not exists laundry_prices_item_idx on public.laundry_prices (item_id);
create index if not exists media_review_idx on public.media (review_id);
create index if not exists media_uploader_idx on public.media (uploader_id);
create index if not exists messages_order_idx on public.messages (order_id);
create index if not exists messages_sender_idx on public.messages (sender_id);
create index if not exists order_events_actor_idx on public.order_events (actor);
create index if not exists order_events_order_idx on public.order_events (order_id);
create index if not exists provider_members_provider_idx on public.provider_members (provider_id);
create index if not exists provider_members_user_idx on public.provider_members (user_id);
create index if not exists reviews_customer_idx on public.reviews (customer_id);
create index if not exists saved_media_media_idx on public.saved_media (media_id);
create index if not exists saved_providers_provider_idx on public.saved_providers (provider_id);
create index if not exists support_tickets_assignee_idx on public.support_tickets (assignee_id);
create index if not exists support_tickets_created_by_idx on public.support_tickets (created_by);
create index if not exists support_tickets_order_idx on public.support_tickets (order_id);
create index if not exists threads_provider_idx on public.threads (provider_id);
create index if not exists ticket_messages_sender_idx on public.ticket_messages (sender_id);
