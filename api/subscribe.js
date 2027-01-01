// Email capture with code delivered by email only, so fake addresses get nothing.
// Requires RESEND_API_KEY in Vercel env (resend.com, free tier) with wacoti.com
// verified as a sending domain. Optional SUBSCRIBE_WEBHOOK_URL forwards signups
// to a list provider (Mailchimp/Klaviyo/ConvertKit webhook or Zapier/Make).
export default async function handler(req, res) {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'POST, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type');
  if (req.method === 'OPTIONS') return res.status(200).end();
  if (req.method !== 'POST') return res.status(405).json({ error: 'Method not allowed' });
  const email = (req.body && req.body.email || '').trim().toLowerCase();
  if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) return res.status(400).json({ error: 'Invalid email' });

  const hook = process.env.SUBSCRIBE_WEBHOOK_URL;
  if (hook) {
    try {
      await fetch(hook, { method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, source: 'wacoti.com' }) });
    } catch (e) { console.error('subscribe webhook failed', e); }
  }

  const key = process.env.RESEND_API_KEY;
  if (!key) {
    console.error('RESEND_API_KEY not configured; cannot email promo code');
    return res.status(503).json({ error: 'Email not configured' });
  }
  const from = process.env.EMAIL_FROM || 'WACOTI <hello@wacoti.com>';
  const r = await fetch('https://api.resend.com/emails', {
    method: 'POST',
    headers: { 'Authorization': `Bearer ${key}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({
      from, to: [email],
      subject: 'Your 10% off code — WACOTI',
      html: `<div style="background:#0a0a0a;color:#f0ede6;font-family:monospace;padding:40px">
        <h1 style="color:#c8ff00;letter-spacing:2px">WACOTI</h1>
        <p>You're in. Here's your 10% off first-order code:</p>
        <p style="font-size:28px;letter-spacing:4px;color:#c8ff00">WACOTI10</p>
        <p>Use it at checkout on <a href="https://wacoti.com/#shop" style="color:#c8ff00">wacoti.com</a>. Free shipping on orders over $100.</p>
        <p style="color:#888">We're All Creatives On The Inside.</p></div>`,
      text: 'You are in. Your 10% off first-order code is WACOTI10. Use it at checkout on wacoti.com. Free shipping on orders over $100.',
    }),
  });
  if (!r.ok) {
    console.error('resend failed', r.status, await r.text());
    return res.status(502).json({ error: 'Could not send email' });
  }
  return res.status(200).json({ ok: true });
}
