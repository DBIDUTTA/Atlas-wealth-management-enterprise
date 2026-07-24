# Atlas Wealth Platform

Atlas Wealth Platform is a full-stack, multi-tenant wealth-management system built with a Node.js/Express backend, a React/Vite frontend, MongoDB for persistence, Redis for optional cache/state support, and Socket.IO for real-time updates.

The app is designed as a safe local demonstration environment. It supports advisor and client workflows, internal portfolio management, simulated market data, risk and compliance checks, paper broker execution, test-mode payments, audit logs, and an AI copilot. It does not place live exchange orders or move real money in the default configuration.

## What the system does

At a business level, Atlas models how a wealth firm operates end to end:

- Sign in as an organization user or client.
- Manage tenants, users, advisors, and API keys.
- Create and service clients, portfolios, holdings, and research notes.
- Watch simulated market data update in real time.
- Run pre-trade risk checks before submitting an order.
- Track trade lifecycle, workflow steps, compliance alerts, and audit events.
- Run paper broker flows and reconciliation.
- Accept Razorpay test-mode payments for internal cash balance updates.
- Query the AI copilot for portfolio explanations and operational summaries.

## High-level architecture

```mermaid
flowchart LR
  Browser[Browser / React SPA] --> API[Express REST API]
  Browser <-->|Socket.IO| Realtime[Socket.IO Gateway]
  API --> Mongo[(MongoDB)]
  API --> Redis[(Redis optional cache/state)]
  API --> Jobs[Background jobs]
  Jobs --> Mongo
  Jobs --> Realtime
  API --> Realtime
  API --> Files[Uploads / generated PDFs]
```

The runtime is layered like this:

1. The browser loads the React single-page application.
2. The frontend talks to the backend through HTTP APIs and Socket.IO.
3. The backend handles authentication, authorization, validation, business rules, and persistence.
4. MongoDB stores the durable application data.
5. Redis is used when cache or transient shared state is available, but the app can continue without it.
6. Background jobs keep market data, portfolio calculations, and compliance scans moving even when no user is clicking around.

## Repository map

### Root files

| File | Purpose |
| --- | --- |
| [README.md](README.md) | Main project overview and architecture guide. |
| [TESTING_GUIDE.md](TESTING_GUIDE.md) | Step-by-step operational verification guide and API walkthrough. |
| [requirements.txt](requirements.txt) | Present in the workspace, but this project is not a Python app; the Node package manifests are the source of truth. |

### Backend entry point and runtime

| File | Purpose |
| --- | --- |
| [backend/server.js](backend/server.js) | Main backend process. Loads env vars, connects services, creates the HTTP server, starts Socket.IO, starts jobs, and handles graceful shutdown. |
| [backend/src/app.js](backend/src/app.js) | Express application setup. Registers middleware, static assets, health check, and all API routes. |

### Backend configuration

| File | Purpose |
| --- | --- |
| [backend/src/config/db.js](backend/src/config/db.js) | MongoDB connection lifecycle. |
| [backend/src/config/redis.js](backend/src/config/redis.js) | Redis connection lifecycle. Continues without cache if Redis is unavailable. |
| [backend/src/config/socket.js](backend/src/config/socket.js) | Socket.IO server setup, socket auth, room membership, and emit helpers. |

### Backend middleware

| File | Purpose |
| --- | --- |
| [backend/src/middleware/auth.js](backend/src/middleware/auth.js) | Auth guard for authenticated routes. |
| [backend/src/middleware/rbac.js](backend/src/middleware/rbac.js) | Role-based access control. |
| [backend/src/middleware/tenant.js](backend/src/middleware/tenant.js) | Tenant scoping and organization isolation. |
| [backend/src/middleware/audit.js](backend/src/middleware/audit.js) | Audit logging hooks. |
| [backend/src/middleware/rateLimit.js](backend/src/middleware/rateLimit.js) | API rate limiting. |
| [backend/src/middleware/errorHandler.js](backend/src/middleware/errorHandler.js) | 404 and centralized error responses. |

### Backend background jobs

