# AstroVista — Space & Science Discovery App

AstroVista is a React Native mobile application for discovering space and
science news, built for **IN3210 Mobile Applications Development — Assignment 2**.

The app's domain is **Space & Science**, with **Infinite Scroll** as the
assignment twist: the news feed loads additional articles automatically as the
user scrolls, powered by real pagination against the Spaceflight News API.

## Features

- **Authentication & registration** — sign in / create account via the
  DummyJSON demo API, with client-side form validation, session restore on
  app launch, and logout.
- **Space news discovery** — a curated home feed of the latest space articles
  with a featured hero story, a "Trending in Space" horizontal rail, and
  "Latest Discoveries" sections. The Home screen handles all feed states
  explicitly:
  - initial loading state (centered native indicator),
  - error state with a retry action,
  - empty state when there are no suitable articles,
  - loading-more state during infinite scrolling,
  - pull-to-refresh.
- **Infinite scrolling** — automatic next-page fetching with duplicate
  protection, a loading-more indicator, pull-to-refresh, and manual retry on
  page failures.
- **Search & category filters** — live text search across title, summary and
  news source, plus category chips (All, Space, Astronomy, Missions,
  Technology).
- **Article details** — hero image, source, dates, authors, expandable
  summary, related launches/events metadata, native share, external-link
  action, and favourite toggle.
- **Favourites** — save articles locally, browse them on a dedicated tab with
  category filtering and a "Recent Discoveries" rail.
- **Light, Dark & System themes** — persisted theme preference with a header
  toggle on every screen.

## Technologies and libraries

- **React Native 0.88.1** (CLI, no Expo) with **TypeScript**
- **Redux Toolkit + React Redux** — global state and async thunks
- **React Navigation** — native-stack + bottom-tabs, fully typed routes
- **DummyJSON** (`https://dummyjson.com`) — demo authentication API
- **Spaceflight News API v4** (`https://api.spaceflightnewsapi.net/v4`) —
  articles feed and article details
- **react-native-keychain** — secure token storage
- **@react-native-async-storage/async-storage** — favourites, theme preference
- **@react-native-vector-icons/feather** — the only icon library used; all UI
  icons are Feather glyphs
- **react-native-safe-area-context / gesture-handler / screens** — navigation
  and layout support
- **Jest + react-test-renderer + @testing-library/react-native** — testing

## Prerequisites and installation

- Node.js **>= 22.11.0** (see `engines` in `package.json`)
- Android: Android Studio + SDK, or Xcode for iOS (macOS only)

```bash
npm install
```

Run the app:

```bash
npm run android   # react-native run-android
npm run ios       # react-native run-ios (macOS only)
npm start         # Metro bundler
```

## API integration

### Authentication — DummyJSON

`src/features/authentication/api/authApi.ts` calls `https://dummyjson.com`:

- `POST /auth/login` — returns user profile + access/refresh tokens
- `POST /users/add` — registration
- `GET /auth/me` — validates a stored session on app launch

Every request has a 15 s timeout via `AbortController`, checks HTTP status
before parsing the body, and wraps failures in `AuthApiError`.

### News — Spaceflight News API v4

`src/features/home-feed/api/homeFeedApi.ts` and
`src/features/article-details/api/articleDetailsApi.ts` call
`https://api.spaceflightnewsapi.net/v4`:

- `GET /articles/?limit={n}&offset={n}` — paginated latest articles
- `GET /articles/{id}/` — single article for the details screen

Responses are validated at runtime (`isValidArticle`); malformed payloads,
HTTP errors, network failures and timeouts surface as `HomeFeedApiError` with
a safe message shown in the UI's error states.

## Application architecture

Feature-based structure under `src/`:

```
src/
├── app/
│   ├── navigation/     # AppNavigator, typed route params
│   ├── providers/      # Redux + Theme + SafeArea providers
│   └── store/          # configureStore, typed hooks
├── components/ui/      # shared primitives (Button, Card, Input, ...)
├── features/
│   ├── authentication/ # auth screens, authSlice, tokenStorage, validation
│   ├── home-feed/      # feed screen, homeFeedSlice, API, article cards
│   ├── article-details/# details screen, slice, API
│   └── favourites/     # favourites screen, slice, AsyncStorage
├── hooks/              # useResponsive
└── theme/              # ThemeContext, design tokens, toggle
```

