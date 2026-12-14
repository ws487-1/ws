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
Arrow keys, Enter (OK) and Backspace (Back). Escape does nothing in the app; in fullscreen the browser uses it to leave fullscreen. Nothing else is handled by the screens (`remote.js`). Maps to D-pad + select + back.
One extra, app-wide key: **F** toggles fullscreen (`useFullscreenKey` in `App.jsx`; no Compose equivalent needed, a TV is always fullscreen).
Esc is not locked, so it exits fullscreen normally.
means Back and holding Esc leaves fullscreen. Firefox/Safari have no Keyboard Lock: there Esc leaves fullscreen first, press F to re-enter.

## Navigation (`App.jsx`)
A stack of screens. Push on open, pop on Back. Only the top screen receives key events; screens below keep their state
(so Back returns to the same focus). Source picker is an overlay on Details; Player replaces it.

```
Menu (entry) -> Films / TV (Browse) -> Details -> (Play) Player
             -> Search, Settings (Placeholder)         -> (Sources) SourcePicker -> (OK) Player
Menu preview rail -> Details
Details -> More like this -> Details (stack grows)
Player -> Sources button -> SourcePicker
```

## Screens
- **Menu** (`screens/MenuHome.jsx`): the entry screen, after Bald's Home. Clock and a vertical main menu (Films, TV, Search, Settings) on the right,
  the featured artwork card of the selected section on the left (cycles through the top 6 items every 9s), and a preview rail underneath.
  Up/Down = menu item, OK opens it. Right moves into the preview rail (Left from the first poster comes back), OK on a poster opens Details.
  Search and Settings open a placeholder screen.
- **Browse** (`screens/Browse.jsx`, Films or TV; was "Home"): blurred, dimmed full-screen backdrop of the focused item; large artwork card with the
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

## Artwork and loading
Every image is TMDB `original`. To keep focus moves smooth: neighbours of the focused item (backdrop + logo file + logo image) are
preloaded (`useWarm`, `warm` in `api.js`); posters only load near the focus (`Poster` in `ui.jsx`). The title logo appears 40ms after the
backdrop is on screen with a 120ms fade (`LateLogo`).

## Shared-element transition
OK on a poster expands the artwork card into the full-screen Details backdrop; Back shrinks it again (~460ms). `App.jsx` measures the card
rectangle (canvas coordinates), then animates one `<Fly>` image (same URL, so no reload) between that rectangle and full screen.
Details has phases: `opening` (backdrop hidden, content hidden), `open`, `closing`. In Compose this is a SharedTransitionLayout /
`Modifier.sharedBounds` on the backdrop image.

## Round 4
- Details buttons are a vertical text list (no fill, no dash): Play on movies; Play S1 E1 (or Resume Sx Ey when progress exists) and Episodes on series. Focus = white + 1.07 scale, like the Home menu.
- The dash focus indicator is gone everywhere. Home menu focus = white + 1.07 scale.
- Back is Backspace everywhere. Play opens Sources, a chosen source opens the player.
- Episodes page: Up/Down episode, Left/Right season, OK Sources, Backspace back to the overview. No white outline on the focused episode.
- Home -> Movies/TV opens Browse on the item the preview was showing. Browse and menu screens do not fade in, and the first backdrop image is shown immediately, so the hand-off is seamless.
- Backdrop crossfade is a stack: new image decoded before fading in, lower layers kept until the top one is fully shown.
- Title in the info column is weight 700 at 36px. Posters are dimmed (brightness .5) except the highlighted one.

## Round 5, phase 1
- Correction: the "F Fullscreen" hint is removed too. No on-screen key or control hints anywhere; F still toggles fullscreen.
- Posters: no white outline. The highlighted poster scales to 1.08 with a slight overshoot (spring ease) and brightens to 1.06; the others stay dimmed to 50%. More like this cards: same idea (scale 1.05, no outline).
- Backdrop crossfade when flicking: 420ms (was 1.2s), still stacked and decoded first so rapid scrolling never dips. The poster rail slides with the spring ease.
- Details entry: once the expand lands, logo, meta, genres, overview, buttons and the page bar rise 14px and fade in over 280ms, staggered 40-50ms apart.
- Expand shade: the moving image carries the card's own light shade from the first frame and cross-blends it into the Details gradient (180ms delay, 420ms), so the shade never lifts. On Back the Details gradient stays on the moving image and cross-blends back to the card shade while it shrinks; the close now waits until that blend has finished.
- Cast & details / Episodes / More like this: the Details gradient stays and a flat 74% black layer fades in over it (before, the gradient was swapped for the flat colour, which started from transparent: the flash).
- Series Play button: "Play", or "Resume Sx Ey" when progress exists. Never "S1 E1".
- Episodes: Down from the buttons goes to Cast & details. Episodes opens only with OK on the Episodes button. On the Episodes page Up at the first and Down at the last episode do nothing; Backspace returns to the overview.
- Hints: navigation hints removed everywhere; only "F Fullscreen" remains on Home.
- Fixed: the "Movies / Trending this week" label no longer shows for Search and Settings on Home.

