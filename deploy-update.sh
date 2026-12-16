#!/bin/bash
set -e

echo "=== PALAVRINHA PREMIADA - Atualizacao ==="
echo ""

APP_DIR="/opt/palavrinha"

# Check if app directory exists
if [ ! -d "$APP_DIR" ]; then
  echo "ERRO: Diretorio $APP_DIR nao encontrado. Execute a instalacao completa primeiro."
  exit 1
fi

# Stop PM2 processes
echo "[1/6] Parando servicos..."
pm2 stop all 2>/dev/null || true

# Backup current version
echo "[2/6] Fazendo backup..."
BACKUP_DIR="/opt/palavrinha-backup-$(date +%Y%m%d%H%M%S)"
cp -r "$APP_DIR" "$BACKUP_DIR"
echo "  Backup em: $BACKUP_DIR"

# Extract new files
echo "[3/6] Extraindo arquivos atualizados..."
SCRIPT_DIR="$(cd "$(dirname "$0")" && pwd)"

# Update backend
echo "  Atualizando backend..."
cp -r "$SCRIPT_DIR/backend/src" "$APP_DIR/backend/"
cp -r "$SCRIPT_DIR/backend/dist" "$APP_DIR/backend/"
cd "$APP_DIR/backend"
npm install --production 2>/dev/null

# Update frontend
echo "  Atualizando frontend..."
rm -rf "$APP_DIR/frontend/dist"
cp -r "$SCRIPT_DIR/frontend/dist" "$APP_DIR/frontend/"
if [ -d "$SCRIPT_DIR/frontend/public" ]; then
  cp -r "$SCRIPT_DIR/frontend/public" "$APP_DIR/frontend/"
fi

# Update admin
echo "  Atualizando admin..."
rm -rf "$APP_DIR/admin/dist"
cp -r "$SCRIPT_DIR/admin/dist" "$APP_DIR/admin/"

# Fix .env CORS if needed
echo "[4/6] Verificando configuracao..."
if [ -f "$APP_DIR/backend/.env" ]; then
  if ! grep -q "CORS_ORIGIN" "$APP_DIR/backend/.env"; then
    echo 'CORS_ORIGIN=https://palavrinhas2027.com' >> "$APP_DIR/backend/.env"
    echo "  Adicionado CORS_ORIGIN"
  fi
fi

# Rebuild backend
echo "[5/6] Compilando backend..."
cd "$APP_DIR/backend"
npx tsc 2>/dev/null || npm run build 2>/dev/null || true

# Restart services
echo "[6/6] Reiniciando servicos..."
pm2 restart all
pm2 save

echo ""
echo "=== Atualizacao concluida! ==="
echo ""
echo "Verifique o site em: https://palavrinhas2027.com"
echo "Admin: https://adm.palavrinhas2027.com"
echo ""
echo "Comandos uteis:"
echo "  pm2 logs          - Ver logs"
echo "  pm2 status        - Ver status"
echo "  pm2 restart all   - Reiniciar"
