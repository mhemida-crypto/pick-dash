const { put, list, del } = require('@vercel/blob');

module.exports = async (req, res) => {
  if (req.method !== 'POST') return res.status(405).json({ error: 'POST only' });
  if (!process.env.WHC_TOKEN || req.headers['x-token'] !== process.env.WHC_TOKEN)
    return res.status(401).json({ error: 'bad token' });
  try {
    const body = typeof req.body === 'string' ? JSON.parse(req.body) : req.body;
    const incoming = (Array.isArray(body) ? body : [body]).filter(s => s && s.ts && s.data);
    const l = await list({ prefix: 'whc-history' });
    let hist = [];
    const latest = l.blobs.sort((a, b) => new Date(b.uploadedAt) - new Date(a.uploadedAt))[0];
    if (latest) hist = await (await fetch(latest.url + '?t=' + Date.now())).json();
    const byTs = new Map(hist.map(s => [s.ts, s]));
    incoming.forEach(s => byTs.set(s.ts, s));
    const cut = Date.now() - 7 * 864e5;
    hist = [...byTs.values()].filter(s => new Date(s.ts) > cut).sort((a, b) => (a.ts < b.ts ? -1 : 1));
    await put('whc-history.json', JSON.stringify(hist), { access: 'public', addRandomSuffix: true, contentType: 'application/json' });
    if (l.blobs.length) await del(l.blobs.map(b => b.url));
    res.json({ ok: true, snapshots: hist.length });
  } catch (e) {
    res.status(500).json({ error: String(e && e.message || e) });
  }
};
