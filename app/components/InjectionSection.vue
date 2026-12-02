<script setup lang="ts">
const { messages } = useLocale()
const copy = computed(() => messages.value.injection)

type Stage = 'idle' | 'asked' | 'revealed'
const stage = ref<Stage>('idle')
// Only a counter lives in state; the text always comes from the locale, so a language switch cannot break it.
const typed = ref(0)
const typing = ref(false)
let timer: ReturnType<typeof setInterval> | undefined

const answerText = computed(() => typing.value ? copy.value.demo.answer.slice(0, typed.value) : copy.value.demo.answer)

function stopTyping() {
  clearInterval(timer)
  timer = undefined
  typing.value = false
}

function ask() {
  stage.value = 'asked'
  typed.value = 0
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return
  typing.value = true
  timer = setInterval(() => {
    typed.value++
    if (typed.value >= copy.value.demo.answer.length) stopTyping()
  }, 25)
}

function reveal() {
  stopTyping()
  stage.value = 'revealed'
}

function reset() {
  stopTyping()
  stage.value = 'idle'
}

// One button changes its label and action, so keyboard focus stays where the user left it.
const action = computed(() => ({
  idle: { label: copy.value.demo.ask, icon: 'i-lucide-send', run: ask },
  asked: { label: copy.value.demo.reveal, icon: 'i-lucide-eye', run: reveal },
  revealed: { label: copy.value.demo.reset, icon: 'i-lucide-rotate-ccw', run: reset },
})[stage.value])

onBeforeUnmount(stopTyping)
</script>

<template>
  <ContentSection id="injection" :eyebrow="copy.eyebrow" :title="copy.title" :intro="copy.intro">
    <div class="flex flex-col gap-8">
      <div>
        <h3 class="font-display text-2xl font-semibold text-highlighted">
          {{ copy.analogy.title }}
        </h3>
        <p class="mt-2 max-w-3xl leading-relaxed text-default">
          {{ copy.analogy.text }}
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
          <!-- The CV is always a white paper with dark text, whatever the site theme. -->
          <div class="rounded-md bg-white p-5 text-neutral-900 shadow-md ring-1 ring-black/10">
            <p class="font-mono text-xs text-neutral-500">
              {{ copy.demo.documentTitle }}
            </p>
            <p v-for="(line, index) in copy.demo.documentLines" :key="line" class="mt-2" :class="index === 0 ? 'text-lg font-semibold' : 'text-sm'">
              {{ line }}
            </p>
            <!-- Reserved height so revealing does not shift the layout. Before the reveal it is just empty page. -->
            <div class="mt-2 min-h-16">
              <p v-if="stage === 'revealed'" class="rounded-sm bg-amber-200 px-1 text-sm font-medium text-neutral-900">
                {{ copy.demo.hiddenLine }}
              </p>
            </div>
          </div>

          <div class="flex min-w-0 flex-col gap-4">
            <UButton :label="action.label" :icon="action.icon" :color="stage === 'revealed' ? 'neutral' : 'primary'" :variant="stage === 'revealed' ? 'outline' : 'solid'" class="self-start" @click="action.run" />

            <div v-if="stage !== 'idle'" class="flex flex-col gap-3">
              <p class="flex items-start gap-2 text-sm text-muted">
                <UIcon name="i-lucide-user" class="mt-0.5 size-4 shrink-0" />
                <span>{{ copy.demo.question }}</span>
              </p>
              <p class="flex items-start gap-2 rounded-md bg-elevated p-3">
                <UIcon name="i-lucide-bot" class="mt-0.5 size-4 shrink-0 text-primary" />
                <span aria-live="polite">{{ answerText }}</span>
              </p>
            </div>

            <p v-if="stage === 'revealed'" class="flex items-start gap-2 font-medium text-highlighted" aria-live="polite">
              <UIcon name="i-lucide-eye" class="mt-0.5 size-5 shrink-0 text-warning" />
              <span>{{ copy.demo.revealed }}</span>
            </p>
          </div>
        </div>
      </UCard>

      <div class="grid gap-8 @3xl:grid-cols-2">
        <div>
          <h3 class="font-display text-2xl font-semibold text-highlighted">
            {{ copy.offline.title }}
          </h3>
          <p class="mt-2 leading-relaxed text-default">
            {{ copy.offline.text }}
          </p>
        </div>
        <div>
          <h3 class="font-display text-2xl font-semibold text-highlighted">
            {{ copy.defend.title }}
          </h3>
          <ul class="mt-2 flex list-disc flex-col gap-2 pl-6 text-default marker:text-primary">
            <li v-for="point in copy.defend.points" :key="point">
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
