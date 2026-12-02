<script setup lang="ts">
import credits from '~~/data/credits.json'

const { messages } = useLocale()
const { milestones } = useAiTimeline()
const copy = computed(() => messages.value.sources)

const lmStudioUrls = {
  home: 'https://lmstudio.ai',
  pricing: 'https://lmstudio.ai/pricing',
  changelog: 'https://lmstudio.ai/changelog/lmstudio',
  download: 'https://lmstudio.ai/download',
  requirements: 'https://lmstudio.ai/docs/app/system-requirements',
  developer: 'https://lmstudio.ai/docs/developer',
  catalog: 'https://lmstudio.ai/models',
  link: 'https://lmstudio.ai/link',
  brand: 'https://lmstudio.ai/brand',
  freeForWork: 'https://lmstudio.ai/blog/free-for-work',
  huggingFace: 'https://huggingface.co/docs/hub/lmstudio',
  deviceMemory: 'https://developer.mozilla.org/docs/Web/API/Navigator/deviceMemory',
} as const

// Proper source titles, the same in both languages.
const securityLinks = [
  { label: 'Cryptanalysis of the Enigma (Wikipedia)', url: 'https://en.wikipedia.org/wiki/Cryptanalysis_of_the_Enigma' },
  { label: 'Large language models pass the Turing test (Jones & Bergen, 2025)', url: 'https://arxiv.org/abs/2503.23674' },
  { label: 'Why people confided in ELIZA (IEEE Spectrum)', url: 'https://spectrum.ieee.org/why-people-demanded-privacy-to-confide-in-the-worlds-first-chatbot' },
  { label: 'Deep Blue (IBM)', url: 'https://www.ibm.com/history/deep-blue' },
  { label: 'Morris worm (Wikipedia)', url: 'https://en.wikipedia.org/wiki/Morris_worm' },
  { label: 'Condor Cluster (US Air Force, 2010)', url: 'https://www.wpafb.af.mil/News/Article-Display/Article/399987/afrl-to-hold-ribbon-cutting-for-condor-supercomputer/' },
  { label: 'MD5 considered harmful today: creating a rogue CA certificate (2008)', url: 'https://marc-stevens.nl/research/hashclash/rogue-ca/' },
  { label: 'PS3 firmware 3.21 (PlayStation Blog, 2010)', url: 'https://blog.playstation.com/2010/03/28/ps3-firmware-v3-21-update/' },
  { label: 'Linux removal and the Air Force cluster (Shacknews, 2010)', url: 'https://www.shacknews.com/onearticle.x/63761' },
  { label: '25 graphics cards against Windows passwords (The Register, 2012)', url: 'https://www.theregister.com/2012/12/07/monster_password_cracking_rig/' },
  { label: 'Stickers on a stop sign: attacks on image recognition (2017)', url: 'https://arxiv.org/abs/1707.08945' },
  { label: 'March 20 ChatGPT outage (OpenAI, 2023)', url: 'https://openai.com/index/march-20-chatgpt-outage/' },
  { label: 'Samsung bans ChatGPT after a leak (Fortune, 2023)', url: 'https://fortune.com/2023/05/02/samsung-bans-employee-use-chatgpt-data-leak/' },
  { label: 'ChatGPT: 100 million users in two months (Reuters via Yahoo, 2023)', url: 'https://finance.yahoo.com/news/1-chatgpt-sets-record-fastest-051929384.html' },
  { label: 'Harmful AI models on Hugging Face (JFrog, 2024)', url: 'https://jfrog.com/blog/data-scientists-targeted-by-malicious-hugging-face-ml-models-with-silent-backdoor/' },
  { label: 'CVE-2026-133995 (Zero Day Initiative)', url: 'https://www.zerodayinitiative.com/advisories/ZDI-26-1121/' },
  { label: 'CVE-2026-133992 (Zero Day Initiative)', url: 'https://www.zerodayinitiative.com/advisories/ZDI-26-1119/' },
  { label: 'CVE-2026-119979 (VulnCheck)', url: 'https://www.vulncheck.com/advisories/lm-studio-before-0.4.22-1-path-traversal-via-model-downloader' },
  { label: 'LM Studio: API authentication', url: 'https://lmstudio.ai/docs/developer/core/authentication' },
  { label: 'OWASP Top 10 for LLM applications', url: 'https://genai.owasp.org/llm-top-10/' },
  { label: 'Phil Zimmermann and PGP (MIT)', url: 'https://www.mit.edu/~prz/EN/background/background.html' },
  { label: 'First post-quantum encryption standards (NIST, 2024)', url: 'https://www.nist.gov/news-events/news/2024/08/nist-releases-first-3-finalized-post-quantum-encryption-standards' },
  { label: 'Breaking RSA-2048 with less than a million qubits (Gidney, 2025)', url: 'https://arxiv.org/abs/2505.15917' },
  { label: 'Signal: quantum resistance (2023)', url: 'https://signal.org/blog/pqxdh/' },
  { label: 'iMessage with PQ3 (Apple, 2024)', url: 'https://security.apple.com/blog/imessage-pq3/' },
  { label: 'Post-quantum cryptography is still safe (Cloudflare, December 2026)', url: 'https://blog.cloudflare.com/pq-is-still-safe/' },
  { label: 'Verizon 2026 Data Breach Investigations Report (TechRepublic)', url: 'https://www.techrepublic.com/article/news-verizon-dbir-vulnerability-exploitation-2026/' },
]

const groups = computed(() => [
  {
    title: copy.value.lmStudio,
    links: (Object.keys(lmStudioUrls) as (keyof typeof lmStudioUrls)[]).map(key => ({ label: copy.value.links[key], url: lmStudioUrls[key] })),
  },
  {
    title: copy.value.timeline,
    links: milestones.value.map(milestone => ({ label: `${milestone.year}: ${milestone.event}`, url: milestone.source })),
  },
  { title: copy.value.security, links: securityLinks },
])
</script>

<template>
  <ContentSection id="sources" :eyebrow="copy.eyebrow" :title="copy.title" :intro="copy.intro">
    <div class="grid gap-10 @5xl:grid-cols-2">
      <div v-for="group in groups" :key="group.title">
        <h3 class="font-display text-lg font-semibold text-highlighted">
          {{ group.title }}
        </h3>
        <ul class="mt-3 flex flex-col gap-2">
          <li v-for="link in group.links" :key="link.label">
            <ULink :to="link.url" target="_blank" class="inline-flex items-start gap-1.5 text-default hover:text-primary">
              {{ link.label }}
              <UIcon name="i-lucide-external-link" class="mt-1 size-3.5 shrink-0 text-muted" />
            </ULink>
          </li>
        </ul>
      </div>
    </div>

    <h3 class="mt-10 font-display text-lg font-semibold text-highlighted">
      {{ copy.credits }}
    </h3>
    <p class="mt-2 text-sm text-muted">
      {{ copy.creditsIntro }}
    </p>
    <ul class="mt-3 grid gap-x-8 gap-y-2 @3xl:grid-cols-2">
      <li v-for="credit in credits.models" :key="credit.url" class="text-default">
        <ULink :to="credit.url" target="_blank" class="hover:text-primary">
          "{{ credit.name }}"
        </ULink>
        · {{ credit.author }} ·
        <ULink :to="credit.licenceUrl" target="_blank" class="text-muted hover:text-primary">
          {{ credit.licence }}
        </ULink>
      </li>
    </ul>
  </ContentSection>
</template>
