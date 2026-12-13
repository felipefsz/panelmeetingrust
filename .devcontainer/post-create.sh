#!/usr/bin/env bash
set -euo pipefail

cd "$(dirname "$0")/.."

echo "== MeetingPanel: instalando dependências Node =="
npm ci

echo "== MeetingPanel: instalando dependências do navegador Playwright =="
sudo npx playwright install-deps chromium
npx playwright install chromium

echo "== MeetingPanel: verificando dependências Rust =="
cargo check --manifest-path rust-server/Cargo.toml

echo "== MeetingPanel: executando teste Python da playlist =="
python3 -m unittest discover -s tests -p test_jwlplaylist_inspector.py

echo
echo "Ambiente de desenvolvimento preparado."
echo "Node: $(node --version)"
echo "npm: $(npm --version)"
echo "PowerShell: $(pwsh --version)"
echo "Rust: $(rustc --version)"
echo "Cargo: $(cargo --version)"
echo "Python: $(python3 --version)"
echo "Chromium do Playwright: instalado"
echo
echo "Os servidores NÃO são iniciados automaticamente."
echo "Terminal 1: PowerShell (porta 9387)"
echo "Terminal 2: Rust (porta 3210)"
echo "Terminal 3: testes e comandos"
