# API Documentation - Palavrinha Premiada

## Base URL

- Desenvolvimento: `http://localhost:3000/api`
- Produção: `https://seudominio.com.br/api`

## Autenticação

Todas as rotas protegidas requerem o header:
```
Authorization: Bearer <token>
```

Tokens de usuário e admin são separados e não intercambiáveis.

## Respostas de Erro

```json
{
  "error": "Mensagem de erro",
  "code": "ERROR_CODE"
}
```

Códigos comuns:
- `VALIDATION_ERROR` (400)
- `AUTHENTICATION_ERROR` (401)
- `FORBIDDEN` (403)
- `NOT_FOUND` (404)
- `CONFLICT` (409)
- `RATE_LIMIT` (429)
- `INTERNAL_ERROR` (500)

## Endpoints

### POST /auth/register

Cadastra novo usuário.

**Body:**
```json
{
  "name": "string (obrigatório)",
  "email": "string (obrigatório)",
  "password": "string (mín. 8 caracteres, obrigatório)",
  "phone": "string (opcional)",
  "cpf": "string (opcional, validado)"
}
```

**Resposta (201):**
```json
{
  "message": "Cadastro realizado com sucesso",
  "user": { "id", "name", "email", "phone", "cpf", "status", "created_at" },
  "token": "jwt_token"
}
```

### POST /auth/login

**Body:**
```json
{
  "email": "string",
  "password": "string"
}
```

**Resposta (200):**
```json
{
  "user": { "id", "name", "email", "phone", "cpf", "status", "created_at" },
  "token": "jwt_token"
}
```

### POST /deposits

Cria depósito PIX.

**Body:**
```json
{
  "amount": 50.00
}
```

**Resposta (201):**
```json
{
  "deposit": {
    "id": "uuid",
    "amount": 50.00,
    "status": "pending",
    "pixQrCode": "qr_code_data",
    "pixCopyPaste": "pix_copy_paste_string",
    "expiresAt": "2024-01-01T00:30:00Z",
    "createdAt": "2024-01-01T00:00:00Z"
  }
}
```

### POST /games/start

Inicia partida.

**Body:**
```json
{
  "gameId": "uuid"
}
```

**Resposta (201):**
```json
{
  "sessionId": "uuid",
  "gameId": "uuid",
  "wordLength": 5,
  "maxAttempts": 6,
  "entryFee": 5.00,
  "timeLimit": 120
}
```

### POST /games/guess

Envia tentativa.

**Body:**
```json
{
  "sessionId": "uuid",
  "guess": "TERMO"
}
```

**Resposta (200):**
```json
{
  "guess": "TERMO",
  "result": [
    { "letter": "T", "status": "correct" },
    { "letter": "E", "status": "present" },
    { "letter": "R", "status": "absent" },
    { "letter": "M", "status": "absent" },
    { "letter": "O", "status": "correct" }
  ],
  "attemptsCount": 1,
  "maxAttempts": 6,
  "status": "playing",
  "score": 0,
  "prizeAmount": 0
}
```

Status possíveis: `playing`, `won`, `lost`, `expired`

### POST /withdrawals

Solicita saque.

**Body:**
```json
{
  "amount": 100.00,
  "pixKeyType": "cpf",
  "pixKey": "12345678900",
  "holderName": "Nome Completo",
  "holderCpf": "123.456.789-00"
}
```

### Admin: POST /admin/deposits/:id/approve

Aprova depósito (requer confirmação prévia do pagamento).

### Admin: POST /admin/deposits/:id/reject

**Body:**
```json
{
  "reason": "Motivo da rejeição"
}
```

### Admin: POST /admin/withdrawals/:id/approve

Aprova e processa saque via PIX.

### Admin: POST /admin/withdrawals/:id/reject

**Body:**
```json
{
  "reason": "Motivo da rejeição"
}
```

Estorna automaticamente o valor para a carteira do usuário.

### Webhooks: POST /webhooks/payment

Recebe notificações do gateway de pagamento.

**Headers:**
```
x-webhook-signature: hmac_sha256_signature
```

Valida assinatura HMAC antes de processar.
