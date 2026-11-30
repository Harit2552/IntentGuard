# Frontend Bugs and Gaps

## P0 Critical

1. **No real MetaMask integration**
   - Affected: `WalletProvider.tsx`, `wallet.ts`, `WalletPage.tsx`, `ExecutionPage.tsx`
   - Connect only delays and returns a hardcoded account/network.
   - No provider detection, account switching, network switching, signing, or transaction request.

2. **No route protection or real authentication**
   - Affected: `App.tsx`, `AuthProvider.tsx`, `auth.ts`
   - The app starts with `Alex Harper` already authenticated.
   - `/app/*` routes render without session validation.

3. **Generated intent is disconnected from review**
   - Affected: `AssistantPage.tsx`, `IntentReviewPage.tsx`, `intent.ts`
   - Assistant state is local and review fields are hardcoded.
   - Refreshing or opening the review URL loses the draft.

4. **No multi-recipient support**
   - Affected: `intent.ts`, `AssistantPage.tsx`, `BatchPage.tsx`
   - Regex extraction supports only one ETH recipient.
   - Batch items are static mock records, not generated recipients.

5. **No backend-authoritative transaction decisions**
   - Affected: `security.ts`, `PoliciesPage.tsx`, `IntentReviewPage.tsx`
   - Policy evaluation, simulation, and risk are fixed mocks.
   - Frontend controls cannot prove whether a transaction is allowed.

## P1 Nonfunctional or Incomplete Interactions

- **Intent review cannot edit or cancel a draft.**
- **Run mock policy check is disabled unless a mock wallet account exists**, but is not based on a real draft evaluation.
- **Policy toggles do not persist.**
- **Settings Save does not persist profile or notification values.**
- **Audit date input changes no state or result.**
- **Risk page has no loading error state or retry.**
- **Simulation effect and risk data are mock results.**
- **Batch verify uses `window.setTimeout` and is not connected to backend validation.**
- **Batch remove toggles a static local list and cannot edit amounts.**
- **Logout control is absent.**
- **Notification header button has no handler.**
- **Sidebar title is not derived for dynamic intent/simulation/risk/execution/batch routes.**
- **Auth links use `<a href>`**, causing full document navigation rather than SPA navigation.
- **Forgot-password state reports that no email was sent, as intended for mock mode, but no real recovery flow exists.**
- **Intent parser accepts short or invalid address strings** and does not validate a 20-byte hex address.
- **Review route can be opened for arbitrary `intentId` values** with the same hardcoded details.
- **Execution route can be opened for arbitrary `executionId` values** with the same hardcoded payload.
- **Account fallback in execution is illustrative** even when no wallet exists.
- **Copy address only handles success; clipboard failures are not surfaced.**
- **Policy status headline says 4 rules active even if toggles are disabled.**

## Placeholder Data

- Dashboard activity, metrics, chart, account posture, and "Good afternoon" identity.
- Static policy rules and versions.
- Static intent amounts and recipients.
- Fixed mock policy allow decisions.
- Fixed gas estimate and asset effects.
- Fixed low risk findings.
- Fixed batch and audit records.
- Static security monitoring events and score.
- Static profile name and email.

## Missing States

- Global API loading/error state and retry.
- Intent draft not-found state.
- Review stale-draft state.
- Policy evaluation failure and indeterminate decision UI.
- Simulation failure is present, but retry is absent.
- Risk loading/error/empty states.
- Batch backend validation failure and partial failure explanations.
- Execution pending, rejected, reverted, confirmed, and receipt states.
- Wallet provider unavailable, connecting, switching, unsupported, account disconnect, and chain mismatch states.
- Empty dashboard/activity/history states driven from real data.
- Auth session expiration and logout.
- Form-level server validation and concurrent submit prevention.

## UI/UX Inconsistencies

- Mock-only workflows are sometimes presented in the same visual hierarchy as real product controls.
- "Continue to approval" is shown after mock verification but does not request a wallet.
- Dashboard uses illustrative monthly counts but security posture appears authoritative.
- Status headings such "Protected", "Allowed", "Verified", and "Supported" can imply real verification.
- The batch page states an unknown atomicity mechanism while presenting executable-looking controls.
- Dynamic routes use generic page titles.
- Mobile wallet/network state is hidden entirely from the header.
- Several detail values are abbreviated inconsistently.
- The `Button` component can force `type="button"` but may be used for other forms as raw markup.

## Technical Debt

- No API client or environment configuration.
- No persisted store for intents, batches, auth, policies, or execution.
- IDs are route parameters but entity state is not resolved by them.
- Mock service interfaces live in same modules as UI-facing types.
- Async operations lack abort/cancellation handling.
- `window.setTimeout` is used for UI state transitions.
- The `DataState` components are not consistently reused.
- The 327-line CSS file mixes shell, page, and responsive styles.
- No route transition/loading conventions.
- No centralized domain types outside frontend service modules.
- No token/asset units beyond ad hoc strings.

## Integration Blockers

- Backend endpoints and response contracts are not implemented.
- Blockchain provider and wallet libraries are not selected/integrated.
- Smart-contract ABI/address deployment context is absent.
- AI extraction and policy/simulation/risk responses do not exist.
- Session/auth authority and protected-route contract do not exist.
