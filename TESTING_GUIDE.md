# Atlas Wealth Platform — complete facilities and verification guide

This guide is the source of truth for what the local application does today. “Paper” and “simulated” mean that no customer money, demat holdings, or exchange order is changed.

## 1. What Atlas Wealth is, in simple words

Atlas is a multi-tenant wealth-management operating system. A wealth firm can sign in, manage its advisors and clients, track client portfolios, use an internal market feed, check risk and compliance before trades, follow approval workflows, collect **test-mode** payments, and test broker-like execution safely in paper mode.

The platform is **not** a live brokerage today. It does not send real orders to NSE/BSE, transfer investor money, or modify a real demat account in its default configuration.

## 2. Facilities at a glance

| Area | In common words | How it currently works |
| --- | --- | --- |
| Organization / tenant | Separates each wealth firm’s data | JWT identity determines the organization; API records are filtered server-side. |
| Authentication | Sign-up, sign-in, secure sessions | JWT access and refresh tokens; role-based permissions. |
| Users / advisors | Manage people working inside a firm | Organization users, roles, permissions and profile endpoints. |
| Client CRM | Keep client financial/KYC relationship data | Client details, KYC/AML status, risk appetite, family, meetings and notes. |
| Portfolios / holdings | See a client’s investments and internal cash | Multiple portfolios per client, holdings, valuation, gains, allocation and risk fields. |
| Market monitor | Show changing prices | Simulated market data is seeded and price ticks are broadcast by WebSocket. |
| OMS / trades | Create and approve investment orders | Internal order lifecycle: draft → risk → approval → execution → settlement. |
| Risk engine | Stop unsafe orders | Checks cash, concentration, sector exposure, restrictions, market hours, risk score and minimum value. |
| Compliance | Track policy breaches | Compliance rules and alerts can be created, listed and resolved. |
| Research / watchlists | Organize investment research | Research notes, watchlists and market-symbol lookup APIs. |
| Proposals / simulation | Plan investments before acting | Portfolio proposals and what-if simulation APIs; no real trade is placed. |
| Workflows | View operational steps | Workflow records attached to a trade. |
| Audit / notifications | Know who did what | Immutable audit records and user notifications. |
| Reports / documents | Generate/share client material | Report, document and PDF-related backend APIs. |
| AI Copilot | Ask about a portfolio | Uses Grok only if configured; otherwise a free local rule-based response. |
| Razorpay payment | Take a service fee or test deposit | Razorpay **Test Mode** order + server-side signature verification. Deposits change only internal cash. |
| Broker / demat model | Test a broker-shaped workflow safely | Paper consent, `PAPER-...` broker order IDs, fills, webhooks and reconciliation records. |

## 3. Prerequisites and start-up

1. Start MongoDB and Redis locally.

	On Windows, the simplest checks are:

	```powershell
	Start-Service MongoDB
	Test-NetConnection localhost -Port 27017
	Test-NetConnection localhost -Port 6379
	```

	If you do not have local services installed, run them with Docker instead:

	```powershell
	docker run -d --name atlas-mongo -p 27017:27017 mongo:7
	docker run -d --name atlas-redis -p 6379:6379 redis:7
	```

2. In `backend/.env`, set strong `JWT_SECRET` and `JWT_REFRESH_SECRET` values.
3. Start the backend:

```powershell
cd D:\atlas-wealth-platform\atlas-wealth-platform\backend
npm.cmd run dev
```

4. In another terminal start the frontend:

```powershell
cd D:\atlas-wealth-platform\atlas-wealth-platform\frontend
npm.cmd run dev
```

5. Open `http://localhost:5173`. Verify the API first:

```powershell
Invoke-RestMethod http://localhost:5000/api/health
```

Expected: a response with `success: true`.

## 3.1 Dependency model

This is a Node.js application, so `venv` and `requirements.txt` are not part of the expected setup here.
Use `backend/package.json` and `frontend/package.json` as the source of truth, and install dependencies with `npm install` or `npm ci` in each folder.

## 4. Create a test tenant and reusable API session

Register the first organization and admin:

