# React Native OTP Authentication App

A passwordless authentication flow built with React Native (Expo), TypeScript, and functional components. This project demonstrates a complete OTP-based login system with session tracking, analytics logging, and proper lifecycle management.

## 📋 Table of Contents

1. [Project Overview](#project-overview)
2. [Output / Screenshots](#output--screenshots)
3. [Setup Instructions](#setup-instructions)
4. [OTP Logic and Expiry Handling](#otp-logic-and-expiry-handling)
5. [Data Structures Used and Why](#data-structures-used-and-why)
6. [External SDK Integration](#external-sdk-integration)
7. [Architecture](#architecture)
8. [Edge Cases Handled](#edge-cases-handled)
9. [GPT Assistance Disclosure](#gpt-assistance-disclosure)

---

## Project Overview

This application implements a **passwordless authentication flow** using Email + OTP verification, followed by a session screen that tracks login duration. All logic is implemented locally (no backend required), making it perfect for demonstration and interview purposes.

### Key Features

- ✅ Email-based OTP generation and validation
- ✅ 6-digit OTP with 60-second expiry
- ✅ Maximum 3 attempts per OTP
- ✅ Session timer with background/foreground handling
- ✅ Analytics event logging using AsyncStorage
- ✅ Clean separation of concerns (UI, business logic, side effects)
- ✅ TypeScript with strict typing (no `any`)
- ✅ Proper hook usage and memory leak prevention

---

## Output / Screenshots

Screenshots of the app flow (place your images in the `screenshots/` folder):

**1. Login screen (initial)**  
Email field, Send OTP button, and note at bottom.

![Login screen - initial](screenshots/1-login-initial.png)

**2. Login screen (OTP displayed)**  
After tapping Send OTP: OTP shown on screen for 5 seconds, then auto-navigation to verification.

![Login screen - OTP displayed](screenshots/2-login-with-otp.png)

**3. OTP verification screen with console**  
OTP screen with timer and Verify/Resend; console shows generated OTP and email.

![OTP screen and console](screenshots/3-otp-screen-console.png)

---

## Setup Instructions

### Prerequisites

- Node.js (LTS version recommended)
- npm or yarn
- Expo CLI (installed via `npx`)

### Installation

1. **Navigate to project directory:**
   ```bash
   cd otp-auth-app
   ```

2. **Install dependencies:**
   ```bash
   npm install
   ```

3. **Install web dependencies (if running on web):**
   ```bash
   npx expo install react-dom react-native-web
   ```

4. **Start the development server:**
   ```bash
   npx expo start
   ```

5. **Run on your preferred platform:**
   - Press `w` for web
   - Press `a` for Android emulator
   - Press `i` for iOS simulator (macOS only)
   - Scan QR code with Expo Go app on physical device

### Testing the OTP Flow

**Important:** Since this is a local-only implementation (no email backend), the OTP is shown in two ways when you tap "Send OTP" on the Login screen:

1. **On-screen display:** The OTP appears in a popup-style box on the Login screen for **5 seconds**, then the app automatically navigates to the OTP verification screen. You can copy the 6-digit code from the screen before it navigates.

2. **Console:** The OTP is also logged to the browser/terminal console (`🔐 OTP Generated: XXXXXX` and `📧 Email: your@email.com`). Open Developer Tools (F12) → Console tab to see it anytime.

Use the OTP from either the on-screen display or the console to complete the authentication flow.

---

## OTP Logic and Expiry Handling

### OTP Generation (`otpManager.generateOtp`)

Located in `src/services/otpManager.ts`:

1. **Generation Process:**
   - Creates a random 6-digit numeric string
   - Stores an `OtpEntry` object in a `Map<string, OtpEntry>` keyed by email
   - Sets `expiresAt` to current time + 60 seconds
   - Resets `attempts` to 0 (overwrites any existing OTP for that email)

2. **Key Rules:**
   - **Length:** Exactly 6 digits
   - **Expiry:** 60 seconds from generation time
   - **Per-email storage:** Each email has its own OTP entry
   - **Overwrite behavior:** Generating a new OTP invalidates the previous one

### OTP Validation (`otpManager.validateOtp`)

Validation follows this strict order:

1. **Check if OTP exists:**
   - If no entry found → `{ success: false, reason: 'no_otp' }`

2. **Check expiry:**
   - If `now > expiresAt` → Delete entry, return `{ success: false, reason: 'expired' }`
   - Uses `Date.now()` comparison, not UI timer (ensures accuracy even if app is backgrounded)

3. **Check attempt limit:**
   - If `attempts >= 3` → Delete entry, return `{ success: false, reason: 'max_attempts_exceeded' }`

4. **Validate OTP code:**
   - If mismatch → Increment `attempts`, check if limit reached, return `{ success: false, reason: 'invalid_otp' }` or `'max_attempts_exceeded'`
   - If match → Delete entry (OTP consumed), return `{ success: true }`

### Expiry Handling Strategy

- **Server-like validation:** Expiry is checked using `Date` objects, not UI timers
- **Automatic cleanup:** Expired entries are deleted immediately upon validation attempt
- **UI timer:** The countdown timer in `OtpScreen` is purely visual; actual expiry is enforced by `otpManager`
- **Background safety:** Even if the app is backgrounded and the UI timer pauses, expired OTPs are correctly rejected

---

## Data Structures Used and Why

### 1. `Map<string, OtpEntry>` for OTP Storage

**Location:** `src/services/otpManager.ts`

```typescript
const store = new Map<string, OtpEntry>();
```

**Why `Map`?**

- **O(1) lookup:** Constant-time retrieval by email address
- **Natural key-value semantics:** Email → OTP entry mapping is intuitive
- **Overwrite behavior:** `store.set(email, entry)` naturally replaces old entries
- **No global variables:** Encapsulated inside `createOtpManager()` factory function
- **Per-email isolation:** Different emails maintain independent OTP state

**Alternative considered:** Array with `.find()` → Rejected due to O(n) lookup complexity

### 2. `AnalyticsLogEntry[]` in AsyncStorage

**Location:** `src/services/analytics.ts`

**Structure:**
```typescript
type AnalyticsLogEntry = {
  event: AnalyticsEventName;
  metadata?: Record<string, unknown>;
  timestamp: string;
};
```

**Storage:** JSON stringified array under key `'auth_logs'` in AsyncStorage

**Why this structure?**

- **Append-only log:** Array naturally supports chronological event logging
- **Simple serialization:** JSON.stringify/parse is straightforward for AsyncStorage
- **Queryable:** Can filter/search logs by event type, timestamp, etc.
- **Lightweight:** No complex database needed for local analytics

**Trade-off:** Not optimized for large-scale production (would use a proper analytics SDK), but perfect for interview/demo purposes

### 3. Timer State with `useRef` + Timestamps

**Location:** `src/hooks/useSessionTimer.ts`

**Structure:**
- `seconds: number` (state)
- `intervalRef: useRef<ReturnType<typeof setInterval> | null>`
- `lastTimestampRef: useRef<number | null>`
- `appStateRef: useRef<AppStateStatus>`

**Why this design?**

- **Prevents multiple intervals:** `intervalRef` ensures only one `setInterval` exists
- **Accurate timing:** Uses `Date.now()` to calculate elapsed time, not just interval ticks
- **Background/foreground handling:** `AppState` listener adjusts for time spent in background
- **Memory leak prevention:** All refs and intervals are cleaned up in `useEffect` cleanup

---

## External SDK Integration

### Choice: AsyncStorage (`@react-native-async-storage/async-storage`)

**Why AsyncStorage?**

1. **Requirement alignment:** The assignment allows "React Native MMKV / AsyncStorage (with docs reading)"
2. **Simplicity:** Perfect for local-only analytics logging without external dependencies
3. **Cross-platform:** Works identically on iOS, Android, and Web
4. **Documentation:** Well-documented official React Native community package

### Implementation Details

**Location:** `src/services/analytics.ts`

**Initialization:**
- Called in `App.tsx` on mount via `initializeAnalyticsStorage()`
- Creates `auth_logs` key if it doesn't exist
- Ensures storage is ready before any events are logged

**Events Logged:**
- `OTP_GENERATED` - When user requests OTP
- `OTP_SUCCESS` - When OTP validation succeeds
- `OTP_FAILURE` - When OTP validation fails (with reason)
- `LOGOUT` - When user logs out (with session duration)

**Storage Format:**
```json
[
  {
    "event": "OTP_GENERATED",
    "metadata": { "email": "user@example.com", "otpLength": 6 },
    "timestamp": "2026-02-12T14:30:00.000Z"
  },
  ...
]
```

**Documentation Reference:**
- [AsyncStorage Documentation](https://react-native-async-storage.github.io/async-storage/)
- Used `getItem`, `setItem` APIs as per official docs
- Implemented error handling for JSON parse failures

---

## Architecture

### Separation of Concerns

The project follows a clear architectural pattern:

```
src/
├── screens/          # UI Components (presentation layer)
│   ├── LoginScreen.tsx
│   ├── OtpScreen.tsx
│   └── SessionScreen.tsx
├── services/         # Business Logic (domain layer)
│   ├── otpManager.ts
│   └── analytics.ts
├── hooks/            # Reusable Logic (cross-cutting concerns)
│   └── useSessionTimer.ts
└── types/            # Type Definitions (contracts)
    └── auth.ts
```

**Principles:**

1. **Screens (UI Layer):**
   - Handle user interactions
   - Call services/hooks for business logic
   - No business logic inside JSX
   - All handlers use `useCallback` to prevent unnecessary re-renders

2. **Services (Business Logic):**
   - Pure functions where possible
   - Encapsulate domain rules (OTP generation, validation, expiry)
   - No UI dependencies
   - Testable in isolation

3. **Hooks (Cross-cutting):**
   - Reusable stateful logic
   - Handle side effects (timers, subscriptions)
   - Proper cleanup to prevent memory leaks

4. **Types (Contracts):**
   - Single source of truth for TypeScript types
   - Navigation param types
   - Service return types

### Hook Usage Best Practices

**`useState`:**
- Used for component-local state (email input, OTP input, error messages)
- Initialized with proper default values

**`useEffect`:**
- Dependency arrays are explicit and correct
- Cleanup functions for intervals, subscriptions, and side effects
- No missing dependencies (except intentional cases with proper eslint-disable comments)

**`useRef`:**
- Used for:
  - Interval IDs (`intervalRef`)
  - Mount status (`isMountedRef`)
  - Timestamps (`lastTimestampRef`)
  - AppState tracking (`appStateRef`)
- Prevents re-renders and memory leaks

**`useMemo`:**
- Used for expensive computations (time formatting)
- Prevents unnecessary recalculations

**`useCallback`:**
- Used for all event handlers
- Prevents unnecessary re-renders of child components
- Correct dependency arrays

### Memory Leak Prevention

1. **Intervals:**
   - Stored in `useRef` to prevent multiple instances
   - Cleared in `useEffect` cleanup
   - Cleared when component unmounts or state changes

2. **Subscriptions:**
   - `AppState.addEventListener` subscription removed in cleanup
   - Proper `subscription.remove()` call

3. **Async Operations:**
   - `isMountedRef` pattern prevents `setState` after unmount
   - All async operations check mount status before updating state

---

## Edge Cases Handled

### 1. Expired OTP

**Implementation:**
- `otpManager.validateOtp` checks `now > expiresAt` before validation
- Expired entries are deleted immediately
- UI shows clear error message: "OTP has expired. Please request a new one."

**Testing:** Wait 60+ seconds after OTP generation, then attempt validation

### 2. Incorrect OTP

**Implementation:**
- Each incorrect attempt increments `attempts` counter
- Returns `{ success: false, reason: 'invalid_otp' }` until limit reached
- UI shows: "Invalid OTP. Please try again."

**Testing:** Enter wrong OTP 1-2 times

### 3. Exceeded OTP Attempts

**Implementation:**
- After 3 incorrect attempts, entry is deleted
- Returns `{ success: false, reason: 'max_attempts_exceeded' }`
- UI shows: "Maximum attempts exceeded. Please request a new OTP."

**Testing:** Enter wrong OTP 3 times consecutively

### 4. Resend OTP Resets State

**Implementation:**
- `generateOtp(email)` overwrites existing entry with `attempts: 0`
- New expiry time is set (60 seconds from resend)
- UI timer resets to 60 seconds
- Previous OTP becomes invalid

**Testing:** Generate OTP, enter wrong code 2 times, then resend → attempts reset

### 5. App Background/Foreground

**Session Timer:**
- `useSessionTimer` uses `AppState` listener
- When app goes to background, `lastTimestampRef` is updated
- When app returns to foreground, elapsed time is calculated and added
- Timer remains accurate across background/foreground transitions

**OTP Expiry:**
- OTP expiry uses `Date` comparison, not UI timer
- Even if app is backgrounded, expired OTPs are correctly rejected
- UI countdown may be inaccurate, but validation is always correct

**Testing:** Generate OTP, background app for 30 seconds, return → timer should reflect accurate elapsed time

### 6. Multiple Emails

**Implementation:**
- `Map` keyed by email ensures isolation
- Each email has independent OTP, expiry, and attempts
- No cross-contamination between different users

**Testing:** Generate OTP for email1, then generate OTP for email2 → both should work independently

### 7. Navigation Edge Cases

- Missing email param in `OtpScreen` → Shows alert and navigates back
- Missing sessionToken param in `SessionScreen` → Handled gracefully (uses placeholder)
- Logout resets navigation stack → Prevents back navigation to authenticated screens

---

## GPT Assistance Disclosure

### What GPT Helped With

1. **Initial Project Structure:**
   - Suggested folder organization (`src/screens`, `src/services`, `src/hooks`, `src/types`)
   - Recommended separation of concerns pattern

2. **Code Skeleton:**
   - Provided initial TypeScript type definitions
   - Suggested hook patterns (`useSessionTimer`, `useCallback` usage)
   - Initial service structure (`otpManager`, `analytics`)

3. **Documentation:**
   - Helped structure README.md sections
   - Suggested explanations for architectural decisions

### What I Understood and Implemented

1. **OTP Business Logic:**
   - Designed the `Map<string, OtpEntry>` data structure for OTP storage
   - Implemented the validation flow (expiry → attempts → code check)
   - Understood why `Map` is better than array for O(1) lookups

2. **Memory Leak Prevention:**
   - Implemented proper `useRef` patterns for intervals
   - Added cleanup functions in all `useEffect` hooks
   - Understood `isMountedRef` pattern for async operations

3. **AppState Integration:**
   - Designed the background/foreground handling logic
   - Implemented timestamp-based time calculation
   - Understood why `Date.now()` is more reliable than interval ticks

4. **TypeScript Typing:**
   - Created strict types for navigation params (`AuthStackParamList`)
   - Typed all service functions and return values
   - Ensured no `any` types anywhere

5. **Architecture Decisions:**
   - Chose AsyncStorage over Firebase/Sentry for simplicity
   - Understood trade-offs of in-memory OTP storage vs persistence
   - Designed analytics logging structure

6. **Edge Case Handling:**
   - Implemented all required edge cases (expiry, attempts, resend)
   - Added proper error messages for each failure scenario
   - Ensured OTP validation is server-like (not UI-dependent)

### Learning Outcomes

- Deep understanding of React hooks (`useEffect`, `useRef`, `useMemo`, `useCallback`)
- Proper memory leak prevention patterns
- TypeScript strict typing practices
- Clean architecture principles (separation of concerns)
- App lifecycle management (background/foreground)

---

## Project Structure

```
otp-auth-app/
├── App.tsx                    # Root component, navigation setup, analytics init
├── src/
│   ├── screens/
│   │   ├── LoginScreen.tsx    # Email input, OTP generation
│   │   ├── OtpScreen.tsx      # OTP input, validation, resend, countdown timer
│   │   └── SessionScreen.tsx  # Session timer, logout
│   ├── services/
│   │   ├── otpManager.ts       # OTP generation, validation logic
│   │   └── analytics.ts       # AsyncStorage-based event logging
│   ├── hooks/
│   │   └── useSessionTimer.ts # Reusable session timer hook with AppState
│   └── types/
│       └── auth.ts            # TypeScript type definitions
├── package.json
└── README.md                  # This file
```

---

## Testing Checklist

- [x] Email validation (empty email shows error)
- [x] OTP generation (6 digits, stored per email)
- [x] OTP validation (correct code succeeds)
- [x] OTP expiry (60 seconds, rejected after expiry)
- [x] Incorrect OTP (increments attempts)
- [x] Max attempts (3 attempts, then locked)
- [x] Resend OTP (invalidates old, resets attempts)
- [x] Session timer (starts on login, stops on logout)
- [x] Background/foreground (timer remains accurate)
- [x] Analytics logging (all events logged to AsyncStorage)
- [x] Navigation flow (Login → Otp → Session → Logout → Login)

---

## Future Improvements (Not Implemented)

1. **Email Backend Integration:**
   - Replace alert dialog with actual email sending (SendGrid, Mailgun, etc.)
   - Move OTP generation to backend for security

2. **OTP Persistence:**
   - Store OTPs in AsyncStorage for app restart resilience
   - Add cleanup job for expired OTPs

3. **Enhanced Analytics:**
   - Integrate Firebase Analytics or Sentry for production
   - Add user session tracking

4. **UI/UX Enhancements:**
   - Loading states during OTP generation
   - Better error message styling
   - Accessibility improvements

---

## License

This project is created for educational and interview demonstration purposes.

---

**Built with:** React Native (Expo) + TypeScript + React Navigation + AsyncStorage