| File | Purpose |
| --- | --- |
| [backend/src/jobs/marketDataJob.js](backend/src/jobs/marketDataJob.js) | Seeds simulated market data and runs recurring jobs for market prices, portfolio updates, and compliance scans. |

### Backend route layer

The route files are the HTTP surface of the backend. Each one groups related endpoints under `/api/v1/...`.

| File | Main area |
| --- | --- |
| [backend/src/routes/auth.routes.js](backend/src/routes/auth.routes.js) | Registration, login, token/session flows. |
| [backend/src/routes/admin.routes.js](backend/src/routes/admin.routes.js) | Tenant/admin operations. |
| [backend/src/routes/organization.routes.js](backend/src/routes/organization.routes.js) | Organization profile and tenant-level data. |
| [backend/src/routes/user.routes.js](backend/src/routes/user.routes.js) | Internal users, profiles, and staff management. |
| [backend/src/routes/client.routes.js](backend/src/routes/client.routes.js) | Client CRM and related client records. |
| [backend/src/routes/portfolio.routes.js](backend/src/routes/portfolio.routes.js) | Portfolios, balances, and portfolio views. |
| [backend/src/routes/holding.routes.js](backend/src/routes/holding.routes.js) | Holdings and position data. |
| [backend/src/routes/trade.routes.js](backend/src/routes/trade.routes.js) | Trade creation, approval, execution, and lifecycle operations. |
| [backend/src/routes/order.routes.js](backend/src/routes/order.routes.js) | OMS/order-related endpoints. |
| [backend/src/routes/market.routes.js](backend/src/routes/market.routes.js) | Market prices, overview data, and symbol feeds. |
| [backend/src/routes/risk.routes.js](backend/src/routes/risk.routes.js) | Pre-trade risk and risk alerts. |
| [backend/src/routes/compliance.routes.js](backend/src/routes/compliance.routes.js) | Compliance rules, alerts, and remediation. |
| [backend/src/routes/research.routes.js](backend/src/routes/research.routes.js) | Research notes and research workflows. |
| [backend/src/routes/watchlist.routes.js](backend/src/routes/watchlist.routes.js) | Watchlists and tracked symbols. |
| [backend/src/routes/notification.routes.js](backend/src/routes/notification.routes.js) | User notifications. |
| [backend/src/routes/audit.routes.js](backend/src/routes/audit.routes.js) | Audit trail access. |
| [backend/src/routes/document.routes.js](backend/src/routes/document.routes.js) | Document metadata and file-related records. |
| [backend/src/routes/proposal.routes.js](backend/src/routes/proposal.routes.js) | Portfolio proposals. |
| [backend/src/routes/workflow.routes.js](backend/src/routes/workflow.routes.js) | Workflow steps attached to operational actions. |
| [backend/src/routes/report.routes.js](backend/src/routes/report.routes.js) | Reports and generated output. |
| [backend/src/routes/simulation.routes.js](backend/src/routes/simulation.routes.js) | What-if and paper simulation endpoints. |
| [backend/src/routes/ai.routes.js](backend/src/routes/ai.routes.js) | AI copilot prompts and responses. |
| [backend/src/routes/payment.routes.js](backend/src/routes/payment.routes.js) | Razorpay test-mode payment flows. |
| [backend/src/routes/broker.routes.js](backend/src/routes/broker.routes.js) | Broker / demat paper-mode flows and reconciliation. |

### Backend controllers, services, models, and utilities

The backend follows a conventional layered Express architecture:

- Routes define the URL structure and connect middleware.
- Controllers receive requests and shape responses.
- Services hold business logic and cross-cutting workflows.
- Models define the MongoDB documents.
- Utilities centralize reusable helpers.

#### Controllers

| Folder | Purpose |
| --- | --- |
| [backend/src/controllers/](backend/src/controllers/) | Request handlers for the domain areas above, such as auth, clients, portfolios, risk, compliance, trades, documents, payments, brokers, research, reports, simulations, and AI. |

#### Services