```powershell
$register = @{ orgName='Demo Wealth'; orgType='wealth_management'; contactEmail='ops@example.com'; adminFirstName='Demo'; adminLastName='Admin'; adminEmail='admin@example.com'; adminPassword='StrongPass123!' } | ConvertTo-Json
Invoke-RestMethod -Method Post -Uri http://localhost:5000/api/v1/auth/register -ContentType 'application/json' -Body $register
```

Log in and set reusable variables for all commands below:

```powershell
$login = @{ email='admin@example.com'; password='StrongPass123!' } | ConvertTo-Json
$result = Invoke-RestMethod -Method Post -Uri http://localhost:5000/api/v1/auth/login -ContentType 'application/json' -Body $login
$token = $result.data.tokens.accessToken
$headers = @{ Authorization = "Bearer $token" }
```

In the browser, DevTools → Application → Local Storage shows `token`. To inspect its non-secret payload locally:

```js
JSON.parse(atob(localStorage.token.split('.')[1]))
```

## 5. End-to-end test path

This is the recommended first complete demonstration:

1. Register and log in.
2. Create a client using `POST /api/v1/clients`.
3. Create a portfolio with that client ID and a positive `cashBalance` using `POST /api/v1/portfolios`.
4. Open **Broker & Demat** → choose the client → **Grant paper-trading consent**.
5. Open **OMS** → select the portfolio → run risk checks → submit a small order.
6. Verify the trade and paper broker order. The broker order ID must start with `PAPER-`.
7. Open Dashboard/CRM to confirm data loads from the backend.
8. Optionally run a Razorpay Test Mode portfolio deposit and confirm internal portfolio cash increases.

## 6. Test every facility

### Authentication, tenant isolation, users, and organizations

**Purpose:** securely identify the user and keep each firm’s records private.

```powershell
Invoke-RestMethod http://localhost:5000/api/v1/auth/me -Headers $headers
Invoke-RestMethod http://localhost:5000/api/v1/organizations/me -Headers $headers
Invoke-RestMethod "http://localhost:5000/api/v1/users?limit=100" -Headers $headers
```

Verify that the returned organization is the logged-in user’s organization. To test isolation properly, create a second organization/admin, log in as that admin, and confirm the second user cannot see the first organization’s clients or portfolios.

### Client CRM, KYC, notes, and meetings

**Purpose:** manage a client’s financial relationship, not only their investments.

Create a client:

```powershell
$clientBody = @{ firstName='Asha'; lastName='Sharma'; email='asha@example.com'; phone='9999999999'; netWorth=5000000; riskAppetite='moderate'; kycStatus='verified'; amlStatus='clear' } | ConvertTo-Json
$client = Invoke-RestMethod -Method Post -Uri http://localhost:5000/api/v1/clients -Headers $headers -ContentType 'application/json' -Body $clientBody
$clientId = $client.data._id
Invoke-RestMethod "http://localhost:5000/api/v1/clients/$clientId" -Headers $headers
```

Then verify through **Advisor CRM & Clients** in the UI. Add notes with `POST /api/v1/clients/<clientId>/notes`, meetings with `POST /api/v1/clients/<clientId>/meetings`, and KYC changes with `PATCH /api/v1/clients/<clientId>/kyc`.

### Portfolios, holdings, and household summary

**Purpose:** represent the client’s accounts, positions, cash and performance inside Atlas.

```powershell
$portfolioBody = @{ clientId=$clientId; name='Asha Growth Portfolio'; type='equity'; cashBalance=500000; currentValue=500000; investedValue=500000 } | ConvertTo-Json
$portfolio = Invoke-RestMethod -Method Post -Uri http://localhost:5000/api/v1/portfolios -Headers $headers -ContentType 'application/json' -Body $portfolioBody
$portfolioId = $portfolio.data._id
Invoke-RestMethod "http://localhost:5000/api/v1/portfolios/$portfolioId" -Headers $headers
Invoke-RestMethod "http://localhost:5000/api/v1/portfolios/$portfolioId/holdings" -Headers $headers
Invoke-RestMethod "http://localhost:5000/api/v1/clients/$clientId/household" -Headers $headers
```

Holdings appear after a paper/internal trade executes. These are internal Atlas records, not a sync from an actual demat account.

