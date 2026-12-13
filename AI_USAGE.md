# AI Usage

This document describes how AI tools were used during the development of
AstroVista for IN3210 Assignment 2, and how their output was reviewed and
corrected before being accepted.

## Tools used

- **ChatGPT** — architecture and implementation guidance, React Native /
  TypeScript code assistance, debugging support, and documentation drafting.
- **Antigravity** — supplementary AI-assisted development support for UI
  improvements and code review during the polishing phases.

The developer did not accept AI output blindly: every suggestion was reviewed
against the actual codebase, tested with Jest/TypeScript/ESLint, and verified
on a physical Android device where relevant.

## How AI was used

### Architecture and implementation guidance

AI assistance was used to plan the feature-based folder structure
(`src/features/*` with screens, slices, API and storage layers), the Redux
Toolkit async-thunk design, typed React Navigation parameters, and the
separation of secure token storage (Keychain) from ordinary preferences
(AsyncStorage).

### React Native / TypeScript code assistance

AI helped draft and iterate on:

- `createAsyncThunk` slices with `condition` guards and serialized favourite
  mutations.
- API clients with timeout handling, HTTP-status-first error mapping and
  runtime response validation.
- Theme infrastructure (`ThemeContext`, design tokens, system/light/dark
  resolution).

### UI improvements

AI-assisted iterations covered the Welcome screen (Ken Burns background,
stars, scrims), the editorial card designs, the trending rail, and the
Article Details layout (hero image, meta row, expandable summary, related
launches/events, share action).

### Debugging and testing

AI was used to investigate the "nodes cannot be imperatively created in React
Native" runtime error (traced to RN 0.88's DOM compatibility layer, not app
code) and the loading-indicator flicker (root-caused to the empty-feed
auto-paging transition). Test suites were expanded with AI assistance and all
results were verified locally.

## Corrected AI-generated output

### Example 1 — Custom GalaxySpinner replaced by native ActivityIndicator

**Initial AI-assisted output.** A custom `GalaxySpinner` component was
introduced for loading states: an `Animated` rotating border ring with a white
disc, used for the initial feed load, pagination footer, session restore,
Favourites and Article Details loading screens.

**Why it was unsuitable.** The custom animation did not match the native
pull-to-refresh indicator's look, and the initial Latest Discoveries loader
exhibited flicker behaviour during the auto-paging transition.

**What was requested instead.** The developer asked for React Native's native
`ActivityIndicator` only — no custom `Animated` rotations, rings, arcs, dots,
glow or decorative effects — sized ~40–44 for initial load and ~32–36 for
pagination, theme-aware, and mounted continuously without remounting between
Redux updates.

**Final implementation.** `GalaxySpinner` was deleted entirely;
`HomeFeedScreen` and `LoadingState` now render a single native
`ActivityIndicator` (`colors.primary.main`), and `latestDiscoveriesLoading`
keeps the centered loader mounted while auto-paging fills an empty feed.
Verified with Jest regression tests, `tsc --noEmit`, ESLint, and on-device
observation.

### Example 2 — MaterialIcons heart attempt reverted

**Initial AI-assisted output.** To keep the favourite heart's shape identical
between empty and filled states, a second icon font
(`@react-native-vector-icons/material-icons`) was added with
`favorite`/`favorite-border` glyphs.

**Why it was unsuitable.** The icon font is bundled into the APK at native
build time; on the installed build the glyph rendered blank (only the button
background showed), and the package also broke Jest parsing until mocked.

**What was requested instead.** The developer asked to remove all heart
changes and restore the previous Feather-based implementation.

**Final implementation.** The MaterialIcons dependency was uninstalled, the
Jest mock removed, and `FavouriteButton` restored — verified by the full test
suite passing.

## Verification culture

For every AI-assisted change the developer:

1. Reviewed the diff for scope creep and unrelated changes.
2. Ran `npx jest --runInBand --forceExit`, `npx tsc --noEmit` and
   `npx eslint src --max-warnings 0`.
3. Tested interactive behaviour (theme toggle, heart toggle, loading
   indicators, pagination) on a physical Android device.
4. Reverted or reworked output that failed verification rather than shipping
   it.
