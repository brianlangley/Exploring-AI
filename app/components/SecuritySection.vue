<script setup lang="ts">
const { messages } = useLocale()
const copy = computed(() => messages.value.security)

// Both switches start off, so the first state is the safe one. Local state only: nothing is sent anywhere.
const share = ref(false)
const token = ref(false)

// The default off state nearly disappears on the dark panel.
const SWITCH_OFF = 'ring-1 ring-white/30 data-[state=unchecked]:bg-white/15'

// The token switch stays usable while sharing is off, but only matters once sharing is on.
const state = computed<'closed' | 'open' | 'locked'>(() => {
  if (!share.value) return 'closed'
  return token.value ? 'locked' : 'open'
})
const result = computed(() => copy.value.lab.results[state.value])

// Icon plus colour plus text, never colour alone.
const look = computed(() => ({
  closed: { icon: 'i-lucide-shield-check', color: 'text-success' },
  open: { icon: 'i-lucide-shield-alert', color: 'text-error' },
  locked: { icon: 'i-lucide-lock', color: 'text-success' },
})[state.value])
</script>

<template>
  <ContentSection id="security" :eyebrow="copy.eyebrow" :title="copy.title" :intro="copy.intro">
    <div class="flex flex-col gap-8">
      <UCard>
        <template #header>
          <div class="flex flex-wrap items-center justify-between gap-2">
            <h3 class="font-display text-xl font-semibold text-highlighted">
              {{ copy.lab.title }}
            </h3>
            <UBadge color="warning" variant="subtle" icon="i-lucide-flask-conical" :label="copy.lab.simulated" />
          </div>
          <p class="mt-1 text-sm text-muted">
            {{ copy.lab.hint }}
          </p>
        </template>

        <div class="grid gap-6 @3xl:grid-cols-2">
          <div class="flex flex-col gap-5">
            <USwitch v-model="share" :label="copy.lab.share" :description="copy.lab.shareHint" :ui="{ base: SWITCH_OFF }" />
            <USwitch v-model="token" :label="copy.lab.token" :description="copy.lab.tokenHint" :ui="{ base: SWITCH_OFF }" />
          </div>

          <div class="flex min-w-0 flex-col gap-4">
            <div class="rounded-md bg-neutral-950 p-4 font-mono text-sm text-neutral-100">
              <p class="mb-2 font-sans text-xs text-neutral-400">
                {{ copy.lab.stranger }}
              </p>
              <!-- The only literal in this file: a command is code, not prose. -->
              <p class="break-words">
                <span class="select-none text-neutral-500" aria-hidden="true">$ </span>curl http://192.168.1.20:1234/v1/chat/completions -d '{"messages": [{"role": "user", "content": "Hi"}]}'
              </p>
              <p class="mt-1 break-words">
                {{ result.output }}
              </p>
            </div>

            <p class="flex items-start gap-2 font-medium text-highlighted" aria-live="polite">
              <UIcon :name="look.icon" class="mt-0.5 size-5 shrink-0" :class="look.color" />
              <span>{{ result.verdict }}</span>
            </p>
          </div>
        </div>
      </UCard>

      <div>
        <h3 class="font-display text-2xl font-semibold text-highlighted">
          {{ copy.flaws.title }}
        </h3>
        <p class="mt-2 text-muted">
          {{ copy.flaws.intro }}
        </p>
        <ul class="mt-4 grid gap-4 @3xl:grid-cols-3">
          <li v-for="item in copy.flaws.items" :key="item.id">
            <UCard class="h-full" :ui="{ body: 'flex h-full flex-col gap-2' }">
              <p class="font-mono text-sm font-semibold text-highlighted">
                {{ item.id }}
              </p>
              <div class="flex flex-wrap gap-2">
                <UBadge color="error" variant="subtle" icon="i-lucide-triangle-alert" :label="copy.flaws.score(item.score)" />
                <UBadge color="success" variant="subtle" icon="i-lucide-check" :label="copy.flaws.fixedIn(item.version)" />
              </div>
              <p class="text-sm text-default">
                {{ item.text }}
              </p>
            </UCard>
          </li>
        </ul>
        <p class="mt-4 text-sm text-muted">
          {{ copy.flaws.note }}
        </p>
      </div>

      <div>
        <h3 class="font-display text-2xl font-semibold text-highlighted">
          {{ copy.checklist.title }}
        </h3>
        <ol class="mt-4 flex list-decimal flex-col gap-2 pl-6 text-default marker:font-semibold marker:text-primary">
          <li v-for="point in copy.checklist.points" :key="point">
            {{ point }}
          </li>
        </ol>
      </div>
    </div>
  </ContentSection>
</template>
