import Stripe from 'npm:stripe@17';
import { admin, stripe } from '../_shared/common.ts';

const cryptoProvider = Stripe.createSubtleCryptoProvider();

Deno.serve(async (req) => {
  const signature = req.headers.get('Stripe-Signature');
  const body = await req.text();

  let event;
  try {
    event = await stripe.webhooks.constructEventAsync(
      body, signature!, Deno.env.get('STRIPE_WEBHOOK_SIGNING_SECRET')!,
      undefined, cryptoProvider
    );
  } catch (err) {
    return new Response((err as Error).message, { status: 400 });
  }

  const session = event.data.object as Stripe.Checkout.Session;
  const signupId = session.metadata?.signup_id;

  if (signupId && (event.type === 'checkout.session.completed' ||
                   event.type === 'checkout.session.async_payment_succeeded')) {
    if (session.payment_status === 'paid') {
      await admin.from('community_event_signups').update({
        status: 'paid',
        paid_at: new Date().toISOString(),
        stripe_payment_intent_id: session.payment_intent as string,
      }).eq('id', signupId);
    }
  }

  if (signupId && event.type === 'checkout.session.expired') {
    await admin.from('community_event_signups')
      .delete().eq('id', signupId).eq('status', 'pending');
  }

  return Response.json({ received: true });
});
