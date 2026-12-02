<script setup lang="ts">
const { messages } = useLocale()
const copy = computed(() => messages.value.enigma)
const { enigmaKey } = useStageSound()

const ROWS = ['QWERTZUIO', 'ASDFGHJK', 'PYXCVBNML']
const SHOWN = 24
const POSITIONS = CRIB_CIPHERTEXT.length - CRIB.length + 1

// Read by the 3D station, which lights the same lamp on the machine in the road world.
const lamp = useState<string | null>('enigma-lamp', () => null)

let machine = createEnigma()
// Also written on the paper in the lid of the 3D machine.
const typed = useState('enigma-typed', () => '')
const coded = useState('enigma-coded', () => '')
const pressed = ref<string | null>(null)
let lampTimer: ReturnType<typeof setTimeout> | undefined
let pressTimer: ReturnType<typeof setTimeout> | undefined

// The machine has no space: it codes an X, while the typed text shows a gap.
function press(letter: string) {
  enigmaKey()
  const output = machine.press(letter === ' ' ? 'X' : letter)
  typed.value += letter
  coded.value += output
  lamp.value = output
  pressed.value = letter
  clearTimeout(lampTimer)
  clearTimeout(pressTimer)
  lampTimer = setTimeout(() => (lamp.value = null), 1200)
  pressTimer = setTimeout(() => (pressed.value = null), 160)
}

function reset() {
  machine = createEnigma()
  typed.value = ''
  coded.value = ''
  lamp.value = null
  pressed.value = null
}

// Physical keys work too. Arrows, Enter and Page keys stay with the presentation, and so does Space until something is typed.
function onKeydown(event: KeyboardEvent) {
  if (event.repeat || event.ctrlKey || event.altKey || event.metaKey) return
  if (event.target instanceof HTMLElement && event.target.closest('input, textarea, select, [contenteditable]')) return
  if (event.key === ' ') {
    // On a focused button, Space presses that button.
    if (!typed.value || event.target instanceof HTMLButtonElement || event.target instanceof HTMLAnchorElement) return
    event.preventDefault()
    event.stopImmediatePropagation()
  }
  else if (!/^[a-z]$/i.test(event.key)) {
    return
  }
  // A button clicked earlier keeps the focus: let go, or the next Space would press it again.
  else if (event.target instanceof HTMLButtonElement) {
    event.target.blur()
  }
  press(event.key.toUpperCase())
}

// Capture: runs before the presentation's own key handler, which would go to the next step on Space.
onMounted(() => window.addEventListener('keydown', onKeydown, true))
onBeforeUnmount(() => {
  window.removeEventListener('keydown', onKeydown, true)
  clearTimeout(lampTimer)
  clearTimeout(pressTimer)
  reset()
})

// Crib puzzle: slide WETTERBERICHT along the ciphertext and look for letters that land on themselves.
const position = ref(0)
const visited = ref(new Set([0]))
const clashes = computed(() => cribClashes(CRIB_CIPHERTEXT, CRIB, position.value))
const impossible = computed(() => clashes.value.length > 0)
const ruledOut = computed(() => [...visited.value].filter(p => cribClashes(CRIB_CIPHERTEXT, CRIB, p).length > 0).length)

function slide(step: number) {
  position.value = Math.min(POSITIONS - 1, Math.max(0, position.value + step))
  visited.value = new Set(visited.value).add(position.value)
}

const cipherCells = computed(() => Array.from(CRIB_CIPHERTEXT, (letter, column) => {
  const inCrib = column >= position.value && column < position.value + CRIB.length
  return { letter, crib: inCrib ? CRIB[column - position.value]! : '', clash: inCrib && clashes.value.includes(column - position.value) }
}))

const keyClass = 'w-[calc((100%-2rem)/9)] max-w-10 shrink-0 aspect-square rounded-full font-display text-sm font-semibold'
</script>

