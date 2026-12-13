# Bateria de aceitação multiplataforma

Gerado em: 2026-12-13T00:35:03.465Z
Ambiente atual: linux (x64) · Node v22.16.0

## windows
Ambiente: not-current

| Verificação | Estado |
|---|---|
| Node.js >=20 | pass |
| package.json | pass |
| Cargo.toml | pass |
| Servidor Rust | pass |
| Painel web | pass |
| Overlay OBS | pass |
| Configuração central | pass |
| cargo disponível no ambiente | not-run |
| rustc disponível no ambiente | not-run |
| PowerShell 7 disponível | not-run |
| Inicialização real do servidor e health check | manual |
| Painel + WebSocket + atualização de estado | manual |
| OBS Browser Source e mídia | manual |
| Upload/download e permissões de arquivos | manual |
| Reinício, persistência e recuperação | manual |
| Firewall, bind localhost e encerramento | manual |

Aprovado automaticamente: **não**

## linux
Ambiente: current

| Verificação | Estado |
|---|---|
| Node.js >=20 | pass |
| package.json | pass |
| Cargo.toml | pass |
| Servidor Rust | pass |
| Painel web | pass |
| Overlay OBS | pass |
| Configuração central | pass |
| cargo disponível no ambiente | not-run |
| rustc disponível no ambiente | not-run |
| PowerShell 7 disponível | not-run |
| Inicialização real do servidor e health check | manual |
| Painel + WebSocket + atualização de estado | manual |
| OBS Browser Source e mídia | manual |
| Upload/download e permissões de arquivos | manual |
| Reinício, persistência e recuperação | manual |
| Firewall, bind localhost e encerramento | manual |

Aprovado automaticamente: **não**

## macos
Ambiente: not-current

| Verificação | Estado |
|---|---|
| Node.js >=20 | pass |
| package.json | pass |
| Cargo.toml | pass |
| Servidor Rust | pass |
| Painel web | pass |
| Overlay OBS | pass |
| Configuração central | pass |
| cargo disponível no ambiente | not-run |
| rustc disponível no ambiente | not-run |
| PowerShell 7 disponível | not-run |
| Inicialização real do servidor e health check | manual |
| Painel + WebSocket + atualização de estado | manual |
| OBS Browser Source e mídia | manual |
| Upload/download e permissões de arquivos | manual |
| Reinício, persistência e recuperação | manual |
| Firewall, bind localhost e encerramento | manual |

Aprovado automaticamente: **não**

## Gates de segurança

- Não remover PowerShell nesta fase.
- Não habilitar exposição LAN nesta fase.
- Não declarar release aprovado enquanto verificações manuais estiverem pendentes.
