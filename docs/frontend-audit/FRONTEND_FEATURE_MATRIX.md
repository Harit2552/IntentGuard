# Frontend Feature Matrix

Feature | Component/File | Expected Functionality | Actual Implementation | Status | Missing Work | Priority
---|---|---|---|---|---|---
Public landing | `HomePage.tsx` | Product overview and workflow navigation | Complete marketing UI and route links | COMPLETE | None for static landing | P3
Public navigation | `PublicLayout.tsx` | Responsive public navigation | Functional links and theme switcher | COMPLETE | Mobile navigation polish | P3
App routing shell | `App.tsx`, `AppLayout.tsx` | Typed route tree and layouts | All listed pages are routed | PARTIALLY COMPLETE | Protected routes, route guards, dynamic loading | P1
Skip navigation | `AppLayout.tsx` | Keyboard bypass | Skip link implemented | COMPLETE | None | P2
Theme switching | `ThemeProvider.tsx`, `ThemeSwitcher.tsx` | Persistent light/dark/system theme | Functional and persisted | COMPLETE | Add persistence error handling | P2
Error boundary | `AppErrorBoundary.tsx` | Recover route/component crashes | Boundary renders reload UI | COMPLETE | Preserve route context and retry | P2
Shared UI primitives | `components/ui/*` | Reusable maintained primitives | Buttons, panels, badges, cards, icons exist | COMPLETE | Consolidate inconsistent raw markup | P2
Strict TypeScript | `tsconfig.json` | Type-safe source | Strict compile and build pass | COMPLETE | API/domain types | P1
Build quality gate | package scripts | Production build verification | Frontend build passes | COMPLETE | Add CI gate | P2
Lint quality gate | root ESLint config | Static quality verification | Repository lint passes | COMPLETE | Add frontend-specific rules | P2
Unit test setup | `vitest.config.ts`, test setup | Security/service test harness | Vitest/JSDOM setup and 4 tests pass | COMPLETE | Component and integration tests | P1
Mock authentication | `AuthProvider.tsx`, `auth.ts` | Authentication service boundary | Mock login/register/recovery | UI ONLY | Real session/API and logout | P1
Authentication validation | `App.tsx`, `auth.ts` | Validated credentials | Basic email/password checks | PARTIALLY COMPLETE | Required native fields, server errors, password rules | P1
Auth route protection | `App.tsx` | Prevent unauthorized app access | No guard; app routes always render | NOT IMPLEMENTED | Session guard and redirect | P0
Password recovery | `App.tsx` | Recovery submission | Mock success/error only | UI ONLY | Real recovery API and route feedback | P2
Remember device | `App.tsx` | Session preference | Unconnected checkbox | UI ONLY | Wire to auth/session policy | P3
Dashboard layout | `DashboardPage.tsx` | Account overview | Responsive mock dashboard | PARTIALLY COMPLETE | Replace static values and states | P1
Dashboard wallet context | `DashboardPage.tsx`, wallet provider | Connected account/network | Provider state shown | PARTIALLY COMPLETE | Real wallet state and loading/error | P1
Dashboard activity | `DashboardPage.tsx` | Live transaction overview | Static activity array | PLACEHOLDER | API-backed metrics and history | P2
Dashboard security posture | `DashboardPage.tsx` | Live security score | Static 92 score | PLACEHOLDER | Backend posture API | P1
Wallet page | `WalletPage.tsx` | Wallet management | Mock connect/disconnect/copy UI | UI ONLY | Real EIP-1193 provider | P0
MetaMask connect | `wallet.ts`, `WalletProvider.tsx` | Detect/request account | Fixed mock connection | NOT IMPLEMENTED | Provider detection and request accounts | P0
Account switching | wallet provider/service | Respond to account changes | None | NOT IMPLEMENTED | `accountsChanged` handling | P0
Network switching | wallet provider/service | Network switch/change support | Fixed chain ID 1 | NOT IMPLEMENTED | `chainChanged`, wallet_add/switch chain | P0
Unsupported network | wallet provider/service | Explain and block unsupported chains | Fixed supported state | NOT IMPLEMENTED | Chain allowlist and recovery action | P0
Wallet error handling | wallet provider/service | Reject/disconnected/provider errors | None | NOT IMPLEMENTED | Typed errors and retry state | P1
Address copy | `WalletPage.tsx` | Copy account | Clipboard API with status | COMPLETE | Clipboard failure feedback | P2
Assistant prompt | `AssistantPage.tsx` | Natural-language input | Controlled textarea and loading | PARTIALLY COMPLETE | Clear validation and cancellation | P1
AI intent parsing | `intent.ts` | Extract operation, amount, recipient | Regex mock supports one ETH transfer | PLACEHOLDER | Backend AI API and typed response | P0
Intent draft display | `AssistantPage.tsx` | Structured preview | Shows mock parsed fields | PARTIALLY COMPLETE | Real persisted draft model | P1
Intent edit/cancel | intent routes | Modify or cancel draft | No actual edit; page link returns to assistant | NOT IMPLEMENTED | Edit state, cancel confirmation, revalidation | P1
Intent persistence | service/provider state | Preserve draft across routes | State lost outside assistant | NOT IMPLEMENTED | Intent store/API identifier | P0
Intent review | `IntentReviewPage.tsx` | Confirm exact draft | Hardcoded fields and mock check | PLACEHOLDER | Bind actual intent and edited values | P1
Multi-recipient parsing | `intent.ts` | Parse multiple recipients | None | NOT IMPLEMENTED | Recipient array/domain model | P0
Recipient cards | batch/intent UI | Separate recipient results | Static batch rows only | NOT IMPLEMENTED | Per-recipient components and model | P0
Recipient limits/status | batch/policy UI | Individual policy/simulation status | Static policy/simulation columns | NOT IMPLEMENTED | Backend statuses and recipient limits | P0
Recipient removal/edit | `BatchPage.tsx` | Remove/edit each transaction | Remove mock items; no editing | UI ONLY | Typed editing, validation, revalidation | P1
Recipient selection | `BatchPage.tsx` | Select valid transactions | Local checkbox state | UI ONLY | Persist selection and selected summary | P1
Batch revalidation | `BatchPage.tsx` | Revalidate after modifications | No modification/revalidation | NOT IMPLEMENTED | End-to-end revalidation API | P1
Selected batch summary | `BatchPage.tsx` | Totals and selected review | Local asset totals | PARTIALLY COMPLETE | Real assets, fees, chain and policy totals | P1
Global batch limits | batch UI | Global spending-limit status | Static eligible/blocked counts | NOT IMPLEMENTED | Backend global-limit decision | P1
Policy rules | `PoliciesPage.tsx`, `security.ts` | Configure spending/recipient policies | Four mock toggles | PLACEHOLDER | Backend CRUD and individual policy types | P1
Policy evaluation | `IntentReviewPage.tsx`, `security.ts` | Authoritative allow/deny | Fixed mock allow result | PLACEHOLDER | Backend evaluation/versioned context | P0
Policy explanations | policy evaluation types | Explain findings | Finding type exists but UI only displays mock generic state | PARTIALLY COMPLETE | Render codes/severity/evidence | P1
Simulation | `SimulationPage.tsx`, `security.ts` | Chain simulation and gas | Fixed mock result | PLACEHOLDER | Provider/backend simulation | P0
Risk analysis | `RiskPage.tsx`, `security.ts` | Risk findings | Fixed mock findings | PLACEHOLDER | Backend threat/risk API | P1
Simulation/risk states | `SimulationPage.tsx`, `RiskPage.tsx` | Loading/error/empty/success | Basic loading and simulation error | PARTIALLY COMPLETE | Retry, empty, stale, and risk errors | P1
MetaMask approval modal | `ExecutionPage.tsx` | Exact payload explicit approval | Static modal and mock handoff | UI ONLY | Wallet provider signing request | P0
Approval rejection/pending | `ExecutionPage.tsx` | Rejection, pending, confirmation | Mock rejected/handoff states | UI ONLY | Real pending, receipt, timeout and retry | P0
Execution payload | `ExecutionPage.tsx` | Exact transaction data | Hardcoded ETH transfer | PLACEHOLDER | Construct real payload from validated intent | P0
Contract execution | execution service | On-chain contract calls | None | NOT IMPLEMENTED | Contract ABI and typed call integration | P0
Audit search/filter | `AuditPage.tsx`, `activity.ts` | Search/status/date filtering | Search/status work on 5 records; date unused | UI ONLY | Server filtering and functional date | P1
Audit detail | `AuditPage.tsx` | Transaction/security detail | Selected static record details | PLACEHOLDER | API fetch and policy/simulation history | P1
Audit empty state | `AuditPage.tsx` | No matching records | Empty state implemented | COMPLETE | None | P2
Security monitoring | `SecurityMonitoringPage.tsx` | Live event timeline/posture | Static events and score | PLACEHOLDER | Backend event stream | P1
Settings profile | `SettingsPage.tsx` | Editable profile | Uncontrolled mock inputs | UI ONLY | Controlled form, validation, API save | P2
Settings notifications | `SettingsPage.tsx` | Notification preferences | Local checkbox; Save no-op | UI ONLY | Persistence/API | P2
Responsive layout | `styles.css` | Mobile/tablet/desktop behavior | Breakpoints exist | PARTIALLY COMPLETE | Manual/automated viewport verification | P2
Accessibility basics | layout/page markup | Semantic navigation/forms/dialog | Skip link, labels, roles and focus styles | PARTIALLY COMPLETE | Modal trap, focus return, live result checks | P1
Notification control | `AppLayout.tsx` | Meaningful notifications | Decorative button no action | UI ONLY | Notification panel/API | P3
API abstraction | `src/services/*` | Integration-ready API boundaries | Interfaces exist but mock implementations | PLACEHOLDER | Environment config and HTTP adapters | P0
State management | providers/pages | Cross-page integration-ready state | Provider/state split | PARTIALLY COMPLETE | Centralized async/draft/session state | P1
Date freshness | dashboard/activity | Real dates and timestamps | Static November/November 26 values | PLACEHOLDER | Real time and timezone handling | P2
Real end-to-end flow | entire app | Intent to chain transaction | Stops at mocks | BLOCKED | Backend, wallet, contract and test environment | P0
