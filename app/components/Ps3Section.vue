<script setup lang="ts">
const { messages } = useLocale()
const copy = computed(() => messages.value.ps3)
</script>

<template>
  <ContentSection id="ps3" :eyebrow="copy.eyebrow" :title="copy.title" :intro="copy.intro">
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
      <UCard>
        <h3 class="flex items-center gap-2 font-display text-lg font-semibold text-highlighted">
          <UIcon name="i-lucide-shield-alert" class="size-5 shrink-0 text-warning" />
          {{ copy.hack.title }}
        </h3>
        <p class="mt-2 text-sm leading-relaxed text-default">
          {{ copy.hack.text }}
        </p>
      </UCard>
      <UCard>
        <h3 class="flex items-center gap-2 font-display text-lg font-semibold text-highlighted">
          <UIcon name="i-lucide-refresh-cw" class="size-5 shrink-0 text-warning" />
          {{ copy.twist.title }}
        </h3>
        <p class="mt-2 text-sm leading-relaxed text-default">
          {{ copy.twist.text }}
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
