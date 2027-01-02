# UniFix API Contract (for the frontend)

Audience: Victor (frontend). You should not need to read backend code to integrate.
Status: **Revision 3 (2026-11-17), updated 2026-11-19.** §1–§7 are **implemented** (Batch 1: Issues #1, #2, #4, #3). §8–§10 are implemented by Issues #5–#7, and §11 by Issue #8. Each section names the issue that delivers it. Once an issue merges, the live OpenAPI schema at `/api/v1/openapi.json` (Swagger UI `/api/v1/docs`) is authoritative for that issue's endpoints, and this document is updated in the same PR.

Revision 3 changes:

- Session list and revoke endpoints.
- No automatic dispute timeout; disputes carry SLA dates instead.
- The demo FX rate is flagged in every response and receipt (F26).

Revision 2 changes:

- All fields are **snake_case**.
- Refresh tokens move to an **HttpOnly cookie** with CSRF protection.
- WebSockets authenticate with **single-use tickets**.
- Money is **integers** with explicit currency or asset.
- New escrow actions: completion signature, extend, cancellation request, concessions.

**§13 lists every change the frontend needs**, with file and line references.

---

## 1. Base URL, versioning, deployment topology

| | Local | Production |
|---|---|---|
| REST base | `http://localhost:8000/api/v1` | `https://api.<domain>/api/v1` |
| WebSocket base | `ws://localhost:8000/api/v1` | `wss://api.<domain>/api/v1` |
| Frontend origin | `http://localhost:3000` | `https://app.<domain>` |

**Same-site requirement.** The refresh cookie is `SameSite=Strict`, so the frontend and API must share a registrable domain: e.g. `app.unifix.ng` + `api.unifix.ng`, or the API proxied under the frontend origin via a rewrite at the host. `localhost:3000` and `localhost:8000` are same-site.

`*.vercel.app` preview URLs are **cross-site** to any other domain, because `vercel.app` is on the Public Suffix List. Previews must either use the rewrite proxy or a custom preview domain.

## 2. Conventions

- **snake_case everywhere:** request bodies, response bodies and query parameters. Unknown fields are rejected with `422`, so a camelCase field name fails loudly instead of being ignored.
- **Enum values are `UPPER_SNAKE_CASE`.** Slugs (categories, campuses) are lowercase-kebab data identifiers.
- **IDs** are UUID strings. **Timestamps** are RFC 3339 UTC (`2026-11-17T10:30:00Z`). **Dates** are `YYYY-MM-DD`. **On-chain deadlines** are Unix seconds (integers).
- **Fiat money:** an integer in **minor units** plus an ISO 4217 code, e.g. `{"total_minor": 3500000, "currency": "NGN"}` = ₦35,000.00. Never a float.
- **Token money:** an integer string in **base units**, e.g. `"asset_amount": "212121213"`, always alongside an `asset` object `{code, issuer, sac_contract_id, decimals}`. 21.2121213 USDC is shown as `asset_amount / 10^decimals`; use BigInt or a decimal library, not `Number`.
- **Network fees:** `fee_stroops` as an integer string (XLM).
- **Pagination:** list endpoints return a **JSON array**. Params `limit` (default 20, max 100) and `offset`. Headers `X-Total-Count`, plus `X-Next-Offset` when another page exists. Message history uses `before=<message_id>`.
- **Idempotency:** `Idempotency-Key: <uuid>` on POSTs. On 💰 routes the server stores the result: same key and body replays the response; same key with a different body returns `409 IDEMPOTENCY_KEY_REUSED`. Generate **one key per user action** and reuse it on retries.
- **Request ID:** every response carries `X-Request-ID`.

## 3. Errors

```json
{ "detail": "This quote has already been accepted.", "code": "QUOTE_NOT_PENDING",
  "request_id": "…", "errors": [{ "field": "labour_minor", "message": "Must be ≥ 0" }] }
```

`detail` is always a string. `errors` appears only on 422.

| Status | Meaning |
|---|---|
| 400 | Malformed request (bad XDR, wrong network) |
| 401 | Missing, invalid or expired access token → refresh once, then retry |
| 403 | Role not allowed, account suspended, or CSRF/Origin check failed (`CSRF_REJECTED`) |
| 404 | Not found **or not visible to you** |
| 409 | State conflict (`BOOKING_INVALID_TRANSITION`, `ACTIVE_BOOKING_EXISTS`, `REFRESH_RACE`, `TX_EXPIRED`, …) |
| 413 / 415 | Upload too large / unsupported type |
| 422 | Validation failed (`errors[]`) |
| 429 | Rate limited (`Retry-After`) |
| 502 / 503 | Stellar RPC/Horizon unavailable. Safe to retry; no state changed |

## 4. Authentication and sessions — Issue 1

### 4.1 Token model

| Token | Where it lives | Lifetime | Sent as |
|---|---|---|---|
| Access token (JWT) | **JavaScript memory only.** Not localStorage or sessionStorage | 15 min | `Authorization: Bearer <token>` on every API call |
| Refresh token (opaque, 256-bit) | **HttpOnly cookie** set by the API; JavaScript cannot read it | 14 days idle, 30 days absolute; rotated on every use | Automatically by the browser, **only** to `/api/v1/auth/*` |

**Refresh cookie attributes:**

| Attribute | Production | Development (`ENV=development`) |
|---|---|---|
| Name | `__Secure-unifix_rt` | `unifix_rt` |
| `HttpOnly` | yes | yes |
| `Secure` | yes | no (plain `http://localhost`) |
| `SameSite` | `Strict` | `Strict` |
| `Path` | `/api/v1/auth` | `/api/v1/auth` |
| `Domain` | not set (host-only, API host) | not set |
| `Max-Age` | remaining absolute lifetime | same |

The server refuses to start in production with `Secure` disabled.

### 4.2 CSRF protection

Only the routes that **read the cookie** (`/auth/refresh`, `/auth/logout`) or **set it** (`/auth/login`, `/auth/register`) are exposed to CSRF. Every other route needs the `Authorization` header, which browsers never attach automatically.

The cookie routes require **all** of the following:

1. **`Origin` header present and in the `CORS_ORIGINS` allowlist.** Missing or foreign `Origin` → `403 CSRF_REJECTED`.
2. **The header `X-CSRF-Protection: 1`.** A custom header makes the browser send a CORS preflight. The preflight succeeds only for allowlisted origins, so a hostile page cannot send it.
3. **The cookie's `SameSite=Strict`**, so cross-site requests do not carry it at all.

### 4.3 CORS

- `allow_origins` is an explicit list (`CORS_ORIGINS`). A wildcard is refused at startup, because credentials are enabled.
- `allow_credentials = true`.
- Methods: `GET, POST, PATCH, PUT, DELETE`.
- Allowed request headers: `Authorization, Content-Type, Idempotency-Key, X-Request-ID, X-CSRF-Protection`.
- Exposed headers: `X-Total-Count, X-Next-Offset, X-Request-ID, Retry-After`.
- Preflight max-age: 600 s.

### 4.4 Rotation and reuse detection

- Every `/auth/refresh` issues a new refresh cookie and invalidates the presented one.
- Presenting an **already-rotated** token is treated as theft. The whole session family is revoked, the cookie is cleared, the response is `401`, and an audit event `auth.refresh_reuse_detected` is written.
- **Multi-tab race grace:** two tabs may refresh with the same cookie at the same moment. If the presented token was rotated **less than 30 s ago** and its successor is unused, the server returns `409 REFRESH_RACE` without revoking anything. The browser's cookie jar already holds the successor, so the client simply retries once after ~300 ms.
- Logout, logout-all, password change, password reset and suspension revoke the relevant families immediately. The access tokens of revoked sessions stop working on their next request.

### 4.5 Endpoints

| Method | Path | Auth | Body | Response |
|---|---|---|---|---|
| POST | `/auth/register` | Origin + CSRF header | `{name, email, password, role: "CUSTOMER"\|"PROFESSIONAL", city, country: "NG"\|"GH", campus_id?, professional?}` | `201 AuthResponse` + `Set-Cookie` |
| POST | `/auth/login` | Origin + CSRF header | `{email, password}` | `200 AuthResponse` + `Set-Cookie` |
| POST | `/auth/refresh` | cookie + Origin + CSRF header | — | `200 AuthResponse` + rotated `Set-Cookie` |
| POST | `/auth/logout` | cookie + Origin + CSRF header | — | `204` + cookie cleared |
| POST | `/auth/logout-all` | Bearer | — | `204` + cookie cleared |
| GET | `/auth/sessions` | Bearer | — | `Session[]` = `{id, created_at, last_used_at, user_agent, ip_hint, current}` |
| DELETE | `/auth/sessions/{id}` | Bearer | — | `204` (revokes that session; own sessions only) |
| GET | `/auth/me` | Bearer | — | `User` |
| PATCH | `/auth/me` | Bearer | `{name?, city?, campus_id?, phone?}` | `User` |
| POST | `/auth/change-password` | Bearer | `{current_password, new_password}` | `204` (other sessions revoked) |
| POST | `/auth/verify-email/request` | Bearer | — | `202` |
| POST | `/auth/verify-email/confirm` | — | `{token}` | `200 User` |
| POST | `/auth/password-reset/request` | — | `{email}` | `202` (always) |
| POST | `/auth/password-reset/confirm` | — | `{token, new_password}` | `204` (all sessions revoked) |
| PATCH | `/admin/users/{id}/status` | Bearer (admin) | `{status, reason}` | `User` |

```ts
AuthResponse = { access_token: string; token_type: "Bearer"; expires_in: number /* seconds */; user: User }
User = { id; name; email; role: "CUSTOMER"|"PROFESSIONAL"|"ADMIN"; status: "ACTIVE"|"SUSPENDED"|"DEACTIVATED";
         email_verified: boolean; city: string | null; country: "NG"|"GH"; phone: string | null; created_at;
         campus: Campus | null; professional_id: string | null;    // added by Issue 2
         wallet_address: string | null; wallet_verified: boolean }  // added by Issue 5
Session = { id; created_at; last_used_at; user_agent: string | null; ip_hint: string | null; current: boolean }
```

The refresh token is **never** in a response body.

Email links point to `${FRONTEND_BASE_URL}/verify-email?token=…` and `${FRONTEND_BASE_URL}/reset-password?token=…`; the frontend posts the token to the matching `/confirm` route.

Login lockout: 5 failed attempts for an email (registered or not) lock that email for 15 minutes (`429`, generic message, `Retry-After`). Auth routes are also rate-limited per client IP.

Timestamps are returned as RFC 3339 with an explicit `+00:00` offset (UTC).

The `professional` object in `register` (`category_slug, headline, bio, area, coverage, years_experience, starting_price_minor, currency, availability, skills`) is processed from Issue 2. It is processed atomically: if the profile is invalid (e.g. unknown category), no account is created. Sending it with role `CUSTOMER` is a 422.

### 4.6 Frontend session flow

```
App load ─► POST /auth/refresh (credentials: "include", X-CSRF-Protection: 1)
            ├─ 200 → keep access_token in memory, render signed-in
            └─ 401 → signed out
API call ─► Authorization: Bearer <in-memory token>
            └─ 401 → single-flight refresh (navigator.locks "unifix-refresh") → retry once
                      └─ 409 REFRESH_RACE → wait 300 ms → refresh again
Sign in / up ─► POST /auth/login|register (credentials: "include", X-CSRF-Protection: 1)
Sign out ─► POST /auth/logout (credentials: "include", X-CSRF-Protection: 1) → drop in-memory token
```

Use `fetch(url, { credentials: "include" })` for the four cookie routes. Sending it on every call is also fine.

## 5. Campuses, categories, professionals, uploads — Issue 2

| Method | Path | Notes |
|---|---|---|
| GET | `/campuses?country&q` | `Campus[]` = `{id, slug, name, short_name, city, state, country}` |
| POST / PATCH | `/admin/campuses[/{id}]` | Admin: create / update / deactivate a campus |
| POST / PATCH | `/admin/categories[/{id}]` | Admin: create / update / disable a category (one level of nesting) |
| GET | `/categories` | `Category[]` = `{id, slug, name, parent_id, description}` |
| GET | `/professionals` | Query: `q, category, campus, city, availability (NOW\|TODAY), min_rating, verified_only, sort (BEST\|NEAREST\|MOST_JOBS\|EXPERIENCE), lat, lng, limit, offset` |
| GET | `/professionals/{id}` | Public `Professional` |
| POST / GET | `/professionals/me` | Create once / read own (includes private verification details) |
| PATCH | `/professionals/{id}` | Owner: `{headline, bio, availability, starting_price_minor, skills, coverage, area, category_slugs?, campus_ids?, languages?, years_experience?}` |
| POST | `/professionals/me/portfolio` | `{title, caption, category_id?, image_file_id}` |
| PATCH / DELETE | `/professionals/me/portfolio/{item_id}` | |
| POST | `/professionals/me/verifications` | `{type: "IDENTITY"\|"TRADE"\|"PHONE", file_ids, note?}` |
| GET | `/admin/verifications?status=PENDING` | Admin |
| POST | `/admin/verifications/{id}/decision` | Admin: `{decision: "VERIFIED"\|"REJECTED", reason?}` |
| POST | `/uploads` | `multipart/form-data`: `file`, `purpose` → `FileRef` |
| GET | `/files/{id}` | Streams the file if visible to the caller |

```ts
Professional = {
  id; user_id; name; avatar_url: string | null; category: string; categories: string[];
  headline; bio; city; area; country; campuses: { id; name; short_name }[];
  distance_km: number | null; coverage: string[]; skills: string[]; languages: string[];
  rating: number; review_count: number; completed_jobs: number; years_experience: number;
  verification: { identity: boolean; trade: boolean; phone: boolean };
  verification_status: "NOT_SUBMITTED"|"PENDING"|"VERIFIED"|"REJECTED";
  availability: "NOW"|"TODAY"|"THIS_WEEK"|"UNAVAILABLE"; response_minutes: number | null;
  starting_price_minor: number; currency: "NGN"|"GHS";
  portfolio: { id; title; caption; image_url; category_id: string | null }[];
  rating_breakdown: { quality; punctuality; communication; professionalism; value };
  joined_at;
}
FileRef = { id; url; signed_url: string | null; name; content_type; size; width: number | null; height: number | null; purpose }
ProfessionalPrivateOut = Professional & { is_listed: boolean; latitude: string | null; longitude: string | null;
                                          verifications: { id; type; status; note; files: FileRef[]; submitted_at;
                                                           reviewed_at; rejection_reason }[] }
```

Implementation notes (Issue #2):

- **Discovery filters:**
  - `category` matches the primary category **or** any additional category; a parent slug also matches its sub-categories.
  - Unknown `category`/`campus` slugs return `[]`.
  - `availability=TODAY` includes `NOW`.
- **Search:** `q` runs a full-text search over headline, bio, area, city and skills, plus a name match.
- **Sorting:**
  - `BEST` is a Bayesian average, so 4.6★ from 40 reviews outranks 5★ from 2.
  - `NEAREST` uses `lat`/`lng`, else the `campus` filter's centroid, else the caller's campus. Distance is measured to the professional's approximate point, or else to their nearest served campus.
- **Verification:**
  - `verification_status` becomes `VERIFIED` once the **IDENTITY** check is approved.
  - `PENDING` while any check awaits review, `REJECTED` when all submitted checks were rejected.
  - IDENTITY and TRADE require at least one `VERIFICATION_DOCUMENT` upload; PHONE may have none (reviewed manually).
  - Rejection requires a reason.
- **Locations:** professional coordinates are rounded to 2 decimals (~1 km) before storage and only appear in `ProfessionalPrivateOut`.
- **`User` additions:** `User` now also has `avatar_url`, `campus` and `professional_id`. `PATCH /auth/me` accepts `campus_id` and `avatar_file_id` (an `AVATAR` upload of yours); `null` clears either.
- **`GET /files/{id}` response headers:** `Content-Security-Policy: default-src 'none'; sandbox`; `Content-Disposition: attachment` for PDFs; `Cache-Control: private, no-store` for private files.

`rating` and the breakdown values are display averages (`number`, 2 decimals). They are not money.

**Upload purposes:**

| Purpose | Types | Max | Visibility |
|---|---|---|---|
| `AVATAR`, `PORTFOLIO` | jpeg/png/webp | 5 MB | public |
| `REQUEST_MEDIA`, `MESSAGE_ATTACHMENT`, `COMPLETION_EVIDENCE`, `DISPUTE_EVIDENCE` | jpeg/png/webp | 10 MB | private |

Who may upload:

- `PORTFOLIO`, `VERIFICATION_DOCUMENT` and `COMPLETION_EVIDENCE`: professionals.
- `REQUEST_MEDIA`: customers.
- `MESSAGE_ATTACHMENT`: both customers and professionals.
- `AVATAR`: anyone.

Uploads are rate-limited per user (`429`). The type is detected from the file's bytes; a mismatched or unreadable file returns `415`.
| `VERIFICATION_DOCUMENT` | jpeg/png/webp/pdf | 10 MB | owner + admins only |

- Images are re-encoded, which strips EXIF and GPS.
- For a private file, use `signed_url` (5-minute expiry) in `<img>` tags, or fetch `url` with the Bearer header.

## 6. Conversations, messages, real-time, calls — Issue 4

| Method | Path | Body / Query | Response |
|---|---|---|---|
| GET | `/conversations` | `limit, offset` | `ConversationSummary[]` |
| POST | `/conversations` | `{professional_id}` | `201 Conversation` (or `200` with the existing direct thread) |
| GET | `/conversations/{id}` | `messages_limit` | `ConversationDetail` |
| GET | `/conversations/{id}/messages` | `before` or `after` (message id), `limit` ≤ 200 | `Message[]`, oldest first. `before` pages back; `after` returns what you missed while disconnected |
| POST | `/conversations/{id}/messages` | `{body, attachment_file_id?, client_message_id?}` | `201 Message` |
| POST | `/conversations/{id}/read` | `{last_read_message_id}` | `204` |
| POST | `/conversations/{id}/report` | `{reason, details?, message_id?}` | `201` |
| POST | `/ws/tickets` | `{scope: "CONVERSATION", conversation_id}` | `201 {ticket, expires_at, ws_path}` |
| POST | `/calls/sessions` | `{conversation_id}` | `201 {session_id, status: "RINGING", ice_servers}` |
| POST | `/calls/sessions/{id}/end` | `{reason?}` | `CallSession` |

```ts
Conversation = { id; customer_id; professional_id; booking_id: string | null; service_request_id: string | null;
                 last_message_at; last_message_preview; unread_for: string[] }
ConversationSummary = { conversation; professional: Professional; customer: PublicUser; unread: boolean }
ConversationDetail  = ConversationSummary & { messages: Message[]; quotes: Quote[] }
Message = { id; conversation_id; sender_id: string | null; kind: "TEXT"|"IMAGE"|"QUOTE"|"SYSTEM";
            body; quote_id: string | null; attachment: FileRef | null; created_at; read_at: string | null }
PublicUser = { id; name; avatar_url: string | null; city; campus: Campus | null }
```

### 6.1 WebSocket authentication (single-use tickets)

The access token is never put in a WebSocket URL.

1. `POST /ws/tickets {scope: "CONVERSATION", conversation_id}` with the Bearer header. The server checks membership and returns `{ticket, expires_at, ws_path: "/ws/conversations/{id}"}`. A ticket:
   - is 256-bit random;
   - is stored only as a hash;
   - is valid for **30 seconds**;
   - is **single-use**;
   - is bound to your user, your session and that conversation.
2. Connect immediately to `wss://…/api/v1/ws/conversations/{id}?ticket=<ticket>`.
3. Before accepting the connection, the server:
   - checks the `Origin` header against the allowlist (protection against cross-site WebSocket hijacking);
   - consumes the ticket atomically (a second use fails);
   - checks the ticket's scope matches the path;
   - checks the session is not revoked and the user is `ACTIVE`;
   - re-checks membership.
4. While connected, the server re-validates the session every 60 s and closes the connection when it is revoked. Connections also close after **1 hour** with code `4000`; fetch a new ticket and reconnect.
5. Every reconnect needs a **new ticket**.

**Close codes:**

| Code | Meaning | Client action |
|---|---|---|
| `1013` | Too slow to read events | Reconnect with a new ticket and fetch `GET …/messages?after=<last id>` |
| `4000` | Re-authentication due (max lifetime) | New ticket, reconnect |
| `4401` | Ticket invalid, expired or already used, or session revoked | Refresh the access token, new ticket, reconnect |
| `4403` / `4404` | Origin rejected / no access | Do not retry |
| `4429` | Too many frames | Back off |
| `1011` | Server error | Back off, then reconnect |

Server → client frames:

```json
{ "type": "MESSAGE_CREATED", "conversation_id": "…", "data": { /* Message */ } }
{ "type": "MESSAGE_READ", "data": { "user_id": "…", "last_read_message_id": "…", "at": "…" } }
{ "type": "TYPING", "data": { "user_id": "…" } }
{ "type": "QUOTE_CREATED" | "QUOTE_UPDATED", "data": { /* Quote */ } }
{ "type": "BOOKING_UPDATED", "data": { "booking_id": "…", "status": "…" } }
{ "type": "CALL_OFFER" | "CALL_ANSWER" | "CALL_ICE" | "CALL_END", "data": { "session_id": "…", "from": "…", "payload": {} } }
{ "type": "PONG" }
```

Client → server: `{"type": "TYPING"}`, `{"type": "READ", "last_read_message_id": "…"}`, `{"type": "PING"}`, `{"type": "CALL_OFFER"|"CALL_ANSWER"|"CALL_ICE"|"CALL_END", "session_id": "…", "payload": {…}}`. Send chat messages over REST.

Implementation notes (Issue #4):

- **Delivery and ordering.**
  - Messages are persisted before they are delivered.
  - Within a conversation, message order is the commit order.
  - After any reconnect, fetch `?after=<last message id you saw>` to catch up. The socket is best-effort and history is authoritative.
- **Error frames.** A bad frame never closes the socket. The server replies `{"type": "ERROR", "data": {"code", "detail"}}`, with codes such as `UNKNOWN_TYPE`, `INVALID_FRAME`, `INVALID_SIGNAL` and `CALL_NOT_ACTIVE`.
- **Who can start a conversation.** Only customers can start one, and only with a listed, active professional. A conversation started again returns `200` with the existing thread.
- **Unread state and read receipts.** `unread` and `unread_for` count messages from the *other* participant (or system messages) after your read pointer. `read_at` on your own messages is set once the other participant's pointer passes them.
- **Attachments.** `attachment_file_id` must be your own `MESSAGE_ATTACHMENT` upload. Both participants can then read it (via Bearer or its `signed_url`); nobody else can.
- **Calls.**
  - Lifecycle: `POST /calls/sessions` (`RINGING`) → caller sends `CALL_OFFER` → callee sends `CALL_ANSWER` (`ACTIVE`) → `CALL_ICE` from both → `CALL_END` (or `POST /calls/sessions/{id}/end`).
  - If the callee ends a ringing call it becomes `DECLINED`. Unanswered calls become `MISSED` after 45 s.
  - Only one live call per conversation (`409 CALL_IN_PROGRESS`). Signal payloads are capped at 16 KB.
- **Rate limits.** 60 messages per minute per user; 30 inbound WebSocket frames per 10 s per connection (`4429`).
- **Deployment limit.** Real-time fan-out is in-process, so the API must run as **one instance**. Several instances need the PostgreSQL LISTEN/NOTIFY hub described in ARCHITECTURE §9.

Calls: the backend handles session state and relays signaling only. `ice_servers` are public STUN servers. No TURN server is provided.

## 7. Service requests, quotes, bookings — Issue 3

| Method | Path | Who | Body → Response |
|---|---|---|---|
| POST | `/service-requests` | customer | `{category_id, title, description, item?, campus_id?, location_text?, preferred_start?, preferred_end?, media_file_ids?, target_professional_id?, estimate_minor?, estimate_currency?}` → `201 ServiceRequest` |
| GET | `/service-requests/mine` | customer | `ServiceRequest[]` |
| GET | `/service-requests/feed` | professional | `ServiceRequest[]` (approximate location only) |
| GET | `/service-requests/{id}` | owner / eligible professional | `ServiceRequest` |
| POST | `/service-requests/{id}/respond` | professional | `{message}` → `201 Conversation` |
| POST | `/service-requests/{id}/cancel` | owner | `ServiceRequest` |
| POST | `/service-requests/{id}/pause`, `/resume` | owner | `ServiceRequest` |
| POST | `/service-requests/{id}/ask-others` | owner | clears `target_professional_id` → `ServiceRequest` |
| GET | `/service-requests/{id}/quotes` | owner / admin | `sort=BEST\|PRICE\|RATING\|NEAREST, limit, offset` → `{quote: Quote, professional: Professional}[]` |
| POST | `/quotes` | professional | `QuoteInput` → `201 Quote` |
| POST | `/quotes/{id}/withdraw` | professional | `Quote` |
| POST | `/quotes/{id}/accept` 💰 | customer | `201 Booking` |
| POST | `/quotes/{id}/reject` | customer | `{reason?}` → `Quote` |
| GET | `/bookings` | participant | `status?, role?, limit, offset` → `BookingBundle[]` |
| GET | `/bookings/{id}` | participant / admin | `BookingBundle` |
| GET | `/bookings/{id}/agreement` | participant / admin | `{agreement_json, agreement_hash, escrow_terms_json, terms_hash}` (canonical strings) |
| POST | `/bookings/{id}/start` | professional | `Booking` (requires `FUNDED`) |
| POST | `/bookings/{id}/cancel` | participant | `{reason}` → `Booking` (`PENDING_PAYMENT` only) |
| POST | `/bookings/{id}/cancellation-requests` | customer | `{reason}` → `CancellationRequest` (`FUNDED`/`IN_PROGRESS`) — Issue 6 |
| POST | `/cancellation-requests/{id}/decline` | professional | `{reason}` → `CancellationRequest` — Issue 6. Accepting means signing a refund (§9) |

```ts
QuoteInput = { conversation_id; title; description; labour_minor: number; materials_minor: number; currency: "NGN"|"GHS";
               completion_date; payment_terms; service_method?: "CUSTOMER_TO_PRO"|"PRO_TO_CUSTOMER"|"EITHER"|"REMOTE"|"COLLECT_AND_RETURN"|"WHILE_YOU_WAIT";
               milestones?: { title; percent }[]; lines?: QuoteLine[]; includes?: string[]; warranty_days?: number; note?: string;
               valid_until? }
QuoteLine = { name; amount_minor: number; kind: "PART"|"WORK" }
Quote = { id; conversation_id; service_request_id: string | null; professional_id; customer_id; version;
          status: "PENDING"|"ACCEPTED"|"REJECTED"|"SUPERSEDED"|"WITHDRAWN";
          title; description; labour_minor; materials_minor; total_minor; currency; completion_date;
          payment_terms; service_method; milestones; lines; includes; warranty_days: number | null; note; created_at; accepted_at: string | null; agreement_hash: string | null }
Booking = { id; quote_id; agreement_id; agreement_hash; conversation_id; customer_id; professional_id; title;
            address: string | null; status: BookingStatus; amount_minor; currency; created_at;
            escrow_id: string | null; completion: Completion | null; dispute_id: string | null; review_id: string | null;
            cancellation_request: CancellationRequest | null; timeline: TimelineEvent[] }
BookingStatus = "PENDING_PAYMENT"|"FUNDED"|"IN_PROGRESS"|"COMPLETION_SUBMITTED"|"COMPLETED"
              | "DISPUTED"|"CANCELLED"|"REFUNDED"|"RESOLVED"
TimelineEvent = { at; label; actor: "CUSTOMER"|"PROFESSIONAL"|"SYSTEM"|"CHAIN"|"ADMIN" }
BookingBundle = { booking; quote; escrow: Escrow | null; professional; customer: PublicUser;
                  dispute: Dispute | null; review: Review | null; allowed_actions: AllowedAction[] }
AllowedAction = "FUND"|"CANCEL"|"START"|"SUBMIT_COMPLETION"|"APPROVE_RELEASE"|"MARK_COMPLETED"|"REFUND"|"EXTEND_DEADLINE"
              | "REQUEST_CANCELLATION"|"DECLINE_CANCELLATION"|"OPEN_DISPUTE"|"CONCEDE_RELEASE"|"CONCEDE_REFUND"|"REVIEW"
```

- `total_minor` is computed by the server (`labour_minor + materials_minor`). Do not send it.
- **Quotes are never edited.** A new `POST /quotes` creates a new version and supersedes the old one. An accepted quote and its agreement are immutable.
- Render booking buttons from `allowed_actions`.

Implementation notes (Issue #3):

- **Accepting a quote.** `POST /quotes/{id}/accept` takes an optional body `{service_address}`. It defaults to the request's `location_text`. The professional sees `booking.address` only from `FUNDED` onwards.
- **Idempotency.** Accept honours `Idempotency-Key`: a replay returns the original `201` with `Idempotent-Replayed: true`; the same key with a different body returns `409 IDEMPOTENCY_KEY_REUSED`.
- **Quote fields.**
  - `QuoteOut` adds `valid_until` (default 7 days, at most 30) and `expired`. Accepting an expired quote returns `409 QUOTE_EXPIRED`.
  - Sending a quote requires a **verified email** (`403 EMAIL_NOT_VERIFIED`).
  - A new quote supersedes your pending one (`SUPERSEDED`). There is at most one pending quote per conversation.
- **One active booking per conversation.** Quotes and acceptances are refused with `409 ACTIVE_BOOKING_EXISTS` while one exists.
- **Competing quotes on a request.** Accepting one quote on a service request rejects the other pending quotes on that request and marks the request `BOOKED`.
- **Payment window.** `BookingOut` adds `payment_due_by` (created + 7 days), `cancellation_reason` and `service_request_id`. An unpaid booking past `payment_due_by` becomes `CANCELLED`, with a `SYSTEM` timeline entry.
- **Cancellation.** Cancelling before payment returns a request-linked booking's request to `OPEN`.
- **Allowed actions in Batch 1:** `CANCEL` (both parties, while `PENDING_PAYMENT`) and `START` (professional, once `FUNDED`). `FUND` and the other money actions appear in Batch 2. Batch 1 has no route that sets a booking to `FUNDED` or any later money state.
- **Request privacy.**
  - `GET /service-requests/{id}` and the feed never include `location_text`, coordinates or customer contact details for professionals.
  - The owner's view (`ServiceRequestOwnerOut`) adds `location_text`, `latitude`, `longitude`, `target_professional_id` and `conversation_ids`.
  - Request photos (`REQUEST_MEDIA`) are visible to the owner, admins and eligible or responding professionals only.
- **Feed rules.** Open, unexpired (14-day) requests in your categories (a parent category includes its sub-categories). A campus-bound request needs a campus you serve. A targeted request is shown only to its target.
- **Lines** (Issue #38). Up to 12. `PART` lines must add up to `materials_minor` and `WORK` lines to `labour_minor`, or the quote is refused with `422`. `includes` holds up to 8 promises. Lines, promises, warranty and note are all in the agreement (`unifix.agreement.v2`) and its hash. Agreements already made stay `v1`.
- **Comparing offers.** One row per live quote. `BEST` weighs the rating by the number of reviews, `RATING` is the plain rating. `professional.distance_km` is measured from the job, else its campus; unknown distances go last.
- **Estimate.** `estimate_minor` is what the customer hopes to pay. Repairers see it, and may ask for more.
- **Pausing.** A `PAUSED` request leaves the feed. Responding to it or quoting on it returns `409 REQUEST_PAUSED`. Offers already made can still be accepted.
- **Asking one person.** A targeted request reaches that person whatever trades and campuses they list, and nobody else. `ask-others` opens it to everyone who matches.
- **Cancellation requests** (`/bookings/{id}/cancellation-requests`) are Batch 2 (Issue 6), because they only apply after funding.

## 8. Wallets — Issue 5

**Implemented.** Errors: `400 INVALID_WALLET_ADDRESS` (StrKey checksum), `400 CHALLENGE_INVALID` (expired, used, or issued for another user/address/network; a challenge is consumed by the first verification attempt), `400 INVALID_SIGNATURE`, `400 WALLET_ACCOUNT_NOT_FOUND` (fund the account with XLM first), `409 WALLET_IN_USE`, `409 WALLET_IN_ESCROW`, `429` (challenge rate limit), `503 CHAIN_UNAVAILABLE` / `503 ESCROW_NOT_CONFIGURED`. `User` gains `wallet_address` and `wallet_verified`. In `GET /wallets`, `account_exists` and `has_escrow_trustline` are `null` when Horizon is unreachable.

| Method | Path | Body → Response |
|---|---|---|
| POST | `/wallets/challenge` | `{address}` → `{message, nonce, expires_at}` |
| POST | `/wallets` | `{address, message, signature}` → `User` |
| GET | `/wallets` | `Wallet[]` = `{id, address, network: "TESTNET", verified_at, is_primary, account_exists, has_escrow_trustline}` |
| DELETE | `/wallets/{id}` | `204` (blocked while the wallet is party to an active escrow) |

Flow:

1. Freighter `requestAccess()`, and check the network passphrase.
2. `POST /wallets/challenge`.
3. `signMessage(message)`; send the base64 signature unchanged.
4. `POST /wallets`.

Both parties need a verified wallet before funding.

## 9. Escrow and payments — Issues 6 and 7

**Issue 6 implemented** (funding, completion, release, refund, extend, cancellation requests, receipts; disputes and resolution arrive with Issue 7). Notes:

- Release, refund and extend use one route each: an empty body (or `{new_refund_after}` for extend) prepares and returns `{escrow, unsigned_xdr, tx_hash, valid_until}`; `{signed_xdr}` submits and returns the `Escrow`. Funding submits at `POST /escrows/{id}/funding`; completion at `POST /bookings/{id}/completion/submit`.
- Preparing again while a prepared transaction is still valid returns the same one. A transaction is valid for `ESCROW_TX_VALID_SECONDS` (300 s).
- Errors: `400 TX_MISMATCH`, `409 TX_EXPIRED`, `409 TX_IN_FLIGHT`, `409 NOTHING_PREPARED`, `409 BOOKING_NOT_PAYABLE`, `409 ALREADY_FUNDED`, `409 WALLET_REQUIRED`, `409 PROFESSIONAL_WALLET_MISSING`, `409 WALLET_NO_TRUSTLINE`, `409 SAME_WALLET`, `409 FX_RATE_UNAVAILABLE`, `409 DEADLINE_TOO_FAR`, `409 RELEASE_NOT_ALLOWED`, `409 REFUND_NOT_ALLOWED`, `409 EXTEND_NOT_ALLOWED`, `400 INVALID_DEADLINE`, `409 FUNDING_IN_PROGRESS` (cancelling while a payment may land), `409 CANCELLATION_OPEN`, `403 EMAIL_NOT_VERIFIED`, `502 CONTRACT_<ERROR>` (the contract refused it in simulation, e.g. `CONTRACT_INVALID_STATE`), `502 CHAIN_REJECTED`, `503 CHAIN_UNAVAILABLE`, `503 ESCROW_NOT_CONFIGURED`. No state changes on any 4xx/5xx.
- `GET /bookings/{id}/completion` returns the latest evidence (`evidence_json` is the exact canonical bytes behind `evidence_hash`). `Receipt` also carries `payload_json`, the exact bytes behind `payload_hash`.
- `BookingBundle.escrow` is the `Escrow` below (or `null`). `allowed_actions` adds `FUND`, `SUBMIT_COMPLETION`, `APPROVE_RELEASE`, `REFUND`, `EXTEND_DEADLINE`, `REQUEST_CANCELLATION`, `DECLINE_CANCELLATION`; `CANCEL` disappears while a funding transaction is in flight.
- **Marking a job completed** (Issue #38): from `FUNDED` or `IN_PROGRESS` the customer may call the same `/escrows/{id}/release` without waiting for completion to be submitted (`MARK_COMPLETED` in `allowed_actions`). It is refused with `409 DISPUTE_OPEN` while a dispute is open.
- `GET /bookings/{id}/agreement` adds `escrow_terms_json` and `terms_hash` once an escrow is prepared.

Every chain action is **prepare → sign in Freighter → submit**. Keep polling `GET /bookings/{id}` while `escrow.reconciliation === "PENDING_CONFIRMATION"`.

| Action | Signer | Prepare → `{…, unsigned_xdr}` | Submit `{signed_xdr}` | Booking after confirmation |
|---|---|---|---|---|
| Fund 💰 | customer | `POST /bookings/{id}/escrow {customer_wallet}` | `POST /escrows/{id}/funding` | `FUNDED` |
| Submit completion 💰 | professional | `POST /bookings/{id}/completion {notes, checklist, photo_file_ids}` | `POST /bookings/{id}/completion/submit` | `COMPLETION_SUBMITTED` |
| Approve and release, or concede 💰 | customer | `POST /escrows/{id}/release {}` | `POST /escrows/{id}/release {signed_xdr}` | `COMPLETED` |
| Refund, accept cancellation, or concede 💰 | professional | `POST /escrows/{id}/refund {}` | `POST /escrows/{id}/refund {signed_xdr}` | `REFUNDED` |
| Extend deadline 💰 | customer | `POST /escrows/{id}/extend {new_refund_after}` | `POST /escrows/{id}/extend {signed_xdr}` | unchanged |
| Open dispute 💰 | either party | `POST /escrows/{id}/disputes {reason, details}` → `{dispute, escrow, unsigned_xdr}` | `POST /disputes/{id}/lock` | `DISPUTED` |
| Resolve 💰 | admin (arbiter wallet) | `POST /disputes/{id}/resolve {outcome, split_bps_to_professional?, note}` | `POST /disputes/{id}/resolve {signed_xdr}` | `COMPLETED` / `REFUNDED` / `RESOLVED` |
| Timeout | nobody (keeper) | — | — | `REFUNDED` (deadline passed) or `COMPLETED` (auto-release) |

Sign with `signTransaction(unsigned_xdr, { networkPassphrase: "Test SDF Network ; September 2015", address })`.

- A modified transaction is rejected with `400 TX_MISMATCH`.
- A stale preparation (over ~5 min, or a sequence change) fails with `409 TX_EXPIRED`. Prepare again.

```ts
Asset = { code: "USDC"; issuer: string; sac_contract_id: string; decimals: 7 }
Escrow = { id; booking_id; contract_id; escrow_id_hex;
           state: "CREATED"|"FUNDED"|"COMPLETION_SUBMITTED"|"DISPUTED"|"RELEASED"|"REFUNDED"|"RESOLVED";
           asset: Asset; asset_amount: string;
           fiat: { amount_minor: number; currency: "NGN"|"GHS" };
           fx: { rate: string; base: "USDC"; quote: "NGN"|"GHS"; source: "DEMO_FIXED_RATE"; is_demo_rate: boolean; locked_at: string };
           fee_stroops: string | null; customer_wallet; professional_wallet;
           refund_after: number; review_deadline: number | null; disputed_at: number | null;
           reconciliation: "AWAITING_SIGNATURE"|"PENDING_CONFIRMATION"|"CONFIRMED"|"FAILED";
           failure_reason: string | null; settled_by: "CUSTOMER"|"PROFESSIONAL"|"ARBITER"|"TIMEOUT" | null;
           professional_payout: string | null; customer_refund: string | null;
           transactions: EscrowTransaction[]; created_at }
EscrowTransaction = { kind: "FUND"|"SUBMIT_COMPLETION"|"RELEASE"|"REFUND"|"EXTEND"|"DISPUTE"|"RESOLVE"|"FINALIZE";
                      hash; ledger: number | null; at; status: "PENDING"|"CONFIRMED"|"FAILED"|"EXPIRED"; explorer_url }
Receipt = { id; number; kind: "FUNDING"|"RELEASE"|"REFUND"|"RESOLUTION"; booking_id;
            asset: Asset; asset_amount: string; fiat: { amount_minor; currency };
            fx: { rate; source; is_demo_rate: boolean }; tx_hash; ledger; issued_at; payload_hash }
```

`GET /escrows/{id}` → `Escrow`. `GET /bookings/{id}/receipts` → `Receipt[]`.

**Prerequisites:**

- The customer wallet exists, holds XLM for fees, and has a USDC trustline and balance.
- The professional wallet exists with a USDC trustline.
- `GET /wallets` reports `account_exists` and `has_escrow_trustline`.

**Deadlines:**

- Show `refund_after` and `review_deadline` as countdowns. These are the policies the contract enforces (STELLAR_ESCROW_DESIGN §4).
- Disputes have **no on-chain deadline**. Show the dispute's `sla` dates instead.

**Demo rate:** while `fx.is_demo_rate` is `true`, label the rate and every converted amount **"Demo rate — testnet only"**.

## 10. Completion, disputes, reviews — Issues 6 and 7

**Issue 7 implemented.** Notes:

- `POST /escrows/{id}/disputes` returns `201 {dispute, escrow, unsigned_xdr, tx_hash, valid_until}`; `POST /disputes/{id}/lock` with `{signed_xdr}` submits the lock, or with `{}` prepares it again. `POST /disputes/{id}/resolve` prepares with `{outcome, split_bps_to_professional?, note}` (outcome `RELEASE`, `REFUND` or `SPLIT`; `split_bps_to_professional` 1–9999, `SPLIT` only) and submits with `{signed_xdr}`.
- Concessions use the Issue 6 routes while the escrow is `DISPUTED`: the customer's `POST /escrows/{id}/release`, the professional's `POST /escrows/{id}/refund`.
- `DisputeBundle` = `{dispute, escrow, booking_title, customer_id, professional_id}`. `Dispute.locked_at` is added; `sla` dates are `null` until the lock confirms. `Dispute.status` `CLOSED` means the lock never landed and the escrow settled another way.
- `BookingBundle.dispute` and `BookingBundle.review` are populated. New `allowed_actions`: `OPEN_DISPUTE`, `LOCK_DISPUTE`, `CONCEDE_RELEASE` (customer), `CONCEDE_REFUND` (professional), `REVIEW` (customer, when eligible).
- Errors: `409 DISPUTE_OPEN`, `409 DISPUTE_EXISTS`, `409 DISPUTE_NOT_ALLOWED`, `409 DEADLINE_PASSED`, `409 DISPUTE_ALREADY_LOCKED`, `409 DISPUTE_NOT_LOCKED`, `409 DISPUTE_CLOSED`, `403 ARBITER_WALLET_REQUIRED`, `400 INVALID_SPLIT`, `400 INVALID_OUTCOME`, `409 REVIEW_NOT_ELIGIBLE`, `409 REVIEW_WINDOW_CLOSED`, `409 REVIEW_EXISTS`, `409 RESPONSE_EXISTS`, `409 REVIEW_NOT_PUBLISHED`, `409 REVIEW_REMOVED`, `409 ALREADY_REPORTED`.
- `GET /professionals/{id}/reviews` is paginated (`X-Total-Count`). `ProfessionalOut.rating`, `review_count` and `rating_breakdown` are now live, recomputed from published reviews in the same transaction as each create, hide, restore and remove; the `BEST` sort uses them. `REMOVE` is final.

| Method | Path | Who | Body → Response |
|---|---|---|---|
| POST | `/disputes/{id}/evidence` | party / admin | `{note, file_id?}` |
| GET | `/disputes/{id}` | party / admin | `Dispute` |
| GET | `/admin/disputes` | admin | `status?` → `DisputeBundle[]` |
| POST | `/bookings/{id}/reviews` | customer | `{ratings: {quality, punctuality, communication, professionalism, value}, comment}` → `201 Review` |
| GET | `/professionals/{id}/reviews` | public | `Review[]` |
| POST | `/reviews/{id}/response` | professional | `{body}` |
| POST | `/reviews/{id}/report` | authenticated | `{reason, details?}` |
| POST | `/admin/reviews/{id}/moderate` | admin | `{action: "HIDE"\|"RESTORE"\|"REMOVE", reason}` |

```ts
Dispute = { id; booking_id; escrow_id; opened_by; reason: "INCOMPLETE"|"DAMAGED"|"NO_SHOW"|"PRICE_CHANGED"|"QUALITY"|"OTHER";
            details; status: "OPEN"|"UNDER_REVIEW"|"AWAITING_SETTLEMENT"|"RESOLVED"|"CLOSED"; opened_at;
            outcome: "RELEASE"|"REFUND"|"SPLIT"|"CONCEDED_RELEASE"|"CONCEDED_REFUND" | null;
            sla: { evidence_closes_at: string; decision_due_at: string; escalation_level: number; escalated_at: string | null };
            split_bps_to_professional: number | null; resolution_note: string | null; resolved_at: string | null;
            evidence: DisputeEvidence[] }
Review = { id; booking_id; professional_id; customer_id; customer_name; job_title;
           ratings: { quality; punctuality; communication; professionalism; value }; overall: number;
           comment; status: "PUBLISHED"|"HIDDEN"|"REMOVED"; created_at; response: { body; created_at } | null }
```

Reviews are allowed on `COMPLETED` or `RESOLVED` bookings, by the booking's customer, within 30 days, once per booking. Ratings are integers 1–5; `overall` is the mean (one decimal).

## 11. Notifications and admin — Issue 8

### 11.1 Notifications (any signed-in user; own notifications only)

| Method | Path | Request | Response |
|---|---|---|---|
| GET | `/notifications` | `unread?` (`true` = unread only, `false` = read only), `limit`, `offset` | `AppNotification[]`, newest first, with `X-Total-Count` |
| GET | `/notifications/unread-count` | — | `{count}` |
| POST | `/notifications/read` | `{ids?: uuid[]}` (1–100 ids; omit `ids` to mark all read) | `204`. Ids that are not yours are ignored |

`AppNotification = {id, user_id, type, title, body, href, created_at, read_at}`. `href` is a frontend
path (`/bookings/{id}`, `/messages/{conversation_id}`, `/pros/{professional_id}`, `/profile`, `/admin`) or
`null`. Delivery is by polling (`unread-count` every 30–60 s, or on focus); there is no push channel.

| `type` | Recipient | When |
|---|---|---|
| `MESSAGE_RECEIVED` | other conversation members | a user message; at most one unread notice per conversation |
| `QUOTE_RECEIVED` | customer | a professional sends a quote |
| `QUOTE_ACCEPTED` / `QUOTE_REJECTED` | professional | the customer accepts / declines |
| `BOOKING_FUNDED` | both parties | funding confirmed on-chain |
| `BOOKING_CANCELLED` | the other party (both if the system cancelled) | a pending booking is cancelled |
| `JOB_STARTED` | customer | the professional starts |
| `COMPLETION_SUBMITTED` | customer | completion confirmed on-chain |
| `PAYMENT_RELEASED` / `PAYMENT_REFUNDED` | both parties | release / refund confirmed on-chain |
| `DEADLINE_APPROACHING` | both parties | 24 h before `refund_after` (Funded) or `review_deadline` (CompletionSubmitted); once per deadline |
| `CANCELLATION_REQUESTED` / `CANCELLATION_DECLINED` | professional / customer | cancellation request opened / declined |
| `DISPUTE_OPENED` | the other party | a dispute record is created |
| `DISPUTE_LOCKED` | both parties and admins | the on-chain lock is confirmed |
| `DISPUTE_RESOLVED` | both parties | the settlement of a locked dispute is confirmed |
| `DISPUTE_SLA_REMINDER` | parties (evidence closes in 24 h) / admins (decision due in 24 h) | once each |
| `DISPUTE_ESCALATED` | both parties and admins | escalation level 1 (day 7) and 2 (day 14) |
| `REVIEW_RECEIVED` | professional | a review is published |
| `VERIFICATION_APPROVED` / `VERIFICATION_REJECTED` | professional | an admin decides a verification check |
| `ACCOUNT_SUSPENDED` | the user | an admin suspends the account |
| `CHAIN_VERIFICATION_FAILED` | admins | an on-chain escrow does not match its agreed terms (`FAILED_VERIFICATION`) |

Notifications are written in the same transaction as the event, so a failed action leaves none behind.

### 11.2 Admin console (ADMIN role; every list paginated with `X-Total-Count`)

| Method | Path | Filters | Response |
|---|---|---|---|
| GET | `/admin/users` | `q` (email or name contains, ≥ 2 chars), `role`, `status` | `AdminUser[]` |
| GET | `/admin/users/{id}` | — | `AdminUser` + `professional_id`, `verification_status`, `wallets[]`, `active_sessions`, `bookings_as_customer`, `bookings_as_professional`, `reports_filed`, `reports_against` |
| GET | `/admin/bookings` | `status`, `customer_id`, `professional_id` | `AdminBooking[]` (with `escrow_id`, `escrow_state`) |
| GET | `/admin/escrows` | `state`, `reconciliation`, `failed_verification` (bool) | `AdminEscrow[]` (`asset_amount` string, `verification_error`, `failure_reason`, deadlines) |
| GET | `/admin/chain-transactions` | `escrow_id`, `status`, `kind` | `AdminChainTx[]` (hash, status, ledger, error, `explorer_url`; never XDR) |
| GET | `/admin/service-requests` | `status`, `category_id`, `customer_id` | `AdminServiceRequest[]` |
| GET | `/admin/reports` | `status` (`OPEN`/`ACTIONED`/`DISMISSED`), `target_type` (`MESSAGE`/`CONVERSATION`/`USER`/`REVIEW`) | `AdminReport[]` |
| POST | `/admin/reports/{id}/resolve` | `{decision: ACTIONED \| DISMISSED, note}` | `AdminReport`; `409 REPORT_NOT_OPEN` if already resolved. Audited; content is not deleted (review moderation is `POST /admin/reviews/{id}/moderate`) |
| GET | `/admin/audit-logs` | `action`, `entity_type`, `entity_id`, `actor_user_id`, `since`, `until` | `AdminAuditLog[]` |
| GET | `/admin/ops/status` | — | `{checked_at, pending_tx_count, awaiting_signature_count, oldest_pending_age_seconds, failed_verification_count, conflict_event_count, unapplied_event_count, open_disputes, open_reports, rpc: {configured, healthy, latest_ledger, oldest_ledger, error}, reconciler: {enabled, last_ledger, cursor_lag_ledgers, leader_instance, leader_since, last_error, last_error_at, updated_at}}` |

Admin responses never include password hashes, token hashes, secrets, escrow keys or transaction XDR.

### 11.3 Limits added in Issue 8

- Request bodies: 1 MiB (`/uploads`: 11 MiB, then the per-purpose limits). Larger bodies get `413 PAYLOAD_TOO_LARGE`.
- Every authenticated `POST`/`PATCH`/`PUT`/`DELETE` counts toward a per-user limit (120 per minute by default) → `429` with `Retry-After`.
- In production, Swagger UI and `/api/v1/openapi.json` are disabled unless `EXPOSE_API_DOCS=true`; the committed `backend/openapi.json` is always current.

## 12. Local development (backend)

```bash
cd backend && uv sync && cp .env.example .env
brew services start postgresql@16
uv run alembic upgrade head && uv run python -m app.cli seed
uv run python -m app.cli create-admin --email ops@unifix.local
uv run uvicorn app.main:app --reload --port 8000
cd ../frontend && VITE_API_URL=http://localhost:8000/api/v1 npm run dev   # same-site on localhost
```

## 13. Frontend integration changes

Every difference between this contract and the frontend as committed (`41f07f4`).

- **F1–F18** are the differences identified in the first review. Items marked *(rev 2)* or *(rev 3)* changed later.
- **F19–F25** were added in revision 2.
- **F26** was added in revision 3.

Nothing here affects demo mode (`src/lib/api/demo.ts`).

| # | Area | Frontend today (file:line) | Required change | Issue |
|---|---|---|---|---|
| F1 | Base URL | `VITE_API_URL=http://localhost:8000` (README) | Append `/api/v1` | 1 |
| F2 | Session tokens *(rev 2)* | Token in `localStorage` under `handi-token` (`lib/api/live.ts:11,24,69,77,81`) | Remove localStorage. Keep `access_token` in memory. Call `/auth/refresh` on app load. Use `credentials: "include"` and `X-CSRF-Protection: 1` on login/register/refresh/logout. Single-flight refresh on 401 (Web Locks). Retry on `409 REFRESH_RACE`. Deploy same-site (§1) | 1 |
| F3 | Idempotency keys | New key per call (`live.ts:30–39`) | One key per user action, reused on retry | 3 |
| F4 | Categories | Hardcoded `CategoryId` union of 8 trades (`lib/types.ts:8`) | Load `GET /categories`; treat slugs as data | 2 |
| F5 | Campus | Not modelled | Optional `campus_id` at sign-up and in profile; `campus` filter in discovery | 2 |
| F6 | Portfolio | `{caption, tone}` (`types.ts:45`) | `{title, caption, image_url, category_id}` | 2 |
| F7 | Distance *(rev 2)* | `distanceKm: number` (`types.ts:58`) | `distance_km: number \| null` | 2 |
| F8 | Attachments and evidence photos | base64 `dataUrl` in JSON (`types.ts:108,168`) | Upload via `POST /uploads`; send `attachment_file_id` / `photo_file_ids`; display `FileRef.signed_url` | 4, 6 |
| F9 | System messages | `senderId: string` (`types.ts:104`) | `sender_id: string \| null` (null = system) | 4 |
| F10 | Booking actions | Client-side `nextStep()` (`lib/booking.ts:4`) | Render from `allowed_actions` | 3 |
| F11 | Booking statuses | 7 values | Add `REFUNDED`, `RESOLVED` | 3 |
| F12 | Escrow state *(rev 2)* | 5 states; `simulated` flag (`types.ts:196`) | Add `COMPLETION_SUBMITTED`, `RESOLVED`; new tx kinds (`SUBMIT_COMPLETION`, `EXTEND`, `DISPUTE`, `RESOLVE`, `FINALIZE`) and `EXPIRED` status; remove `simulated` | 6 |
| F13 | Open dispute | One call → `Dispute` | Prepare → sign → `POST /disputes/{id}/lock` | 7 |
| F14 | Resolve dispute | One admin call | Prepare → admin signs with the arbiter wallet → submit; `split_bps_to_professional` (0–10000) replaces `splitPercentToProfessional` | 7 |
| F15 | Refund | None | Professional "cancel and refund" via `/escrows/{id}/refund` (also used to accept a cancellation request or concede a dispute) | 6 |
| F16 | Reviews | `ratings` only | Request unchanged; response adds `overall`, `status` | 7 |
| F17 | Milestones | Percent milestones in quotes | Single payment: show milestones as work steps, not payment tranches | 3 |
| F18 | Email flows | No screens | Verify-email and password-reset screens (`/auth/verify-email/*`, `/auth/password-reset/*`) | 1 |
| F19 | Field naming *(new)* | camelCase types (`types.ts`, `contract.ts`) with some snake_case bodies (`live.ts:108,117,118,122,134`) | **All fields are snake_case**, requests and responses. Query params too: `min_rating`, `verified_only`. Unknown camelCase fields return 422. Suggest one mapping layer in `live.ts`, or snake_case types | 1–8 |
| F20 | Enum values *(new)* | Lowercase values: `Role` (`types.ts:4`), `Availability` with `"this-week"` (`types.ts:30`), `MessageKind` (`types.ts:99`), timeline `actor`, sort values | `UPPER_SNAKE_CASE`: `CUSTOMER`, `THIS_WEEK`, `TEXT`, `BEST`… | 1–8 |
| F21 | WebSocket auth *(new)* | Access token in the URL (`live.ts:146`) | `POST /ws/tickets` before each (re)connect, then `?ticket=`; handle close codes `4000`/`4401` with a new ticket | 4 |
| F22 | Money fields *(new)* | Floats: `startingPrice`, `labour`, `materials`, `total` (`types.ts:67,129`), escrow `amount`, `localAmount`, `rate`, `networkFee` (`types.ts:206–210`) | Fiat: `*_minor` integers + `currency`. Escrow: `asset_amount` string + `asset` object, `fiat {amount_minor, currency}`, `fx {rate,…}` (string rate), `fee_stroops` string. Format with integer or BigInt math | 2, 3, 6 |
| F23 | Completion signature *(new)* | `submitCompletion` is a single call | Prepare (evidence) → professional signs → `POST /bookings/{id}/completion/submit` | 6 |
| F24 | Deadlines and cancellation *(new; rev 3)* | None | Show `refund_after` / `review_deadline` countdowns and dispute `sla` dates (disputes have no on-chain deadline). Actions: extend deadline (customer), cancellation request and decline, concede release or refund during a dispute (each signed by the conceding party's wallet) | 6, 7 |
| F25 | Agreement proof *(new, optional)* | `agreementHash` displayed only | Optional "verify" view using `GET /bookings/{id}/agreement` | 3, 6 |
| F26 | Demo FX rate label *(new, rev 3)* | Rate and local amount shown without qualification | When `fx.is_demo_rate` is true, label the rate and converted amounts "Demo rate — testnet only" (booking, fund panel, receipt) | 6 |

**Production domains (D4a, provisional):** the cookie design requires the frontend and API to be same-site. The actual production domains will be agreed between Ladipo and Victor before Issue 8's deployment work.