<template>
  <ContentSection id="enigma" :eyebrow="copy.eyebrow" :title="copy.title" :intro="copy.intro">
    <h3 class="font-display text-xl font-semibold text-highlighted">
      {{ copy.machine.title }}
    </h3>
    <p class="mt-1 text-sm text-muted">
      {{ copy.machine.hint }}
    </p>

    <div class="mt-3 rounded-2xl bg-white/[0.025] p-3">
      <!-- Lampboard: decorative, the coded text below is the live result. -->
      <div class="flex flex-col gap-1 rounded-xl bg-black/40 p-2" aria-hidden="true">
        <div v-for="row in ROWS" :key="row" class="flex justify-center gap-1">
          <span
            v-for="letter in row"
            :key="letter"
            class="grid place-items-center border font-display text-sm font-semibold motion-safe:transition-shadow"
            :class="[keyClass, lamp === letter
              ? 'border-amber-100 bg-amber-300 text-black shadow-[0_0_16px_4px_rgb(251_191_36/0.7)] ring-2 ring-amber-200'
              : 'border-white/10 bg-neutral-800 text-neutral-500']"
          >
            {{ letter }}
          </span>
        </div>
      </div>

      <div class="mt-2 flex flex-col gap-1" role="group" :aria-label="copy.machine.keyboard">
        <div v-for="row in ROWS" :key="row" class="flex justify-center gap-1">
          <button
            v-for="letter in row"
            :key="letter"
            type="button"
            class="grid cursor-pointer place-items-center border-2 outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2 focus-visible:ring-offset-neutral-950 motion-safe:transition-transform"
            :class="[keyClass, pressed === letter
              ? 'translate-y-0.5 scale-90 border-primary bg-primary text-white'
              : 'border-neutral-400 bg-neutral-900 text-neutral-100 hover:border-white']"
            @click="press(letter)"
          >
            {{ letter }}
          </button>
        </div>
        <button
          type="button"
          class="mx-auto mt-1 h-9 w-1/2 cursor-pointer rounded-full border-2 font-display text-sm font-semibold outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2 focus-visible:ring-offset-neutral-950 motion-safe:transition-transform"
          :class="pressed === ' '
            ? 'translate-y-0.5 scale-95 border-primary bg-primary text-white'
            : 'border-neutral-400 bg-neutral-900 text-neutral-100 hover:border-white'"
          aria-describedby="enigma-space-hint"
          @click="press(' ')"
        >
          {{ copy.machine.space }}
        </button>
        <p id="enigma-space-hint" class="text-center text-xs text-muted">
          {{ copy.machine.spaceHint }}
        </p>
      </div>

      <dl class="mt-3 grid grid-cols-[auto_1fr] items-baseline gap-x-3 gap-y-1">
        <dt class="text-xs text-muted">
          {{ copy.machine.typed }}
        </dt>
        <dd class="min-h-6 font-mono text-base tracking-[0.2em] break-all whitespace-pre-wrap text-default">
          {{ typed.slice(-SHOWN) }}
        </dd>
        <dt class="text-xs text-muted">
          {{ copy.machine.coded }}
        </dt>
        <dd class="min-h-6 font-mono text-base font-semibold tracking-[0.2em] break-all text-primary" aria-live="polite">
          {{ coded.slice(-SHOWN) }}
        </dd>
      </dl>

      <div class="mt-2 flex items-center justify-between gap-3">
        <p class="text-xs text-muted">
          {{ copy.machine.flaw }}
        </p>
        <UButton icon="i-lucide-rotate-ccw" color="neutral" variant="outline" size="sm" class="shrink-0" @click="reset">
          {{ copy.machine.reset }}
        </UButton>
      </div>
    </div>

    <h3 class="mt-8 font-display text-xl font-semibold text-highlighted">
      {{ copy.crib.title }}
    </h3>
    <p class="mt-1 text-sm text-default">
      {{ copy.crib.text }}
    </p>

    <div class="mt-3 rounded-2xl bg-white/[0.025] p-3">
      <!-- A clash is marked three ways: colour, a cross under the letter and a bold outline. -->
      <div class="grid grid-cols-[repeat(25,minmax(0,1fr))] text-center font-mono text-[0.7rem] @xl:text-base" aria-hidden="true">
        <span v-for="(cell, column) in cipherCells" :key="`c${column}`" class="py-0.5 text-default">{{ cell.letter }}</span>
        <span
          v-for="(cell, column) in cipherCells"
          :key="`w${column}`"
          class="min-h-6 rounded-sm py-0.5 font-semibold"
          :class="cell.clash ? 'bg-error/25 text-error outline outline-2 outline-error' : cell.crib ? 'bg-primary/20 text-primary' : ''"
        >{{ cell.crib }}</span>
        <span v-for="(cell, column) in cipherCells" :key="`x${column}`" class="min-h-5 font-bold text-error">{{ cell.clash ? '×' : '' }}</span>
      </div>

      <div class="mt-2 flex flex-wrap items-center justify-between gap-2">
        <UButton icon="i-lucide-chevron-left" color="neutral" variant="outline" size="sm" :disabled="position === 0" @click="slide(-1)">
          {{ copy.crib.previous }}
        </UButton>
        <span class="text-sm text-muted">{{ copy.crib.position(position + 1, POSITIONS) }}</span>
        <UButton trailing-icon="i-lucide-chevron-right" color="neutral" variant="outline" size="sm" :disabled="position === POSITIONS - 1" @click="slide(1)">
          {{ copy.crib.next }}
        </UButton>
      </div>

      <div aria-live="polite">
        <p class="mt-2 flex items-start gap-2 text-sm" :class="impossible ? 'text-error' : 'text-success'">
          <UIcon :name="impossible ? 'i-lucide-circle-x' : 'i-lucide-circle-check'" class="mt-0.5 size-4 shrink-0" />
          {{ impossible ? copy.crib.impossible : copy.crib.possible }}
        </p>
        <p class="mt-1 text-xs text-muted">
          {{ copy.crib.ruledOut(ruledOut, POSITIONS) }}
        </p>
      </div>
    </div>

    <div class="mt-8 grid gap-4 @3xl:grid-cols-2">
      <div>
        <h3 class="font-display text-xl font-semibold text-highlighted">
          {{ copy.who.title }}
        </h3>
        <ul class="mt-2 flex list-disc flex-col gap-1.5 pl-5 text-sm text-default">
          <li v-for="point in copy.who.points" :key="point">
            {{ point }}
          </li>
        </ul>
      </div>
      <div>
        <h3 class="font-display text-xl font-semibold text-highlighted">
          {{ copy.human.title }}
        </h3>
        <p class="mt-2 text-sm text-default">
          {{ copy.human.text }}
        </p>
      </div>
    </div>
  </ContentSection>
</template>
