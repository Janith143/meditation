# Deploying to meditation.clzz.lk

This is a **Next.js 16 app** (React server components + API routes). It requires a
**Node.js 20+ runtime** — it will NOT run on plain PHP/Apache shared hosting.
The database is **Hostinger MySQL** (already provisioned and tested).

Pick ONE hosting path below.

---

## 0. Production environment variables

The app reads these from `.env` (git-ignored — you create it on the server) or from
your host's environment-variables UI. **Never commit real secrets.**

```
DATABASE_URL="mysql://<DB_USER>:<DB_PASSWORD>@srv1875.hstgr.io:3306/<DB_NAME>"
# Generate each secret with: node -e "console.log(require('crypto').randomBytes(48).toString('base64url'))"
JWT_SECRET="<generate-a-long-random-string>"
SEED_SECRET="<generate-a-long-random-string>"

# Your real admin (used once by /api/seed). Use YOUR phone in full E.164 form.
SEED_ADMIN_ID="ADMIN"
SEED_ADMIN_PHONE="+9477XXXXXXX"
SEED_ADMIN_NAME="Site Admin"

# Optional — real SMS. If omitted, SMS is simulated (logged, not sent).
# TWILIO_ACCOUNT_SID=""
# TWILIO_AUTH_TOKEN=""
# TWILIO_PHONE_NUMBER="+1XXXXXXXXXX"

NODE_ENV="production"
PORT="3000"
```

Generate fresh `JWT_SECRET` / `SEED_SECRET` values for production and keep them secret — never commit real values (the real ones live only in the server's `.env`, which is git-ignored).

---

## Path A — Hostinger VPS (recommended, most reliable for Next.js)

Assumes Ubuntu with root/SSH.

1. **Install Node 20 + PM2** (once):
   ```bash
   curl -fsSL https://deb.nodesource.com/setup_20.x | sudo -E bash -
   sudo apt-get install -y nodejs
   sudo npm i -g pm2
   ```
2. **Get the code** onto the server (git clone or upload). Then:
   ```bash
   cd /var/www/meditation
   nano .env            # paste the block from section 0
   npm ci
   npx prisma generate
   npx prisma db push   # syncs schema to MySQL (first deploy only / after schema changes)
   npm run build
   pm2 start "npm run start" --name meditation
   pm2 save && pm2 startup    # keep it running after reboot
   ```
   The app now listens on `http://127.0.0.1:3000`.
3. **nginx reverse proxy** for the subdomain — create `/etc/nginx/sites-available/meditation`:
   ```nginx
   server {
     listen 80;
     server_name meditation.clzz.lk;
     location / {
       proxy_pass http://127.0.0.1:3000;
       proxy_http_version 1.1;
       proxy_set_header Upgrade $http_upgrade;
       proxy_set_header Connection 'upgrade';
       proxy_set_header Host $host;
       proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
       proxy_set_header X-Forwarded-Proto $scheme;
       proxy_cache_bypass $http_upgrade;
     }
   }
   ```
   ```bash
   sudo ln -s /etc/nginx/sites-available/meditation /etc/nginx/sites-enabled/
   sudo nginx -t && sudo systemctl reload nginx
   ```
4. **DNS:** in Hostinger, add an **A record** for `meditation` under the `clzz.lk` zone
   pointing to your VPS IP.
5. **HTTPS:** `sudo apt-get install -y certbot python3-certbot-nginx && sudo certbot --nginx -d meditation.clzz.lk`

**Redeploys later:** `git pull && npm ci && npx prisma generate && npm run build && pm2 restart meditation`

---

## Path B — Hostinger shared hosting "Node.js App" (hPanel)

Only if your plan has **hPanel → Advanced → Node.js** (Passenger). If you don't see it,
use Path A (a VPS).

1. hPanel → **Node.js** → **Create application**:
   - Node version: **20+**
   - Application root: the folder you'll upload to (e.g. `meditation`)
   - Application URL: `meditation.clzz.lk`
   - Application startup file: `node_modules/.bin/next` **won't work with Passenger** —
     instead use a tiny `server.js` (see note below) OR run `next start` via the panel's
     "custom start command". If your panel only allows a startup file, create `server.js`:
     ```js
     const { createServer } = require("http");
     const next = require("next");
     const app = next({ dev: false });
     const handle = app.getRequestHandler();
     app.prepare().then(() => {
       createServer((req, res) => handle(req, res)).listen(process.env.PORT || 3000);
     });
     ```
     and set the startup file to `server.js`.
2. Add the **environment variables** from section 0 in the Node.js app's "Environment variables" panel.
3. Upload the project (File Manager or SFTP), then in the panel's terminal / "Run NPM install":
   ```bash
   npm ci
   npx prisma generate
   npx prisma db push
   npm run build
   ```
4. **Restart** the Node.js app from hPanel.
5. Point the `meditation` subdomain to this app (hPanel usually wires this when you set the Application URL; otherwise add the subdomain + A record).

---

## 1. First-run: create your admin (both paths)

After the site is live and `npx prisma db push` has run:

1. **Clear any leftover test data** (run once, from the project dir on the server):
   ```bash
   node scripts/reset-db.mjs
   ```
2. **Create your admin** via the guarded seed endpoint (uses `SEED_ADMIN_*` env vars):
   ```bash
   curl -X POST -H "x-seed-secret: <SEED_SECRET>" https://meditation.clzz.lk/api/seed
   ```
3. **Log in** at `https://meditation.clzz.lk/login` with your admin **ID + phone**.
   On this first login you set the admin **password** (it's saved for next time).
4. In the admin panel, **add teachers** (with their real phones) and **schedule courses**.

---

## Security checklist before go-live
- [ ] Ran `node scripts/reset-db.mjs` to remove all test accounts (including the test
      `ADMIN-1` whose password was set during setup).
- [ ] `JWT_SECRET` and `SEED_SECRET` are the production values in section 0 (not the dev ones).
- [ ] `SEED_ADMIN_PHONE` is your real phone before seeding.
- [ ] HTTPS is enabled (secure cookies require it in production).
- [ ] (Optional) Twilio credentials set if you want real SMS.