| File | Purpose |
| --- | --- |
| [backend/src/services/auth.service.js](backend/src/services/auth.service.js) | Token and auth helpers. |
| [backend/src/services/audit.service.js](backend/src/services/audit.service.js) | Audit record creation. |
| [backend/src/services/ai.service.js](backend/src/services/ai.service.js) | AI copilot response generation. |
| [backend/src/services/broker.service.js](backend/src/services/broker.service.js) | Broker connection, paper trading, and reconciliation logic. |
| [backend/src/services/cache.service.js](backend/src/services/cache.service.js) | Shared caching helpers. |
| [backend/src/services/compliance.service.js](backend/src/services/compliance.service.js) | Compliance scans and alert handling. |
| [backend/src/services/market.service.js](backend/src/services/market.service.js) | Simulated market data generation and updates. |
| [backend/src/services/notification.service.js](backend/src/services/notification.service.js) | Notification creation and delivery support. |
| [backend/src/services/payment.service.js](backend/src/services/payment.service.js) | Razorpay order creation and verification. |
| [backend/src/services/portfolio.service.js](backend/src/services/portfolio.service.js) | Portfolio aggregation and valuation. |
| [backend/src/services/report.service.js](backend/src/services/report.service.js) | Report generation logic. |
| [backend/src/services/risk.service.js](backend/src/services/risk.service.js) | Pre-trade checks and risk scoring. |
| [backend/src/services/simulation.service.js](backend/src/services/simulation.service.js) | Scenario and what-if simulation logic. |
| [backend/src/services/trade.service.js](backend/src/services/trade.service.js) | Trade lifecycle management. |

#### Models

| File | Purpose |
| --- | --- |
| [backend/src/models/Organization.js](backend/src/models/Organization.js) | Tenant records. |
| [backend/src/models/User.js](backend/src/models/User.js) | Internal users and advisors. |
| [backend/src/models/ApiKey.js](backend/src/models/ApiKey.js) | Tenant API keys. |
| [backend/src/models/Client.js](backend/src/models/Client.js) | CRM client records. |
| [backend/src/models/Portfolio.js](backend/src/models/Portfolio.js) | Portfolio summary data. |
| [backend/src/models/Holding.js](backend/src/models/Holding.js) | Position and holding records. |
| [backend/src/models/Position.js](backend/src/models/Position.js) | Position-level data. |
| [backend/src/models/Trade.js](backend/src/models/Trade.js) | OMS trades and lifecycle state. |
| [backend/src/models/BrokerConnection.js](backend/src/models/BrokerConnection.js) | Broker/demat integration state. |
| [backend/src/models/BrokerOrder.js](backend/src/models/BrokerOrder.js) | Paper or broker-shaped order records. |
| [backend/src/models/RiskAlert.js](backend/src/models/RiskAlert.js) | Risk alerts and exceptions. |
| [backend/src/models/ComplianceRule.js](backend/src/models/ComplianceRule.js) | Compliance policy rules. |
| [backend/src/models/ComplianceAlert.js](backend/src/models/ComplianceAlert.js) | Compliance violations and resolutions. |
| [backend/src/models/ResearchNote.js](backend/src/models/ResearchNote.js) | Research notes. |
| [backend/src/models/Watchlist.js](backend/src/models/Watchlist.js) | Watchlists. |
| [backend/src/models/Notification.js](backend/src/models/Notification.js) | User notifications. |
| [backend/src/models/AuditLog.js](backend/src/models/AuditLog.js) | Immutable audit trail entries. |
| [backend/src/models/Document.js](backend/src/models/Document.js) | Document metadata and document state. |
| [backend/src/models/Proposal.js](backend/src/models/Proposal.js) | Portfolio proposals. |
| [backend/src/models/Report.js](backend/src/models/Report.js) | Generated reports. |
| [backend/src/models/WorkflowStep.js](backend/src/models/WorkflowStep.js) | Workflow stage tracking. |
| [backend/src/models/MarketData.js](backend/src/models/MarketData.js) | Simulated or cached market prices. |
| [backend/src/models/Payment.js](backend/src/models/Payment.js) | Payment records and verification state. |

#### Utilities

