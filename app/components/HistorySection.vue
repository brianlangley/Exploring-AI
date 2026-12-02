<script setup lang="ts">
const CARD_ICONS = {
  y1950: ['i-lucide-bot', 'i-lucide-drama'],
  y1966: ['i-lucide-message-circle-heart', 'i-lucide-bug'],
  ps3: ['i-lucide-shield-alert', 'i-lucide-refresh-cw'],
  y2012: ['i-lucide-key-round', 'i-lucide-scan-eye'],
  y2022: ['i-lucide-eye', 'i-lucide-file-warning'],
  y2026: ['i-lucide-shield-check', 'i-lucide-download'],
}

const { step } = usePresentation()
const { messages } = useLocale()
// Fixed at mount: while this card fades out, the presentation is already on the next step.
const id = step.value.id as keyof typeof CARD_ICONS
const copy = computed(() => messages.value.history[id])
</script>

<template>
  <ContentSection :id="id" :eyebrow="copy.eyebrow" :title="copy.title" :intro="copy.intro">
    <ul class="grid gap-4 @lg:grid-cols-3">
      <li v-for="stat in copy.stats" :key="stat.label" class="rounded-2xl bg-white/[0.025] p-4">
        <p class="font-serif text-4xl text-highlighted tabular-nums">
          {{ stat.value }}
        </p>
        <p class="mt-1 text-sm text-muted">
          {{ stat.label }}
        </p>
      </li>
    </ul>

    <h3 class="mt-10 font-display text-xl font-semibold text-highlighted">
      {{ copy.how.title }}
    </h3>
    <ul class="mt-3 flex flex-col gap-2 text-default">
      <li v-for="point in copy.how.points" :key="point" class="flex gap-2">
        <UIcon name="i-lucide-check" class="mt-1 size-4 shrink-0 text-primary" />
        {{ point }}
      </li>
    </ul>

    <div class="mt-10 grid gap-4 @3xl:grid-cols-2">
      <UCard v-for="(card, index) in copy.cards" :key="card.title">
        <h3 class="flex items-center gap-2 font-display text-lg font-semibold text-highlighted">
          <UIcon :name="CARD_ICONS[id][index]!" class="size-5 shrink-0 text-warning" />
          {{ card.title }}
        </h3>
        <p class="mt-2 text-sm leading-relaxed text-default">
          {{ card.text }}
        </p>
      </UCard>
    </div>

    <UAlert
      class="mt-6 rounded-3xl"
      color="neutral"
      variant="subtle"
      icon="i-lucide-lightbulb"
      :description="copy.lesson"
    />
  </ContentSection>
</template>
