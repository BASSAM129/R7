#!/usr/bin/env bash
set -euo pipefail

if ! command -v sudo >/dev/null 2>&1; then
  echo "sudo is required"
  exit 1
fi

read -r -p "Domain (example: store.com): " DOMAIN
DOMAIN="${DOMAIN,,}"
if [[ -z "${DOMAIN}" ]]; then
  echo "Domain is required"
  exit 1
fi

read -r -p "Git repo URL (https://github.com/user/repo.git): " REPO_URL
if [[ -z "${REPO_URL}" ]]; then
  echo "Repo URL is required"
  exit 1
fi

read -r -p "App directory on server (default: /var/www/r7-store): " APP_DIR
APP_DIR="${APP_DIR:-/var/www/r7-store}"

read -r -p "App port (default: 3000): " APP_PORT
APP_PORT="${APP_PORT:-3000}"

read -r -p "Supabase URL: " SUPABASE_URL
read -r -p "Supabase ANON key: " SUPABASE_ANON
read -r -p "Discord Webhook URL 1 (optional): " DISCORD_WEBHOOK_1
read -r -p "Discord Webhook URL 2 (optional): " DISCORD_WEBHOOK_2

if [[ -z "${SUPABASE_URL}" || -z "${SUPABASE_ANON}" ]]; then
  echo "Supabase URL and ANON key are required"
  exit 1
fi

sudo apt update
sudo apt -y upgrade
sudo apt -y install git nginx ufw ca-certificates curl gnupg

sudo ufw allow OpenSSH || true
sudo ufw allow 'Nginx Full' || true
sudo ufw --force enable || true

if ! command -v node >/dev/null 2>&1 || ! node -v | grep -qE '^v20\.'; then
  curl -fsSL https://deb.nodesource.com/setup_20.x | sudo -E bash -
  sudo apt -y install nodejs
fi

sudo npm i -g pm2

sudo mkdir -p "${APP_DIR}"
sudo chown -R "${USER}:${USER}" "${APP_DIR}"

if [[ -d "${APP_DIR}/.git" ]]; then
  git -C "${APP_DIR}" fetch --all
  git -C "${APP_DIR}" reset --hard origin/main || git -C "${APP_DIR}" reset --hard origin/master
else
  git clone "${REPO_URL}" "${APP_DIR}"
fi

cd "${APP_DIR}/web"

cat > .env.production <<EOF
NEXT_PUBLIC_SUPABASE_URL=${SUPABASE_URL}
NEXT_PUBLIC_SUPABASE_ANON_KEY=${SUPABASE_ANON}
NEXT_PUBLIC_CURRENCY=SAR
NEXT_PUBLIC_SITE_URL=https://${DOMAIN}

DISCORD_WEBHOOK_URL_1=${DISCORD_WEBHOOK_1}
DISCORD_WEBHOOK_URL_2=${DISCORD_WEBHOOK_2}

RESEND_API_KEY=
EMAIL_FROM=
STRIPE_SECRET_KEY=
STRIPE_WEBHOOK_SECRET=
SUPABASE_SERVICE_ROLE_KEY=
EOF

npm ci
npm run build

sudo tee "/etc/nginx/sites-available/r7-store" >/dev/null <<EOF
server {
  server_name ${DOMAIN} www.${DOMAIN};

  location / {
    proxy_pass http://127.0.0.1:${APP_PORT};
    proxy_http_version 1.1;
    proxy_set_header Host \$host;
    proxy_set_header X-Forwarded-Proto \$scheme;
    proxy_set_header X-Forwarded-For \$proxy_add_x_forwarded_for;
    proxy_set_header Upgrade \$http_upgrade;
    proxy_set_header Connection "upgrade";
  }
}
EOF

sudo ln -sf /etc/nginx/sites-available/r7-store /etc/nginx/sites-enabled/r7-store
sudo rm -f /etc/nginx/sites-enabled/default || true
sudo nginx -t
sudo systemctl reload nginx

pm2 delete r7-store >/dev/null 2>&1 || true
pm2 start "bash -lc 'cd \"${APP_DIR}/web\" && set -a && source .env.production && set +a && NODE_ENV=production npm run start -- -p ${APP_PORT}'" --name r7-store
pm2 save
pm2 startup | tail -n 1 | bash || true

sudo apt -y install certbot python3-certbot-nginx
sudo certbot --nginx -d "${DOMAIN}" -d "www.${DOMAIN}" --non-interactive --agree-tos -m "admin@${DOMAIN}" || true

echo ""
echo "Done:"
echo "https://${DOMAIN}"