```mermaid
flowchart LR
    Screens[Feature Screens] -->|useAppSelector / useAppDispatch| Store[(Redux Store)]
    Store --> Thunks[Async Thunks]
    ThunkAPI[authApi / homeFeedApi / articleDetailsApi] --> Remote[DummyJSON + Spaceflight News API]
    Thunks --> Storage[Keychain / AsyncStorage]
    Screens --> Nav[React Navigation]
    Nav --> Types[Typed Route Params]
```

- `AppProviders` wires the Redux `Provider`, `ThemeProvider`, `StatusBar`
  sync and `SafeAreaProvider`, and kicks off `loadFavourites()` on launch.
- `AppNavigator` restores the session, then swaps between the Auth stack
  (Welcome → Login / Register) and the authenticated Main tabs + Details.

## Navigation

- **Auth flow**: `Welcome` → `Login` ⇄ `Register` (native stack, guest only).
- **Authenticated**: bottom tabs `Home` and `Favourites`; `Details` pushed on
  the root stack.
- **Typed routes**: `RootStackParamList`, `MainTabParamList` and
  `AuthStackParamList` in `src/app/navigation/types.ts`. Article details is
  navigated to with **only** `{ itemId: number }` — the screen fetches the
  article itself, so no stale article objects are passed through navigation.

## State management

Redux Toolkit with `createAsyncThunk` + `createSlice` per feature:

- **authSlice** — `loginUser`, `registerUser`, `restoreSession`,
  `logoutUser`; `status: idle | loading | authenticated | unauthenticated |
  restoring`, user profile and safe error strings.
- **homeFeedSlice** — `fetchHomeFeed`, `refreshHomeFeed`, `fetchNextPage`
  with `condition` guards against duplicate in-flight requests;
  `paginationStatus` tracks page-level loading/failure separately.
- **articleDetailsSlice** — `fetchArticleDetails(itemId)`; guards against
  duplicate in-flight requests for the same id and ignores out-of-order
  responses for superseded ids.
- **favouritesSlice** — `loadFavourites`, `addFavourite`, `removeFavourite`,
  `clearFavourites`; mutations are serialized through a pending-mutation
  queue so AsyncStorage writes cannot race.

## Data persistence and security

| Data | Storage | Why |
|---|---|---|
| Access/refresh tokens | **react-native-keychain** | Hardware-backed keystore; tokens never touch ordinary storage |
| Favourites | **AsyncStorage** | Non-sensitive user content; survives restarts |
| Theme preference (`light`/`dark`/`system`) | **AsyncStorage** | UI preference only |

Tokens are stored as a JSON payload under a single Keychain service entry and
are cleared on logout or when the API rejects them. AsyncStorage holds only
non-sensitive data — the two are deliberately kept separate.

## Infinite Scroll implementation

- `FlatList.onEndReached` dispatches `fetchNextPage()` when the user nears
  the bottom; the thunk's `condition` guard prevents duplicate/concurrent
  page requests.
- **Offset tracking**: `nextOffset` counts API records consumed, not
  displayed articles — deduplication can make the displayed count lower, and
  tracking records prevents requesting the same page twice.
- **Duplicate prevention**: `mergeArticles` dedupes incoming pages by
  `article.id`.
- **Loading-more indicator**: a native `ActivityIndicator` in the list
  footer, kept mounted continuously while `autoPaging` is active.
- **Pull-to-refresh**: native `RefreshControl` dispatches
  `refreshHomeFeed()`, which replaces the feed from offset 0.
- **Thin feeds / auto-paging**: when the relevance filter leaves fewer than
  4 articles, the screen automatically chains `fetchNextPage` until enough
  content exists or pages run out; the centered loader stays mounted during
  this phase.
- **Errors**: page failures set `paginationStatus: 'failed'`, show an inline
  message and a manual "Retry" action — no automatic retry loops.

## UI and themes

- **Light / Dark / System** themes via `ThemeContext`: the preference is
  persisted, resolved against the OS scheme, and applied through design
  tokens (`src/theme/tokens/`). A `ThemeToggleButton` appears in the header
  of every screen including Sign In and Create Account.
- **Responsive layout**: `useResponsive` hook, safe-area insets, minimum
  48 dp touch targets via `hitSlop`/sizing.
- **Shared components**: `Button`, `Card`, `Input`, `SearchBar`,
  `CategoryChip`, `SectionHeader`, `EmptyState`, `LoadingState`,
  `ArticleImage` (branded placeholder + error fallback) — all theme-aware.
- **Loading UX**: native `ActivityIndicator` matching the pull-to-refresh
  style; no custom spinner animations.

## Code quality