| File | Purpose |
| --- | --- |
| [backend/src/utils/apiResponse.js](backend/src/utils/apiResponse.js) | Shared response envelope format. |
| [backend/src/utils/constants.js](backend/src/utils/constants.js) | Shared constants. |
| [backend/src/utils/encryption.js](backend/src/utils/encryption.js) | Encryption helpers for sensitive data. |
| [backend/src/utils/logger.js](backend/src/utils/logger.js) | Winston logging setup. |
| [backend/src/utils/pagination.js](backend/src/utils/pagination.js) | Pagination helper logic. |

### Frontend entry point and runtime

| File | Purpose |
| --- | --- |
| [frontend/src/main.jsx](frontend/src/main.jsx) | React entry point that mounts the app into the DOM. |
| [frontend/src/App.jsx](frontend/src/App.jsx) | Main UI shell. Handles login, client portal routing, and module switching. |
| [frontend/src/index.css](frontend/src/index.css) | Global styling. |
| [frontend/src/App.css](frontend/src/App.css) | App-level styling overrides. |

### Frontend API and assets

| File / folder | Purpose |
| --- | --- |
| [frontend/src/api/client.js](frontend/src/api/client.js) | Frontend HTTP client setup for backend requests. |
| [frontend/src/assets/](frontend/src/assets/) | Static assets used by the UI. |
| [frontend/public/](frontend/public/) | Public static files served by Vite. |

### Frontend components and views

The frontend is structured as a single-page app with view components for each major operating area.

#### Shared components

| File | Purpose |
| --- | --- |
| [frontend/src/components/Header.jsx](frontend/src/components/Header.jsx) | Top bar, tenant switcher, search, AI shortcut, notifications, and user identity display. |
| [frontend/src/components/Sidebar.jsx](frontend/src/components/Sidebar.jsx) | Main module navigation. |
| [frontend/src/components/LoginView.jsx](frontend/src/components/LoginView.jsx) | Sign-in and authentication screen. |
| [frontend/src/components/MarketTicker.jsx](frontend/src/components/MarketTicker.jsx) | Live market ticker presentation. |
| [frontend/src/components/PaymentView.jsx](frontend/src/components/PaymentView.jsx) | Payments UI for Razorpay test mode flows. |
| [frontend/src/components/BrokerView.jsx](frontend/src/components/BrokerView.jsx) | Broker and paper-trading UI. |
| [frontend/src/components/ReadableResult.jsx](frontend/src/components/ReadableResult.jsx) | Result formatting helper for readable output. |

#### Main views

| File | Purpose |
| --- | --- |
| [frontend/src/views/DashboardView.jsx](frontend/src/views/DashboardView.jsx) | Executive dashboard and summary widgets. |
| [frontend/src/views/CRMView.jsx](frontend/src/views/CRMView.jsx) | Advisor CRM and client management. |
| [frontend/src/views/OMSView.jsx](frontend/src/views/OMSView.jsx) | Order Management System workflow. |
| [frontend/src/views/AICopilotView.jsx](frontend/src/views/AICopilotView.jsx) | AI question-and-answer experience. |
| [frontend/src/views/ModuleView.jsx](frontend/src/views/ModuleView.jsx) | Generic module shell for shared modules. |
| [frontend/src/views/ClientPortalView.jsx](frontend/src/views/ClientPortalView.jsx) | Client-facing portal experience. |

### Frontend package and toolchain

| File | Purpose |
| --- | --- |
| [frontend/package.json](frontend/package.json) | Vite/React scripts, dependencies, and frontend build tooling. |
| [frontend/vite.config.js](frontend/vite.config.js) | Vite configuration. |
| [frontend/eslint.config.js](frontend/eslint.config.js) | Frontend lint rules. |

## Request and execution flow

This is the most important end-to-end flow to understand:

1. A user opens the React SPA in the browser.
2. The SPA mounts in [frontend/src/main.jsx](frontend/src/main.jsx) and renders [frontend/src/App.jsx](frontend/src/App.jsx).
3. The app shows either the login screen, client portal, or the internal dashboard shell depending on the current user.
4. UI interactions call backend REST endpoints through the client wrapper in [frontend/src/api/client.js](frontend/src/api/client.js) or direct fetch/axios calls inside views.
5. Express receives the request in [backend/src/app.js](backend/src/app.js), applies security middleware, and dispatches to the appropriate route file.
6. The route forwards the request to a controller, which typically calls a service for the actual business logic.
7. Services read or write MongoDB models, may use Redis, may emit Socket.IO events, and may create audit/notification records.
8. Background jobs continue to update market data, portfolio values, and compliance state even when no user is active.

