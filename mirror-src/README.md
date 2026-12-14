# Mirror: Android TV streaming app mockup

Design-only React mockup, inspired by the Kodi skin **Bald** (https://dangerouslaser.github.io/skin.bald/).
No playback, no real sources. Live at https://wills.im/mirror/. It is meant to be rebuilt later in Jetpack Compose,
so the structure is deliberately plain: one component per screen, one focus model, one data file.

Build: `npm install && npm run build` in this folder. Output goes to `../mirror` (the folder GitHub Pages serves).
Dev: `npm run dev`. The TMDB key lives in `src/config.js` (v3 key or v4 read token, both work).

## Canvas
1920x1080 dp-style canvas, scaled to fit the window and letterboxed (`App.jsx`). Every size in the CSS is in canvas px,
so it reads 1:1 as dp on a 1080p TV. Safe margin is 96px on all sides.

## Controls
Arrow keys, Enter (OK) and Escape (Back). Nothing else is handled (`remote.js`). Maps to D-pad + select + back.

## Navigation (`App.jsx`)
A stack of screens. Push on open, pop on Back. Only the top screen receives key events; screens below keep their state
(so Back returns to the same focus). Source picker is an overlay on Details; Player replaces it.

```
Home -> Details -> (Play) Player
                -> (Sources) SourcePicker -> (OK) Player
Details -> More like this -> Details (stack grows)
Player -> Sources button -> SourcePicker
```

## Screens
- **Home** (`screens/Home.jsx`): blurred, dimmed full-screen backdrop of the focused item; large artwork card with the
  title logo; clock + info column on the right; rows of posters under it. Up/Down = row (rows slide up), Left/Right =
  item (rail slides so focus stays near the start), OK = Details. Each row remembers its own column.
- **Details** (`screens/Details.jsx`): full backdrop. Three pages stacked vertically: Overview, Cast & details,
  More like this. Focus is one list of rows; Up/Down moves row and the page follows.
  Movie rows: actions, cast, more. TV rows: actions, seasons, episodes, cast, more.
  Focusing a season tab loads that season's episodes. OK on an episode plays it.
- **SourcePicker** (`screens/SourcePicker.jsx`): hard-coded placeholder list ("Source 1 · 2160p · HDR10 · 24.1 GB"). Up/Down, OK = play.
- **PlayerOverlay** (`screens/PlayerOverlay.jsx`): the backdrop as a fake paused frame, title, progress bar, times and four
  buttons (back 10s, play/pause, forward 10s, sources). Up = progress bar (Left/Right seek 10s), Down = buttons.
  While "playing" a fake clock advances and the overlay hides after 4s; any key shows it again.

## Focus model (single approach)
Each screen owns its focus as plain state: Home `row` + `cols[row]`; Details `row` + `cols[rowName]`; the lists use one index.
A screen's key handler (`useRemote`) only changes that state; rendering applies the `focus` class to the one focused item.
Compose equivalent: a `focusedIndex` per list, `Modifier.onKeyEvent` / `FocusRequester`, and an `animate*AsState` for the ring.

One highlight everywhere (`styles.css`, `.focusable.focus`): 3px white ring, 4px gap, 8px radius (circle for people). Text-only
controls (buttons, season tabs, source rows, player buttons) use the same white as a filled shape with dark text.

## Design tokens (from Bald)
- Black background, ink `#efefef`, text at 100 / 80 / 60 / 45 % opacity, white as the only accent.
- DM Sans (OFL, same family Bald ships), weights 300 body, 400 titles, 500 genre line.
- Backdrop treatment: blurred + 34% brightness behind everything; sharp artwork only in the focused card.
- Motion: 450-600ms ease-out slides, 700ms backdrop crossfade, 220ms ring fade. Nothing bounces.

## Data (`api.js`, TMDB v3, language en-GB)
Home: `/genre/movie/list`, `/genre/tv/list`, `/trending/all/week`, `/movie/popular`, `/tv/popular`, `/movie/top_rated`.
Focused item logo: `/{movie|tv}/{id}/images?include_image_language=en,null`.
Details: `/{movie|tv}/{id}?append_to_response=credits,images,similar,release_dates|content_ratings`.
Episodes: `/tv/{id}/season/{n}`.
Images: `https://image.tmdb.org/t/p/{w185|w342|w500|w780|w1280|original}{path}`
(posters w342, backdrops w1280 on Home and original on Details/Player, logos w500, faces w185).
