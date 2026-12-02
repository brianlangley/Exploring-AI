# Security class additions: implementation plan

**Goal:** four new presentation steps for a cyber security class: Enigma, the PS3 supercomputer room, "local is not secure", and prompt injection.

**Approach:** all copy is already in `app/locales/en.ts` and `nl.ts` (keys `enigma`, `ps3`, `security`, `injection`). Four tasks with separate files run in parallel (Sonnet agents), then one review in the browser.

## Decisions

- Enigma is built in code, not downloaded: the free Sketchfab model needs the user's login, and the code version can light its lamps while you type. Swapping in the Sketchfab model later only touches `buildEnigma.ts`.
- PS3: "Playstation 3" by SAN71AG0_LC, CC BY 4.0, https://sketchfab.com/3d-models/playstation-3-16c8c981ab544f39a415122f2d3524fd (file from the public Objaverse dataset, original in `models-source/playstation_3.glb`). Fat model, no logos.
- The PS3 room is its own world with walls, so it feels like a room. Exactly 1,760 consoles, instanced.
- Prompt injection is its own step: drop it by removing one line in `presentationSteps.ts` and one in `index.vue`.
- Telegraph and Marconi are out.

## Global constraints

- No new dependencies in `package.json`. Nuxt 4, Vue 3, Three.js 0.187, Tailwind 4, Nuxt UI 4.
- No facts or visible text outside the locale files. Do not edit the locale files.
- Edit only the files your task owns. No commits, no branch changes, no dev server: other agents work in this folder at the same time.
- Follow the neighbours: `ContentSection` wrapper, `@3xl:` container queries, single quotes, no semicolons, comments that say why.
- Keyboard reachable, visible focus, `aria-live="polite"` for results, never colour alone, `prefers-reduced-motion` respected.
- `npx eslint <your files>` passes.

## Step order (19)

intro, **enigma**, y1950, y1966, **ps3**, y2012, y2022, y2026, what, device, models, demo, **security**, **injection**, costs, verdict, alternatives, further, end

## Task A: Enigma

Create `app/utils/enigma.ts`, `tests/enigma.test.ts`, `app/utils/buildEnigma.ts`, `app/components/EnigmaSection.vue`.

- `enigma.ts` (pure, no imports):
  - `createEnigma(start?: string): { press: (letter: string) => string, positions: () => string }`. Rotors I, II, III (left to right), reflector B, ring settings A, no plugboard, start `AAA`. Rotors step before coding, with the correct double step.
  - `encipher(text: string, start?: string): string`
  - `CRIB = 'WETTERBERICHT'`, and `CRIB_CIPHERTEXT` = `HEUTEWETTERBERICHTNORDSEE` enciphered from a start position that rules out 4 to 9 of the 13 crib positions.
  - `cribClashes(ciphertext: string, crib: string, position: number): number[]` = indexes in the crib where both letters are equal.
- Tests, run with `node --test tests/enigma.test.ts`: `AAAAA` gives `BDZGO`; enciphering twice gives the original; 500 times `A` never gives `A`; from start `ADU` the positions after 1, 2 and 3 presses are `ADV`, `AEW`, `BFX`; crib position 5 (0-based, the true one) has no clash; 4 to 9 positions clash.
- `buildEnigma.ts`: `buildEnigma(THREE): { group: Three.Group, setLamp: (letter: string | null) => void }`. Open wooden case with lid, black metal top plate, 3 rotor wheels, lampboard of 26 and keyboard of 26 in the real layout (QWERTZUIO / ASDFGHJK / PYXCVBNML), plugboard at the front with some cables. About 2.2 units wide, stands on y = 0, front faces +z. Letters by canvas texture. The lit lamp glows warm yellow.
- `EnigmaSection.vue`: `ContentSection id="enigma"`. On-screen keyboard and lampboard, typed and coded text (last 24 letters), reset. Physical A to Z keys work while mounted (ignore ctrl/alt/meta, repeats, and typing in fields); listener removed on unmount. Writes the lit letter to `useState<string | null>('enigma-lamp', () => null)`, off again after 1.2 s and on unmount. Crib puzzle: ciphertext row, crib row below it at the current position, clashing letters marked with colour and a symbol, previous/next buttons, count of ruled out positions. Then `who` and `human`.

## Task B: PS3 room

Create `public/models/ps3.glb`, `app/utils/ps3Room.ts`, `app/components/Ps3Section.vue`. Edit `public/models/CREDITS.md`, `data/credits.json`.

- From `models-source/playstation_3.glb`: drop the controller, keep the console, simplify to at most about 600 triangles, weld, Meshopt, with `npx @gltf-transform/cli` or a scratch script outside the repo. Target under 60 kB.
- `ps3Room.ts`: `buildPs3Room(THREE): Promise<{ group: Three.Group, update: (seconds: number) => void }>`. Room about 16 wide (x), 24 deep (z from +4 to -20), 5 high; local origin on the floor near the front. Walls, floor, ceiling, light strips, metal racks in rows along a central aisle, filled with consoles. Exactly 1,760 consoles in total (`InstancedMesh`), including one larger hero console in front on a low stand at (0, 0, 0). Each console has a small status light (second `InstancedMesh`) that blinks in waves down the aisle, as if work is being handed out; steady when reduced motion is on. Network cables from racks up to trays on the ceiling. Use `loadModel`. At most 6 lights, no shadows.
- `Ps3Section.vue`: `ContentSection id="ps3"`, stats row, how, hack, twist, lesson.

## Task C: Security sections

Create `app/components/SecuritySection.vue`, `app/components/InjectionSection.vue`.

- Security: lab with two `USwitch` controls. Share off = `closed`; share on and token off = `open`; both on = `locked`. Terminal-like box shows `curl http://192.168.1.20:1234/v1/models` and the output, verdict below with icon. The token switch stays usable when share is off. Flaws as a list, checklist as `ol`.
- Injection: analogy first, then the demo: CV as a white page, "ask" shows question and answer, then "reveal" shows the hidden line highlighted in the page. The hidden line is not in the DOM before the reveal. Reset. Then offline, defend, human.

## Task D: Wiring

Edit `presentationSteps.ts`, `usePresentationStage.ts`, `historyRoad.ts`, `StepPanel.vue`, `FloppyHelper.vue` (moods only), `IntroTeaser.vue`, `intro.vue`, `index.vue`, `useSiteNavigation.ts`, `SourcesSection.vue`.

- World `ps3` at `[240, 0, 0]`, station `enigma` at z = 16. Steps and slugs: `enigma`/`enigma` (road, section), `ps3`/`playstation` (ps3, section), `security`/`beveiliging` (desk, section), `injection`/`verborgen-opdracht` (desk, section).
- `showOnlyCameraWorld` handles the fourth world, also when a world is not loaded.
- The stage passes `enigma-lamp` to `road.setEnigmaLamp(letter)`. `setOpacity` on the station must not break the lamp.
- Site page: Security and Injection after Download. Enigma and PS3 only in the presentation.

## Review

Lint, tests, `npm run build`, then walk all 19 steps forwards and back in the browser, both languages, desktop and phone width, console clean.