## Basic web development concepts in this app

If you are new to web development, these are the core ideas Atlas uses:

### Frontend versus backend

- The frontend is the part that runs in the browser. Here it is built with React and Vite.
- The backend is the server that accepts HTTP requests, enforces rules, and talks to the database.
- The frontend should never be the source of truth for sensitive business data. It only displays state that comes from the backend.

### SPA and components

- Atlas is a single-page application, which means page navigation mostly happens inside React instead of full browser reloads.
- React breaks the UI into components like the header, sidebar, dashboard, CRM view, OMS view, and broker view.
- Each component is responsible for one visual or behavioral slice of the app.

### REST APIs

- The backend exposes REST-style endpoints such as `/api/v1/clients`, `/api/v1/portfolios`, and `/api/v1/trades`.
- The frontend sends HTTP verbs like `GET`, `POST`, `PATCH`, and `DELETE` to those endpoints.
- The backend returns JSON, which is the common data format the browser can easily parse.

### Authentication and authorization

- Authentication answers: who is the user?
- Authorization answers: what is that user allowed to do?
- Atlas uses JWTs for identity and role-based access control for permissions.
- Tenant isolation keeps one firm’s data from leaking into another firm’s data.

### Persistence

- MongoDB stores the long-lived application state.
- Mongoose models define the shape of that data and help validate and query it.
- Redis is a secondary system used when cache or transient coordination is available.

### Real-time updates

- Socket.IO is used when the UI needs fresh values without manual refresh.
- Atlas uses it for market ticks, trade updates, portfolio subscriptions, and tenant/user room targeting.

### Background jobs

- Some work should happen on a schedule rather than only when a user clicks a button.
- Atlas uses jobs for simulated market updates, periodic portfolio recalculation, and compliance scanning.

## Main runtime dependencies

### Backend

- `express` for HTTP routing and middleware.
- `mongoose` for MongoDB access.
- `socket.io` for real-time push events.
- `ioredis` for Redis integration.
- `jsonwebtoken` and `bcryptjs` for auth and password handling.
- `node-cron` for scheduled tasks.
- `winston` for logging.
- `multer` and `pdfkit` for uploads and report generation.
- `helmet`, `cors`, `express-rate-limit`, `express-mongo-sanitize`, `compression`, and `xss-clean` for security and operational hardening.

### Frontend

- `react` and `react-dom` for the UI.
- `vite` for fast local development and production builds.
- `react-router-dom` for routing support where used.
- `axios` for HTTP calls.
- `socket.io-client` for real-time communication.
- `recharts` for charts and visualizations.
- `lucide-react` for icons.

## Environment and setup

The authoritative operational instructions live in [TESTING_GUIDE.md](TESTING_GUIDE.md), but the core setup is:

1. Install dependencies in both `backend` and `frontend` with `npm install` or `npm ci`.
2. Start MongoDB and Redis locally, or run them in Docker.
3. Configure `backend/.env` with the required secrets and local service URLs.
4. Start the backend from [backend/server.js](backend/server.js) through the `dev` script.
5. Start the frontend from the Vite app in `frontend`.
6. Open `http://localhost:5173` and verify `GET /api/health` on the backend.

## Important notes

- This is a demonstration and local testing platform, not a live brokerage.
- Paper trading and simulated market data are intentionally safe for demos.
- Razorpay should stay in test mode for local verification.
- Live broker order placement is intentionally blocked by default.
- The root `requirements.txt` is not the project runtime for this application; the real manifests are the two `package.json` files.

## If you want to go deeper

The best next documents to read are:

1. [TESTING_GUIDE.md](TESTING_GUIDE.md) for full feature verification and API examples.
2. [backend/src/app.js](backend/src/app.js) for the actual backend route registration order.
3. [backend/server.js](backend/server.js) for startup, sockets, and background jobs.
4. [frontend/src/App.jsx](frontend/src/App.jsx) for the main UI composition.
