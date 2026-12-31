import { admin, stripe, SITE_URL, cors, json, getUser } from '../_shared/common.ts';

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: cors });

  const user = await getUser(req);
  if (!user) return json({ error: 'Not signed in' }, 401);

  const { event_id } = await req.json();

  const { data: me } = await admin.from('profiles').select('role').eq('id', user.id).single();
  if (me?.role !== 'family') return json({ error: 'Only families can sign up.' });

  const { data: event } = await admin
    .from('community_events')
    .select('id, title, price_cents, host:profiles!community_events_host_id_fkey(stripe_account_id, stripe_onboarding_complete)')
    .eq('id', event_id).single();
  if (!event) return json({ error: 'Outing not found.' });

  await admin.from('community_event_signups').delete()
    .eq('event_id', event_id).eq('family_id', user.id)
    .eq('status', 'pending').lt('expires_at', new Date().toISOString());

  const price = event.price_cents;
  const expiresAt = new Date(Date.now() + 30 * 60 * 1000);

  if (price > 0 && !event.host?.stripe_onboarding_complete) {
    return json({ error: 'This host has not finished payout setup yet.' });
  }

  const { data: signup, error } = await admin
    .from('community_event_signups')
    .insert({
      event_id, family_id: user.id,
      status: price === 0 ? 'paid' : 'pending',
      amount_cents: price,
      expires_at: expiresAt.toISOString(),
      paid_at: price === 0 ? new Date().toISOString() : null,
    })
    .select('id').single();

  if (error) {
    return json({
      error: error.message.includes('full')
        ? 'Sorry, this outing just filled up.'
        : 'You may already have a spot or a payment in progress.',
    });
  }

  if (price === 0) return json({ free: true });

  const feePercent = Number(Deno.env.get('PLATFORM_FEE_PERCENT') || '10');
  const fee = Math.round(price * feePercent / 100);

  const session = await stripe.checkout.sessions.create({
    mode: 'payment',
    customer_email: user.email,
    line_items: [{
      quantity: 1,
      price_data: {
        currency: 'cad',
        unit_amount: price,
        product_data: { name: event.title },
      },
    }],
    payment_intent_data: {
      application_fee_amount: fee,
      transfer_data: { destination: event.host.stripe_account_id },
      metadata: { signup_id: signup.id },
    },
    metadata: { signup_id: signup.id },
    expires_at: Math.floor(expiresAt.getTime() / 1000),
    success_url: `${SITE_URL}/community.html?paid=1`,
    cancel_url: `${SITE_URL}/community.html?paid=0`,
  });

  await admin.from('community_event_signups')
    .update({ stripe_session_id: session.id }).eq('id', signup.id);

  return json({ url: session.url });
});