### Market data and WebSockets

**Purpose:** display changing prices and notify the browser without refresh.

```powershell
Invoke-RestMethod "http://localhost:5000/api/v1/market/prices?symbols=RELIANCE,TCS,NIFTY50" -Headers $headers
Invoke-RestMethod http://localhost:5000/api/v1/market/overview -Headers $headers
```

The ticker should update after the market job begins. The source is currently **simulated**, so it is suitable for demonstrations but not investment decisions. For socket testing:

```js
import { io } from 'socket.io-client';
const socket = io('http://localhost:5000', { auth: { token: localStorage.token } });
socket.on('connect', () => socket.emit('subscribe:market', ['RELIANCE', 'TCS']));
socket.on('market:price', console.log);
socket.emit('subscribe:trade', '<trade Mongo _id>');
socket.on('trade:update', console.log);
```

### OMS, risk engine, approvals, settlement, and workflow

**Purpose:** create orders only after internal safety checks.

Use **OMS** in the UI, or run an API risk check:

```powershell
$riskBody = @{ portfolioId=$portfolioId; symbol='RELIANCE'; side='buy'; quantity=1; estimatedPrice=3000 } | ConvertTo-Json
Invoke-RestMethod -Method Post -Uri http://localhost:5000/api/v1/risk/pre-trade-check -Headers $headers -ContentType 'application/json' -Body $riskBody
```

For a passing result, submit the order in OMS. Verify:

```powershell
Invoke-RestMethod "http://localhost:5000/api/v1/trades?portfolioId=$portfolioId" -Headers $headers
Invoke-RestMethod "http://localhost:5000/api/v1/risk/alerts?portfolioId=$portfolioId" -Headers $headers
```

Test a failure by using a quantity whose estimated value exceeds cash balance. The trade should be rejected and a risk alert created. Larger permitted orders can require a manager role to call `POST /api/v1/trades/<tradeId>/approve`.

### Risk, compliance, audit logs, notifications, and workflows

**Purpose:** show operational controls and prove actions are traceable.

```powershell
Invoke-RestMethod "http://localhost:5000/api/v1/risk/alerts?limit=100" -Headers $headers
Invoke-RestMethod "http://localhost:5000/api/v1/compliance/alerts?limit=100" -Headers $headers
Invoke-RestMethod "http://localhost:5000/api/v1/audit?limit=100" -Headers $headers
Invoke-RestMethod "http://localhost:5000/api/v1/notifications?limit=100" -Headers $headers
Invoke-RestMethod "http://localhost:5000/api/v1/workflows?limit=100" -Headers $headers
```

Submit a trade, resolve an alert, or change KYC, then repeat the audit call. A new immutable audit record should be present.

### Research, watchlists, proposals, simulations, reports, and documents

**Purpose:** support an advisor’s research and client-advice workflow.

```powershell
Invoke-RestMethod "http://localhost:5000/api/v1/research?limit=100" -Headers $headers
Invoke-RestMethod "http://localhost:5000/api/v1/watchlists?limit=100" -Headers $headers
Invoke-RestMethod "http://localhost:5000/api/v1/proposals?limit=100" -Headers $headers
Invoke-RestMethod "http://localhost:5000/api/v1/reports?limit=100" -Headers $headers
Invoke-RestMethod "http://localhost:5000/api/v1/documents?limit=100" -Headers $headers
```

Use the matching `POST` route to create a research note, watchlist, proposal, report request, or document record. For a scenario, use `POST /api/v1/simulate/trade` or `POST /api/v1/simulate/proposal` with a portfolio and hypothetical trade. It must not create a real trade or change a broker account.

### AI Wealth Copilot

**Purpose:** explain a selected internal portfolio in plain language.

Open **AI Wealth Copilot**, select the test portfolio, and ask about risk, performance, rebalancing, or compliance. Or:

```powershell
$aiBody = @{ portfolioId=$portfolioId; question='Explain the current risk and concentration.' } | ConvertTo-Json
Invoke-RestMethod -Method Post -Uri http://localhost:5000/api/v1/ai/ask -Headers $headers -ContentType 'application/json' -Body $aiBody
```

