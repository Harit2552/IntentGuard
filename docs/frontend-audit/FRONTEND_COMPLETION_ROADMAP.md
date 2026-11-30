# Frontend Completion Roadmap

## FE-01 Establish integration foundations

**Feature:** API and state foundations  
**Description:** Replace mock-only service boundaries with typed HTTP/API clients and a persisted cross-page state model for auth, intent drafts, selections, policies, and execution status.  
**Affected files:** `src/services/*`, `src/app/providers/*`, `src/types/*`, Vite environment files  
**Dependencies:** Backend API contract approved  
**Implementation requirements:** Environment-based endpoints, typed request/result types, loading/error cancellation patterns, session storage, and provider state refresh.  
**Acceptance criteria:** Services can switch from mock to HTTP adapters without changing page call contracts; all relevant async failures are renderable.  
**Testing:** Service unit tests and provider integration tests.  
**Priority:** P0

## FE-02 Add authenticated routing

**Feature:** Session and route protection  
**Description:** Implement real auth state, logout, refresh/session expiry behavior, and `/app/*` route guards.  
**Affected files:** `App.tsx`, `AuthProvider.tsx`, `auth.ts`, `AppLayout.tsx`  
**Dependencies:** FE-01  
**Implementation requirements:** Protected/public route split, redirect return path, loading session state, logout, and no pre-authenticated default user.  
**Acceptance criteria:** Unauthenticated users cannot view app routes and authenticated sessions survive refresh according to the backend contract.  
**Testing:** Route/auth component tests and manual login/logout flows.  
**Priority:** P0

## FE-03 Implement real wallet provider

**Feature:** MetaMask and EIP-1193 wallet context  
**Description:** Detect providers, connect/disconnect, track accounts and chains, and classify unsupported/provider-unavailable states.  
**Affected files:** `wallet.ts`, `WalletProvider.tsx`, `WalletPage.tsx`, `AppLayout.tsx`, `DashboardPage.tsx`  
**Dependencies:** FE-01  
**Implementation requirements:** Provider detection, request accounts, `accountsChanged`, `chainChanged`, disconnect handling, chain allowlist, copy and retry states.  
**Acceptance criteria:** Real account/network context updates live and unsupported states are not shown as connected/supported.  
**Testing:** Mock EIP-1193 provider tests plus MetaMask manual browser tests.  
**Priority:** P0

## FE-04 Add domain models and shared transaction types

**Feature:** Intent/batch/execution domain model  
**Description:** Replace ad hoc service fields with recipient, asset, amount, network, status, limit, evaluation, simulation, and execution types.  
**Affected files:** `src/types/*`, `intent.ts`, `security.ts`, `activity.ts`, related pages  
**Dependencies:** FE-01  
**Implementation requirements:** Unit-safe amounts, complete addresses, chain IDs, typed validation findings, recipient state, and batch totals.  
**Acceptance criteria:** Mock and backend payloads compile against one end-to-end domain model.  
**Testing:** Typecheck and model/unit tests for parsing and totals.  
**Priority:** P0

## FE-05 Connect AI intent generation

**Feature:** AI assistant workflow  
**Description:** Replace regex parsing with backend intent generation and durable draft storage.  
**Affected files:** `AssistantPage.tsx`, `intent.ts`, `App.tsx`  
**Dependencies:** FE-01, FE-04  
**Implementation requirements:** Prompt validation, request cancellation, backend notices/errors, persisted intent ID, loading/empty/error states.  
**Acceptance criteria:** Generated drafts can refresh and reopen at their exact intent route.  
**Testing:** Assistant component/service tests and manual prompt flows.  
**Priority:** P0

## FE-06 Implement intent review editing

**Feature:** Intent review and modification  
**Description:** Bind review pages to persisted drafts and support confirm, edit, cancel, and revalidation.  
**Affected files:** `IntentReviewPage.tsx`, `AssistantPage.tsx`, intent services/types  
**Dependencies:** FE-05, FE-04  
**Implementation requirements:** Editable fields, address/amount/network validation, stale state handling, and server confirmation.  
**Acceptance criteria:** Edits produce a new/updated draft and policy revalidation is required before simulation/approval.  
**Testing:** Form validation and route refresh tests.  
**Priority:** P0

## FE-07 Implement multi-recipient drafts

**Feature:** Multi-recipient transaction management  
**Description:** Parse and display separate recipient cards with amount, recipient limit, policy, simulation, selection, and removal/edit actions.  
**Affected files:** `AssistantPage.tsx`, `IntentReviewPage.tsx`, `BatchPage.tsx`, intent/batch types/services  
**Dependencies:** FE-04, FE-05, FE-06  
**Implementation requirements:** Recipient arrays, add/remove/edit, per-item and global totals, individual failure explanations, and deterministic selection.  
**Acceptance criteria:** The instruction in the audit example creates one selectable card per recipient and changing an amount triggers revalidation.  
**Testing:** Unit tests for parsing/totals plus component tests for edit/remove/select/revalidate.  
**Priority:** P0

## FE-08 Implement policy management

**Feature:** Policy configuration and evaluation  
**Description:** Replace fixed rules with editable global and recipient limits, allowlists/restrictions, and backend evaluation findings.  
**Affected files:** `PoliciesPage.tsx`, `security.ts`, policy types/providers  
**Dependencies:** FE-01, FE-04  
**Implementation requirements:** CRUD API states, validation, version/context display, policy explanations, saving, rollback, and audit.  
**Acceptance criteria:** Every toggle/configuration persists and evaluation findings are rendered with codes/severity/messages.  
**Testing:** Policy service and form tests, plus backend contract fixtures.  
**Priority:** P1