- TypeScript is used throughout the application (`tsc --noEmit` clean).
- Feature-based folder structure keeps each domain (authentication, home
  feed, article details, favourites) self-contained with its own screens,
  state, API and storage layers.
- Shared UI primitives (`Button`, `Card`, `Input`, `SearchBar`,
  `EmptyState`, `LoadingState`, `ArticleImage`, ...) are reused across
  screens instead of duplicating markup.
- API clients, Redux state and UI rendering are strictly separated — screens
  never call `fetch` directly.
- ESLint is configured via `@react-native/eslint-config`
  (`npm run lint`); the latest verified run on the testing branch passed
  with `--max-warnings 0`.

## Testing

Coverage includes unit tests for reducers/thunks, API clients (HTTP, timeout,
malformed responses), storage layers, validation, navigation flow, screen
behaviour (loading/error/retry/pagination/favourites/theme), and React
Native Testing Library component tests.

Latest verified results (testing branch): **27 suites / 293 tests passed**,
TypeScript clean, ESLint clean (`--max-warnings 0`).

```bash
npm test            # jest
npx tsc --noEmit    # typecheck
npm run lint        # eslint .
```

## Key decisions

1. **Keychain for tokens, AsyncStorage for everything else.** Auth tokens are
   credentials — they belong in the platform keystore where they are
   encrypted and access-controlled. Favourites and the theme preference are
   non-sensitive, so ordinary AsyncStorage is simpler and sufficient. Mixing
   them would either weaken token security or add pointless keystore churn.

2. **Pagination offset tracked independently of displayed count.** The API
   paginates by record offset, but `mergeArticles` drops duplicates by id, so
   `articles.length` can be smaller than the number of records already
   consumed. Tracking `nextOffset` separately guarantees the next request
   always asks for unseen records — using the displayed count would re-fetch
   (and re-drop) the same page forever.

3. **Redux Toolkit async thunks with `condition` guards.** All remote state
   goes through `createAsyncThunk`, which gives pending/fulfilled/rejected
   lifecycle actions for free. The `condition` option prevents duplicate
   in-flight requests (double-tap login, repeated `onEndReached`, screen
   remounts) without manual flags in components.

4. **Fetch-by-id for article details.** Navigation passes only `itemId`; the
   details screen loads the article itself. This avoids stale data when the
   same article is opened from different lists and keeps route params
   serializable and minimal.

5. **Client-side relevance filtering.** The Spaceflight News API occasionally
   ingests classroom lesson content; a conservative `articleRelevance` filter
   drops lesson-style items while erring toward keeping ambiguous space news,
   and auto-paging compensates when a page filters down to a thin feed.

## Screenshots

<table cellpadding="10" cellspacing="0">
  <tr>
    <td align="center" valign="top" width="33%">
      <strong>Welcome</strong><br /><br />
      <img src="docs/screenshots/welcome.png" width="230" alt="Welcome" />
    </td>
    <td align="center" valign="top" width="33%">
      <strong>Login</strong><br /><br />
      <img src="docs/screenshots/login.png" width="230" alt="Login" />
    </td>
    <td align="center" valign="top" width="33%">
      <strong>Register</strong><br /><br />
      <img src="docs/screenshots/register.png" width="230" alt="Register" />
    </td>
  </tr>
  <tr>
    <td align="center" valign="top" width="33%">
      <strong>Home (Dark Mode)</strong><br /><br />
      <img src="docs/screenshots/home.png" width="230" alt="Home dark mode" />
    </td>
    <td align="center" valign="top" width="33%">
      <strong>Article Details</strong><br /><br />
      <img src="docs/screenshots/details.png" width="230" alt="Article details" />
    </td>
    <td align="center" valign="top" width="33%">
      <strong>Favourites</strong><br /><br />
      <img src="docs/screenshots/favourites.png" width="230" alt="Favourites" />
    </td>
  </tr>
  <tr>
    <td align="center" valign="top" width="33%">
      <strong>Search</strong><br /><br />
      <img src="docs/screenshots/search.png" width="230" alt="Search" />
    </td>
    <td align="center" valign="top" width="33%">
      <strong>Infinite Scroll</strong><br /><br />
      <img src="docs/screenshots/infinite-scroll.png" width="230" alt="Infinite scroll" />
    </td>
    <td align="center" valign="top" width="33%">
      <strong>Home (Light Mode)</strong><br /><br />
      <img src="docs/screenshots/light-mode.png" width="230" alt="Home light mode" />
    </td>
  </tr>
</table>


## Repository

https://github.com/madhubhashaniwgs/AstroVista
