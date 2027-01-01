// Email capture. Set SUBSCRIBE_WEBHOOK_URL in Vercel env to forward signups
// to your provider (Mailchimp/Klaviyo/ConvertKit webhook or Zapier/Make).
// Without it, signups are logged only — connect a provider before promoting.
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
        body: JSON.stringify({ email, source: 'wacoti.com', code: 'WACOTI10' }) });
    } catch (e) { console.error('subscribe webhook failed', e); }
  } else {
    console.log('WACOTI signup (no webhook configured):', email);
  }
  return res.status(200).json({ ok: true, code: 'WACOTI10' });
}