## Round 5, phase 2: sounds
UI sounds through the Web Audio API (`src/sound.js`). Files are fetched at load and decoded on the first key press, so playback is immediate (a first key that arrives while decoding still plays, if ready within 400ms).
- nav: every arrow key. Throttled to one per 55ms, pitch varied ±4% at random.
- select: Enter. back: Backspace. type: search keyboard (phase 3). greet: greeting (phase 3). error: reserved for list edges.
- Settings (Home > Settings): Sounds On/Off (default On), Volume (default 50%), Sound set (Deep default, Glass, Pulse), and "Try the sound sets" which opens `/mirror/sounds.html`. Settings are stored in localStorage (`mirror.settings`).
- Audition page `/mirror/sounds.html`: Up/Down picks a set, arrows play nav, Enter select, Backspace back, letter keys type; click any event. "Use this set" makes it the app's set.

Sources and licences (all CC0 1.0, no attribution required; credited anyway):
- Kenney "Interface Sounds" (CC0), https://kenney.nl/assets/interface-sounds, via https://github.com/Calinou/kenney-interface-sounds
- Kenney "UI Audio" (CC0), https://kenney.nl/assets/ui-audio, via https://github.com/Calinou/kenney-ui-audio
- Sonniss GDC bundles were considered but not used: their licence allows use inside a finished project but not redistributing the sounds as files, and a public static site serves the files directly.
Processing (ffmpeg, script kept at /workspace/mirror/sounds-src/process.py): trim silence, pitch down 10-40% for depth, low-pass 1-2.6 kHz, fades, loudness-normalised, nav/type lowered further. Shipped as .ogg (Vorbis) with .mp3 fallback, 2-7 KB each, in `public/sounds/<set>/`.
- Deep (default): nav bong_001, select maximize_008, back minimize_008, type rollover6 (UI Audio), greet maximize_006, error error_005.
- Glass: nav rollover6, select question_004, back minimize_006, type drop_003, greet question_004, error error_006.
- Pulse: nav drop_003, select confirmation_001, back select_006, type bong_001, greet confirmation_001, error error_008.

## Round 5, phase 3: catalogs, search, saved, people, settings, greeting
- **Catalogs** (Movies / TV from Home): Movies rows Trending, Popular, Top rated, In cinemas, Upcoming + 12 genre rows; TV rows Trending, Popular, Top rated, On the air, Airing today + 10 genre rows. Rows load lazily (current + next two). Moving right within 6 of the end loads the next TMDB page (up to 20 pages). Empty rows are skipped on Up/Down.
- **Search** (Home > Search): on-screen keyboard (arrows + OK), physical keyboard typing also works. Results from TMDB multi search (movies, TV, people), debounced 300ms. Right from the keyboard's edge goes to results; Left from the first result returns to the keyboard. Backspace deletes a letter while the keyboard is focused (goes back when empty). OK on a result opens Details, OK on a person opens their page. Empty state: trending this week + recent searches (Down from trending reaches them, OK re-runs one). Typing plays the type sound.
- **Saved**: Details has a Save / Saved text button under Play (and Episodes). Saved titles persist in localStorage (`mirror.saved`). Home menu has a Saved entry that shows them as a row.
- **People**: on Cast & details, OK on a cast member opens their page: backdrop from their best-known title, photo, bio, known for, Movies and TV rows, and a Popular / Newest sort toggle (last row, OK or Left/Right switches). OK on a title opens its Details; Backspace walks back through the history.
- **Settings**: Sounds, Volume, Sound set, Try the sound sets, Greeting on/off, Your name (on-screen keyboard or physical typing), Clear saved titles and recent searches, Credits.
- **Greeting**: first load of a session only, if enabled. Black screen, soft tone, "Good evening, Will." (time of day: morning before 12, afternoon before 18, otherwise evening), fades into Home in about 2.3s, any key skips it.
- No on-screen key or control hints anywhere.
