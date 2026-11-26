# Prevendita KNX – modulo richieste e registro (versione Vercel)

App per Matteo e Pietro: modulo "Richiesta progetto KNX", registro condiviso, checklist di consegna.
I dati restano in un Blob store **privato** di Vercel (un file JSON per richiesta). Accesso con nome e password.

## Pubblicazione (una volta sola)

1. **Progetto**: dalla cartella dell'app
   ```
   npx vercel --scope matteo-s-projects-47a59269
   ```
   Accetta il nome proposto (es. `prevendita-knx`) e le impostazioni predefinite (nessun framework).

2. **Archivio dati**: su vercel.com apri il progetto → Storage → Create → **Blob** → accesso **Private** → collega al progetto.
   Vercel aggiunge da solo la variabile `BLOB_READ_WRITE_TOKEN`.

3. **Variabili** (progetto → Settings → Environment Variables, ambiente Production):
   - `APP_USERS` = `Matteo:passwordMatteo;Pietro:passwordPietro`
     (scegliete voi le password; niente `;` o `:` dentro le password)
   - `AUTH_SECRET` = una stringa casuale lunga almeno 32 caratteri
     (per esempio il risultato di `openssl rand -hex 32`)

4. **Pubblica in produzione**:
   ```
   npx vercel --prod
   ```

## Uso
- Si entra con nome e password. La sessione dura 30 giorni.
- "Nuova richiesta": il modulo mostra solo i campi che servono per la classe scelta.
- "Registro": stato, titolare, dettagli, checklist di consegna. Si aggiorna ogni 30 secondi.
- Per cambiare una password: modificare `APP_USERS` e ripubblicare.

## File
- `index.html` – interfaccia
- `api/login.js` – accesso / uscita
- `api/richieste.js` – lettura, salvataggio, aggiornamento stato/titolare/checklist
- `api/_lib.js` – sessione e archivio Blob
