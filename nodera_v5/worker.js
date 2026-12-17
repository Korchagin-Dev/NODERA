// Cloudflare Worker: POST /api/lead -> письмо на i.korchagin@me.com через Resend.
// Секреты (wrangler secret put): RESEND_API_KEY, TURNSTILE_SECRET (необязательно). Переменные: MAIL_FROM (например "NODERA <lead@your-domain.com>"), MAIL_TO.
const esc = s => String(s ?? '').replace(/[&<>"]/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
const json = (o, status = 200) => new Response(JSON.stringify(o), { status, headers: { 'Content-Type': 'application/json' } });

export default {
  async fetch(req, env) {
    const url = new URL(req.url);
    if (url.pathname !== '/api/lead') return env.ASSETS ? env.ASSETS.fetch(req) : new Response('Not found', { status: 404 });
    if (req.method !== 'POST') return json({ ok: false }, 405);

    let d;
    try { d = await req.json(); } catch { return json({ ok: false }, 400); }

    if (d.website) return json({ ok: true });                       // honeypot: тихо игнорируем ботов
    const name = String(d.name || '').trim().slice(0, 200);
    const email = String(d.email || '').trim().slice(0, 200);
    if (!name || !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email) || d.consent !== true) return json({ ok: false, error: 'invalid' }, 422);

    if (env.TURNSTILE_SECRET) {                                      // защита Turnstile (если секрет задан)
      const v = await fetch('https://challenges.cloudflare.com/turnstile/v0/siteverify', {
        method: 'POST', body: new URLSearchParams({ secret: env.TURNSTILE_SECRET, response: String(d['cf-turnstile-response'] || ''), remoteip: req.headers.get('CF-Connecting-IP') || '' })
      }).then(x => x.json()).catch(() => ({}));
      if (!v.success) return json({ ok: false, error: 'captcha' }, 403);
    }

    const rows = [['Имя', name], ['Компания', d.company], ['Email', email], ['Телефон/мессенджер', d.contact], ['Направление', d.topic], ['Задача', d.message],
      ['Получено', new Date().toLocaleString('ru-RU', { timeZone: 'Europe/Moscow' }) + ' (МСК)']];
    const html = rows.map(([k, v]) => `<p><b>${k}:</b><br>${esc(String(v ?? '').slice(0, 5000)).replace(/\n/g, '<br>') || '—'}</p>`).join('');

    const r = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: { Authorization: `Bearer ${env.RESEND_API_KEY}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({ from: env.MAIL_FROM, to: [env.MAIL_TO || 'i.korchagin@me.com'], reply_to: email, subject: 'Новая заявка с сайта NODERA', html })
    });
    return r.ok ? json({ ok: true }) : json({ ok: false }, 502);
  }
};
