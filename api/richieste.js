import { currentUser, readRec, writeRec, listRecs, okCode } from './_lib.js';

const STATI = ['Nuova', 'Dati mancanti', 'In lavorazione', 'In revisione', 'Consegnata', 'Vinta', 'Persa'];

export default async function handler(req, res) {
  res.setHeader('Cache-Control', 'no-store');
  const user = currentUser(req);
  if (!user) return res.status(401).json({ error: 'Accesso richiesto' });
  try {
    if (req.method === 'GET') {
      const rows = await listRecs();
      rows.sort((a, b) => String(b.creata).localeCompare(String(a.creata)));
      return res.status(200).json({ rows });
    }
    if (req.method === 'POST') {
      const rec = req.body && req.body.rec;
      if (!rec || !okCode(rec.codice) || !['A', 'B', 'C'].includes(rec.classe) || typeof rec.v !== 'object') {
        return res.status(400).json({ error: 'Richiesta non valida' });
      }
      if (JSON.stringify(rec).length > 200000) return res.status(413).json({ error: 'Richiesta troppo grande' });
      const prev = await readRec(rec.codice);
      const out = { ...rec, creata: prev ? prev.creata : new Date().toISOString(), autore: prev ? prev.autore : user, modificataDa: user, aggiornata: new Date().toISOString() };
      if (prev) { out.check = prev.check || {}; }
      await writeRec(out);
      return res.status(200).json({ rec: out });
    }
    if (req.method === 'PATCH') {
      const { codice, stato, titolare, check } = req.body || {};
      if (!okCode(codice)) return res.status(400).json({ error: 'Codice non valido' });
      const rec = await readRec(codice);
      if (!rec) return res.status(404).json({ error: 'Richiesta non trovata' });
      if (stato !== undefined) { if (!STATI.includes(stato)) return res.status(400).json({ error: 'Stato non valido' }); rec.stato = stato; }
      if (titolare !== undefined) rec.titolare = String(titolare).slice(0, 60);
      if (check && typeof check === 'object') {
        rec.check = rec.check || {};
        for (const [k, v] of Object.entries(check)) if (/^v\d$/.test(k)) rec.check[k] = !!v;
      }
      rec.aggiornata = new Date().toISOString(); rec.modificataDa = user;
      await writeRec(rec);
      return res.status(200).json({ rec });
    }
    res.status(405).end();
  } catch (e) {
    res.status(500).json({ error: 'Errore del registro: ' + e.message });
  }
}
