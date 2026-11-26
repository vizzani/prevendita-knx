import { checkPassword, setSession, clearSession, currentUser, userNames } from './_lib.js';

export default async function handler(req, res) {
  res.setHeader('Cache-Control', 'no-store');
  try {
    if (req.method === 'GET') {
      return res.status(200).json({ user: currentUser(req), users: userNames() });
    }
    if (req.method === 'POST') {
      const { user, password } = req.body || {};
      if (!checkPassword(user, password)) {
        await new Promise(r => setTimeout(r, 600));
        return res.status(401).json({ error: 'Nome o password errati' });
      }
      setSession(res, user);
      return res.status(200).json({ user });
    }
    if (req.method === 'DELETE') {
      clearSession(res);
      return res.status(200).json({ ok: true });
    }
    res.status(405).end();
  } catch (e) {
    res.status(500).json({ error: 'Configurazione mancante: ' + e.message });
  }
}
