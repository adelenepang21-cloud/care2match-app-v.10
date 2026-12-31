import { admin, stripe, SITE_URL, cors, json, getUser } from '../_shared/common.ts';

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: cors });

  const user = await getUser(req);
  if (!user) return json({ error: 'Not signed in' }, 401);

  const { action } = await req.json();

  const { data: profile } = await admin
    .from('profiles').select('role, stripe_account_id').eq('id', user.id).single();
  if (profile?.role !== 'caregiver') return json({ error: 'Caregivers only' }, 403);

  let accountId = profile.stripe_account_id;

  if (!accountId) {
    const account = await stripe.accounts.create({
      type: 'express',
      country: 'CA',
      email: user.email,
      capabilities: { transfers: { requested: true } },
      metadata: { user_id: user.id },
    });
    accountId = account.id;
    await admin.from('profiles').update({ stripe_account_id: accountId }).eq('id', user.id);
  }

  if (action === 'status') {
    const account = await stripe.accounts.retrieve(accountId);
    const ready = account.details_submitted && account.payouts_enabled;
    await admin.from('profiles')
      .update({ stripe_onboarding_complete: !!ready }).eq('id', user.id);
    return json({ ready: !!ready });
  }

  const link = await stripe.accountLinks.create({
    account: accountId,
    refresh_url: `${SITE_URL}/community.html?connect=refresh`,
    return_url: `${SITE_URL}/community.html?connect=return`,
    type: 'account_onboarding',
  });
  return json({ url: link.url });
});
