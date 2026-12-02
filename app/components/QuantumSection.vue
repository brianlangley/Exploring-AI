<script setup lang="ts">
const { messages } = useLocale()
const copy = computed(() => messages.value.quantum)

// Read by the 3D quantum computer, which starts to glow. Off again when the step closes.
const isRunning = useState('quantum-running', () => false)
onBeforeUnmount(() => {
  isRunning.value = false
})

type Lock = 'old' | 'new'
const lock = ref<Lock>('old')
const lockItems = computed(() => (['old', 'new'] as const).map(value => ({ value, ...copy.value.demo.locks[value] })))

// Made-up scrambled text, not prose and not real encryption (the card says it is simulated).
const SCRAMBLED: Record<Lock, string> = {
  old: '9f3c a17e 04bd 6e52 c8f0 2b91 d7a4 5e1c',
  new: 'e27a 5d08 b1f6 93cc 40ea 7f35 1a8d c649',
}

const isBroken = computed(() => isRunning.value && lock.value === 'old')
const verdict = computed(() => copy.value.demo.verdicts[lock.value][isRunning.value ? 'on' : 'off'])
// Icon plus colour plus text, never colour alone.
const look = computed(() => isBroken.value
  ? { icon: 'i-lucide-lock-open', color: 'text-error' }
  : { icon: 'i-lucide-lock', color: 'text-success' })
</script>

<template>
  <ContentSection id="quantum" :eyebrow="copy.eyebrow" :title="copy.title" :intro="copy.intro">
    <div class="flex flex-col gap-8">
      <div>
        <h3 class="font-display text-2xl font-semibold text-highlighted">
          {{ copy.pgp.title }}
        </h3>
        <p v-for="paragraph in copy.pgp.paragraphs" :key="paragraph" class="mt-2 max-w-3xl leading-relaxed text-default">
          {{ paragraph }}
        </p>
      </div>

      <UCard>
        <template #header>
          <div class="flex flex-wrap items-center justify-between gap-2">
            <h3 class="font-display text-xl font-semibold text-highlighted">
              {{ copy.demo.title }}
            </h3>
            <UBadge color="warning" variant="subtle" icon="i-lucide-flask-conical" :label="copy.demo.simulated" />
          </div>
          <p class="mt-1 text-sm text-muted">
            {{ copy.demo.hint }}
          </p>
        </template>

        <div class="grid gap-6 @3xl:grid-cols-2">
          <div class="flex flex-col gap-5">
            <URadioGroup v-model="lock" :items="lockItems" :legend="copy.demo.lock" />
            <USwitch v-model="isRunning" :label="copy.demo.computer" :description="copy.demo.computerHint" :ui="{ base: 'ring-1 ring-white/30 data-[state=unchecked]:bg-white/15' }" />
          </div>

          <div class="flex min-w-0 flex-col gap-4">
            <dl class="rounded-md bg-neutral-950 p-4 text-sm text-neutral-100">
              <dt class="text-xs text-neutral-400">
                {{ copy.demo.sent }}
              </dt>
              <dd class="font-mono">
                {{ copy.demo.message }}
              </dd>
              <dt class="mt-3 text-xs text-neutral-400">
                {{ copy.demo.seen }}
              </dt>
              <!-- Two lines reserved, so switching does not shift the layout. -->
              <dd class="min-h-10 font-mono break-words" :class="isBroken ? 'font-semibold text-red-300' : 'text-neutral-400'">
                {{ isBroken ? copy.demo.message : SCRAMBLED[lock] }}
              </dd>
            </dl>
            <p class="flex items-start gap-2 font-medium text-highlighted" aria-live="polite">
              <UIcon :name="look.icon" class="mt-0.5 size-5 shrink-0" :class="look.color" />
              <span>{{ verdict }}</span>
            </p>
          </div>
        </div>
      </UCard>

      <div class="grid gap-8 @3xl:grid-cols-2">
        <div v-for="block in [copy.change, copy.ai]" :key="block.title">
          <h3 class="font-display text-2xl font-semibold text-highlighted">
            {{ block.title }}
          </h3>
          <ul class="mt-2 flex list-disc flex-col gap-2 pl-6 text-default marker:text-primary">
            <li v-for="point in block.points" :key="point">
              {{ point }}
            </li>
          </ul>
        </div>
      </div>

      <UCard>
        <h3 class="font-display text-xl font-semibold text-highlighted">
          {{ copy.human.title }}
        </h3>
        <p class="mt-2 leading-relaxed text-default">
          {{ copy.human.text }}
        </p>
      </UCard>
    </div>
  </ContentSection>
</template>
