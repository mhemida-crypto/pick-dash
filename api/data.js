const { list } = require('@vercel/blob');

module.exports = async (req, res) => {
  if (!process.env.WHC_TOKEN || req.headers['x-token'] !== process.env.WHC_TOKEN)
    return res.status(401).json({ error: 'bad token' });
  try {
    const l = await list({ prefix: 'whc-history' });
    const latest = l.blobs.sort((a, b) => new Date(b.uploadedAt) - new Date(a.uploadedAt))[0];
    res.setHeader('Cache-Control', 'no-store');
    if (!latest) return res.json([]);
    res.json(await (await fetch(latest.url + '?t=' + Date.now())).json());
  } catch (e) {
    res.status(500).json({ error: String(e && e.message || e) });
  }
};