## FE-09 Implement real simulation and risk

**Feature:** Simulation and risk integration  
**Description:** Connect review intents to backend simulation and risk analysis.  
**Affected files:** `SimulationPage.tsx`, `RiskPage.tsx`, `security.ts`, intent/types  
**Dependencies:** FE-06, FE-08  
**Implementation requirements:** Evaluation prerequisite, real gas/asset findings, loading/error/empty/retry, stale-result invalidation after edit.  
**Acceptance criteria:** Simulation and risk routes resolve a real intent/evaluation and never imply verified safety from missing results.  
**Testing:** Service/component tests and failure-fixture tests.  
**Priority:** P0

## FE-10 Implement real execution approval

**Feature:** MetaMask approval and transaction execution  
**Description:** Build exact payload review and initiate explicit wallet signing only after policy/simulation approval.  
**Affected files:** `ExecutionPage.tsx`, wallet service/provider, transaction service/types  
**Dependencies:** FE-03, FE-06, FE-07, FE-09  
**Implementation requirements:** Exact payload, chain/account check, modal focus trap, cancel/reject, pending, signature, broadcast, receipt, reverted/failed states.  
**Acceptance criteria:** No broadcast/signing occurs until explicit approval; rejection and cancellation leave no submitted transaction.  
**Testing:** Mock EIP-1193 signing and manual MetaMask testnet flows.  
**Priority:** P0

## FE-11 Implement contract and batch execution

**Feature:** On-chain batch execution  
**Description:** Replace static batch execution with typed contract calls and real batch lifecycle.  
**Affected files:** `BatchPage.tsx`, execution/batch services/types  
**Dependencies:** FE-07, FE-10  
**Implementation requirements:** Contract mechanism selection, atomicity rules, eligible/blocked/failure explanations, transaction/batch receipts and status polling.  
**Acceptance criteria:** Selected valid recipients produce a real batch payload; partial/per-item failures are retained and explained.  
**Testing:** Contract mocks, batch unit tests, and testnet/manual execution.  
**Priority:** P1

## FE-12 Replace audit and monitoring mocks

**Feature:** Audit and security event history  
**Description:** Bind audit/monitoring pages to API records and live or periodic event refresh.  
**Affected files:** `AuditPage.tsx`, `activity.ts`, `SecurityMonitoringPage.tsx`, related services/types  
**Dependencies:** FE-01, FE-09, FE-10  
**Implementation requirements:** Server search/status/date filters, pagination, detail fetch, policy/simulation/execution history, live freshness and empty/error states.  
**Acceptance criteria:** Every displayed record is traceable to an API result and filters return server-backed results.  
**Testing:** Component/pagination/filter tests and manual refresh tests.  
**Priority:** P1

## FE-13 Implement persisted settings

**Feature:** Profile, appearance, notifications, and account settings  
**Description:** Replace mock/uncontrolled settings with persistent forms and API state.  
**Affected files:** `SettingsPage.tsx`, auth/user settings services/providers  
**Dependencies:** FE-01, FE-02  
**Implementation requirements:** Controlled inputs, validation, save/reset/loading/error success states, persisted notification preferences, logout/security actions.  
**Acceptance criteria:** Reload restores saved profile/theme/notification settings and save failures are actionable.  
**Testing:** Form and provider tests.  
**Priority:** P2

## FE-14 Improve dashboard from real state

**Feature:** Dashboard metrics and overview  
**Description:** Replace static metrics/chart/activity/posture with live API-backed summaries.  
**Affected files:** `DashboardPage.tsx`, dashboard service/types  
**Dependencies:** FE-01, FE-12, FE-08  
**Implementation requirements:** Loading/empty/error states, date freshness, backend security posture, real wallet and action links.  
**Acceptance criteria:** Values are traceable to API responses and stale/error states are visible.  
**Testing:** Dashboard component/service tests.  
**Priority:** P1

## FE-15 Complete accessibility and interaction hardening

**Feature:** Accessibility/UX quality  
**Description:** Add modal focus management, control semantics, router links, responsive verification, and nonfunctional-control cleanup.  
**Affected files:** `App.tsx`, layout files, execution modal, styles, forms  
**Dependencies:** FE-02, FE-07, FE-10  
**Implementation requirements:** Focus trap/return, escape handling, announcements, labels, router navigation, keyboard tests, mobile overflow checks.  
**Acceptance criteria:** Automated accessibility checks pass and no primary control is decorative or actionless.  
**Testing:** Testing Library + axe; keyboard and mobile manual test matrix.  
**Priority:** P1

## FE-16 Add comprehensive frontend tests

**Feature:** Component, integration, and end-to-end coverage  
**Description:** Expand Vitest and add browser-level workflow tests.  
**Affected files:** `src/test/*`, new page/provider integration tests, test configuration  
**Dependencies:** FE-01 through FE-15  
**Implementation requirements:** Service mocks, EIP-1193 mock, route tests, forms, batch logic, execution states, responsive smoke tests.  
**Acceptance criteria:** Mandatory workflow, error, and cancellation paths are automated; build/lint/test quality gates pass.  
**Testing:** Vitest suite and Playwright or equivalent end-to-end suite.  
**Priority:** P1