Verify `data.source`: `rule_based` is free and local; `grok` appears only when a Grok key is configured. Grok’s hosted API is usage-billed.

### Razorpay Test Mode payments

**Purpose:** test service-fee and portfolio-deposit collection without real money.

1. Put Razorpay **Test Mode** credentials in `backend/.env`.
2. Restart the backend.
3. Open **Client Payments**, select Asha, select **Portfolio cash deposit**, choose her portfolio, and complete a Razorpay test checkout.
4. Verify the portfolio after the browser shows “Payment verified”:

```powershell
Invoke-RestMethod "http://localhost:5000/api/v1/portfolios/$portfolioId" -Headers $headers
```

The returned `cashBalance` must increase by the verified deposit amount. No card/UPI details are stored by Atlas; no real money moves in Test Mode.

### Broker/demat model, paper orders, webhook, and reconciliation

**Purpose:** demonstrate the real-world broker integration architecture without a real order.

1. Open **Broker & Demat** and click **Grant paper-trading consent** for Asha.
2. Submit an OMS order for Asha’s portfolio.
3. Verify the simulated broker record:

```powershell
Invoke-RestMethod http://localhost:5000/api/v1/brokers/connections -Headers $headers
Invoke-RestMethod http://localhost:5000/api/v1/brokers/orders -Headers $headers
```

Expected: a connection with `mode: paper`, and an order whose `brokerOrderId` begins `PAPER-` with `status: filled`.

4. In the UI click **Reconcile**, or call:

```powershell
Invoke-RestMethod -Method Post -Uri "http://localhost:5000/api/v1/brokers/connections/<connectionId>/reconcile" -Headers $headers
```

Expected: `ordersChecked` is positive and `discrepancies` is empty for paper data.

The Upstox OAuth callback and webhook endpoints are prepared for future connection, but `ALLOW_LIVE_BROKER_ORDERS=false` keeps real orders blocked. Never change this flag for a demo. The Upstox webhook route is `POST /api/v1/brokers/upstox/webhook?secret=<UPSTOX_WEBHOOK_SECRET>`; it records broker status and emits a socket event.

## 7. Keys and exact locations

| What | File / variable | Testing rule |
| --- | --- | --- |
| JWT secrets | `backend/.env`: `JWT_SECRET`, `JWT_REFRESH_SECRET` | Generate your own values. |
| Razorpay | `backend/.env`: `RAZORPAY_KEY_ID`, `RAZORPAY_KEY_SECRET` | Use only `rzp_test_...` values. |
| Grok | `backend/.env`: `GROK_API_KEY`, `GROK_MODEL` | Optional; empty uses free local AI fallback. |
| Market provider | `backend/.env`: `ALPHA_VANTAGE_KEY` | Current runtime feed is simulated. |
| Broker encryption | `backend/.env`: `BROKER_TOKEN_ENCRYPTION_KEY` | Exactly 64 hexadecimal characters; required only for OAuth token storage. |
| Upstox OAuth | `backend/.env`: `UPSTOX_CLIENT_ID`, `UPSTOX_CLIENT_SECRET`, `UPSTOX_REDIRECT_URI` | Leave empty for paper mode. |
| Broker safety lock | `backend/.env`: `ALLOW_LIVE_BROKER_ORDERS=false` | Do not turn on for local testing. |
| Browser URLs | `frontend/.env`: `VITE_API_URL`, `VITE_SOCKET_URL` | Optional local overrides; never place secrets here. |

## 8. Final pre-demo verification

```powershell
cd D:\atlas-wealth-platform\atlas-wealth-platform\frontend
npm.cmd run lint
npm.cmd run build
```

Then check all of the following:

- Backend health is green.
- Login returns a JWT and Dashboard/CRM show data from APIs.
- At least one client and funded portfolio exist.
- Market ticker changes and receives socket events.
- One normal OMS order and one deliberately blocked order have been tested.
- Risk alert, notification, and audit record are visible.
- Paper broker order has a `PAPER-` ID and reconciliation succeeds.
- Razorpay Test Mode payment verifies and updates only Atlas internal cash.
- AI Copilot responds for a selected portfolio.

If all items pass, the platform is ready for a smooth local demonstration.
