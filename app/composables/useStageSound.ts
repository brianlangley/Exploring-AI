import type { StepId } from '~/utils/presentationSteps'

// Sound for the presentation: effects made in the browser with the Web Audio API.
// Browsers only allow sound after the visitor clicks or presses a key: until then every call is silent.
const MUTED_KEY = 'lm-explained-sound-muted'
const MASTER_VOLUME = 0.6
const HUM_VOLUME = 0.025
const SCENE_VOLUME = 1.8

let context: AudioContext | undefined
let master: GainNode | undefined
let noise: AudioBuffer | undefined
let humGain: GainNode | undefined
// Remembered so the hum starts right away if audio unlocks while you are already in the room.
let isHumWanted = false
// Everything a scene plays goes through this, so leaving the step fades it out at once.
let sceneGain: GainNode | undefined

function setUp() {
  if (context) return
  const AudioContextClass = window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext
  if (!AudioContextClass) return
  context = new AudioContextClass()
  master = context.createGain()
  master.connect(context.destination)
  // One second of white noise, reused by every click, whoosh and static burst.
  noise = context.createBuffer(1, context.sampleRate, context.sampleRate)
  const samples = noise.getChannelData(0)
  for (let index = 0; index < samples.length; index++) samples[index] = Math.random() * 2 - 1
  // CRT hum: mains hum and its overtone, very quiet, always running; the room turns it up and down.
  humGain = context.createGain()
  humGain.gain.value = isHumWanted ? HUM_VOLUME : 0
  humGain.connect(master)
  for (const [frequency, level] of [[50, 1], [100, 0.5]] as const) {
    const oscillator = context.createOscillator()
    oscillator.frequency.value = frequency
    const gain = context.createGain()
    gain.gain.value = level
    oscillator.connect(gain).connect(humGain)
    oscillator.start()
  }
}

// A burst of filtered noise with a quick attack and an exponential tail.
function noiseBurst(options: { seconds: number, volume: number, filter: BiquadFilterType, from: number, to?: number, q?: number, delay?: number, output?: AudioNode }) {
  if (!context || !master || !noise) return
  const start = context.currentTime + (options.delay ?? 0)
  const source = context.createBufferSource()
  source.buffer = noise
  source.loop = true
  const filter = context.createBiquadFilter()
  filter.type = options.filter
  filter.Q.value = options.q ?? 1
  filter.frequency.setValueAtTime(options.from, start)
  if (options.to) filter.frequency.exponentialRampToValueAtTime(options.to, start + options.seconds)
  const gain = context.createGain()
  gain.gain.setValueAtTime(0.0001, start)
  gain.gain.exponentialRampToValueAtTime(options.volume, start + Math.min(0.01, options.seconds / 4))
  gain.gain.exponentialRampToValueAtTime(0.0001, start + options.seconds)
  source.connect(filter).connect(gain).connect(options.output ?? master)
  source.start(start, Math.random() * 0.5)
  source.stop(start + options.seconds + 0.05)
}

function tone(options: { seconds: number, volume: number, type: OscillatorType, from: number, to?: number, delay?: number, attack?: number, output?: AudioNode }) {
  if (!context || !master) return
  const start = context.currentTime + (options.delay ?? 0)
  const oscillator = context.createOscillator()
  oscillator.type = options.type
  oscillator.frequency.setValueAtTime(options.from, start)
  if (options.to) oscillator.frequency.exponentialRampToValueAtTime(options.to, start + options.seconds)
  const gain = context.createGain()
  gain.gain.setValueAtTime(0.0001, start)
  if (options.attack) {
    // A swell: evenly up and evenly down.
    gain.gain.linearRampToValueAtTime(options.volume, start + options.attack)
    gain.gain.linearRampToValueAtTime(0.0001, start + options.seconds)
  }
  else {
    gain.gain.exponentialRampToValueAtTime(options.volume, start + Math.min(0.02, options.seconds / 4))
    gain.gain.exponentialRampToValueAtTime(0.0001, start + options.seconds)
  }
  oscillator.connect(gain).connect(options.output ?? master)
  oscillator.start(start)
  oscillator.stop(start + options.seconds + 0.05)
}

// One sound per history scene, all made here: no recordings and no copied jingles.
const SCENE_SOUNDS: Partial<Record<StepId, (audio: AudioContext, output: AudioNode) => void>> = {
  // A switchboard: plugs pushed into their sockets, each followed by a chattering relay.
  y1950: (_audio, output) => {
    for (const plug of [0, 0.55, 0.95, 1.7, 2.2, 3]) {
      noiseBurst({ seconds: 0.05, volume: 0.25, filter: 'bandpass', from: 1300 + Math.random() * 500, q: 2, delay: plug, output })
      tone({ seconds: 0.09, volume: 0.16, type: 'triangle', from: 170 + Math.random() * 40, to: 65, delay: plug + 0.02, output })
      for (let click = 0; click < 4; click++) {
        noiseBurst({ seconds: 0.015, volume: 0.1, filter: 'bandpass', from: 3200, q: 5, delay: plug + 0.16 + click * 0.045, output })
      }
    }
  },
  // A nineties computer starting up: a warm chord with a few bell notes over it.
  y1966: (_audio, output) => {
    for (const [index, frequency] of [146.8, 220, 329.6, 370, 554.4].entries()) {
      tone({ seconds: 4.5, volume: 0.05, type: 'triangle', from: frequency, delay: index * 0.08, attack: 0.6, output })
      tone({ seconds: 4.5, volume: 0.025, type: 'sine', from: frequency * 2.004, delay: index * 0.08, attack: 0.9, output })
    }
    for (const [index, frequency] of [880, 1318.5, 1108.7, 1480, 1760].entries()) {
      tone({ seconds: 1.8, volume: 0.05, type: 'sine', from: frequency, delay: 0.5 + index * 0.24, output })
    }
  },
  // A console starting up: an orchestra tuning, the strings slowly opening up.
  ps3: (audio, output) => {
    const filter = audio.createBiquadFilter()
    filter.type = 'lowpass'
    filter.frequency.setValueAtTime(300, audio.currentTime)
    filter.frequency.exponentialRampToValueAtTime(2600, audio.currentTime + 2.6)
    filter.frequency.exponentialRampToValueAtTime(400, audio.currentTime + 5.5)
    filter.connect(output)
    for (const frequency of [110, 146.8, 220, 293.7, 440, 659.3, 880]) {
      // Three players per note, never quite in tune, sliding towards it.
      for (const detune of [0.994, 1, 1.005]) {
        tone({ seconds: 5.5, volume: 0.028, type: 'sawtooth', from: frequency * detune * (0.97 + Math.random() * 0.05), to: frequency * detune, delay: Math.random() * 0.5, attack: 1.6 + Math.random() * 0.8, output: filter })
      }
    }
  },
  // A graphics card: the fan spins up and keeps turning quietly until you leave.
  y2012: (audio, output) => {
    const start = audio.currentTime
    const air = audio.createBufferSource()
    air.buffer = noise!
    air.loop = true
    const filter = audio.createBiquadFilter()
    filter.type = 'bandpass'
    filter.Q.value = 0.7
    filter.frequency.setValueAtTime(150, start)
    filter.frequency.exponentialRampToValueAtTime(900, start + 2.5)
    const blades = audio.createOscillator()
    blades.type = 'triangle'
    blades.frequency.setValueAtTime(40, start)
    blades.frequency.exponentialRampToValueAtTime(210, start + 2.5)
    const volume = audio.createGain()
    volume.gain.setValueAtTime(0.0001, start)
    volume.gain.exponentialRampToValueAtTime(0.14, start + 2)
    // Settles, so you can talk over it.
    volume.gain.exponentialRampToValueAtTime(0.05, start + 5)
    const bladeVolume = audio.createGain()
    bladeVolume.gain.value = 0.15
    air.connect(filter).connect(volume)
    blades.connect(bladeVolume).connect(volume)
    volume.connect(output)
    air.start()
    blades.start()
    sceneSources.push(air, blades)
  },
  // A data centre: a swarm of beeps and boops.
  y2022: (_audio, output) => {
    const notes = [262, 330, 392, 523, 659, 784, 1047, 1319, 1568]
    for (let beep = 0; beep < 48; beep++) {
      const frequency = notes[Math.floor(Math.random() * notes.length)]!
      const isBoop = Math.random() < 0.35
      tone({
        seconds: isBoop ? 0.16 : 0.07,
        volume: isBoop ? 0.05 : 0.025,
        type: isBoop ? 'sine' : 'square',
        from: isBoop ? frequency / 2 : frequency,
        to: isBoop ? frequency / 3 : undefined,
        delay: Math.random() * 4.5,
        output,
      })
    }
  },
}
// Sounds without an end of their own: stopped when the scene changes.
let sceneSources: AudioScheduledSourceNode[] = []

export function useStageSound() {
  const isMuted = useState('stage-sound-muted', () => false)

  function applyMute() {
    if (master && context) master.gain.setTargetAtTime(isMuted.value ? 0 : MASTER_VOLUME, context.currentTime, 0.05)
  }

  // Call once from the stage: restores the mute choice and unlocks audio on the first click or key press.
  function install() {
    try {
      isMuted.value = localStorage.getItem(MUTED_KEY) === 'true'
    }
    catch {
      // Storage blocked (private window): the choice just isn't remembered.
    }
    const unlock = () => {
      setUp()
      context?.resume().catch(() => {})
      applyMute()
    }
    window.addEventListener('pointerdown', unlock, { once: true })
    window.addEventListener('keydown', unlock, { once: true })
    return () => {
      window.removeEventListener('pointerdown', unlock)
      window.removeEventListener('keydown', unlock)
      humGain?.gain.setTargetAtTime(0, context?.currentTime ?? 0, 0.1)
    }
  }

  function toggleMute() {
    isMuted.value = !isMuted.value
    try {
      localStorage.setItem(MUTED_KEY, String(isMuted.value))
    }
    catch {
      // Storage blocked (private window): the choice just isn't remembered.
    }
    applyMute()
  }

  return {
    isMuted,
    install,
    toggleMute,
    // One key of a mechanical keyboard: a bright click and a soft thud, a little different every time.
    keyClick: () => {
      noiseBurst({ seconds: 0.035, volume: 0.18, filter: 'bandpass', from: 2500 + Math.random() * 1800, q: 2 })
      tone({ seconds: 0.04, volume: 0.06, type: 'sine', from: 140 + Math.random() * 40, to: 80 })
    },
    // One key of the Enigma: a typewriter clack, then the rotor clunking one step on.
    enigmaKey: () => {
      noiseBurst({ seconds: 0.04, volume: 0.3, filter: 'bandpass', from: 1700 + Math.random() * 700, q: 1.5 })
      tone({ seconds: 0.07, volume: 0.14, type: 'triangle', from: 190 + Math.random() * 40, to: 70 })
      noiseBurst({ seconds: 0.05, volume: 0.16, filter: 'bandpass', from: 750 + Math.random() * 250, q: 3, delay: 0.085 })
      tone({ seconds: 0.06, volume: 0.07, type: 'sine', from: 120, to: 60, delay: 0.085 })
    },
    // Next / previous: a small dry tick.
    tick: () => tone({ seconds: 0.02, volume: 0.05, type: 'square', from: 1800 }),
    // Moving between steps in the same world.
    swish: () => noiseBurst({ seconds: 0.45, volume: 0.05, filter: 'bandpass', from: 500, to: 1800, q: 0.8 }),
    // Into the screen: noise and a tone rising, faster and faster. Out of it: the same, falling.
    whoosh: (direction: 'in' | 'out', seconds: number) => {
      const [low, high] = direction === 'in' ? [250, 5000] : [5000, 250]
      noiseBurst({ seconds, volume: 0.22, filter: 'bandpass', from: low, to: high, q: 1.2 })
      tone({ seconds, volume: 0.06, type: 'sawtooth', from: direction === 'in' ? 70 : 600, to: direction === 'in' ? 600 : 70 })
    },
    // The second monitor waking up for the rabbit.
    crackle: () => noiseBurst({ seconds: 0.3, volume: 0.06, filter: 'highpass', from: 3000 }),
    // Floppy, the helper. All small and quiet: he is a side character.
    // Picked up: a little rising bloop.
    floppyPickup: () => tone({ seconds: 0.12, volume: 0.05, type: 'sine', from: 320, to: 720 }),
    // Let go: air rushing past, louder the harder he is thrown (strength 0..1).
    floppyThrow: (strength: number) => {
      if (strength > 0.15) noiseBurst({ seconds: 0.25, volume: 0.05 * strength, filter: 'bandpass', from: 900, to: 400, q: 0.9 })
    },
    // Hitting a wall or the floor: a plastic thud, scaled by the impact (strength 0..1).
    floppyThud: (strength: number) => {
      const volume = 0.03 + 0.09 * strength
      tone({ seconds: 0.09, volume, type: 'sine', from: 170 + Math.random() * 30, to: 60 })
      noiseBurst({ seconds: 0.03, volume: volume * 0.8, filter: 'lowpass', from: 1800 })
    },
    // One footstep: barely there.
    floppyStep: () => noiseBurst({ seconds: 0.025, volume: 0.025, filter: 'bandpass', from: 1200 + Math.random() * 500, q: 3 }),
    // A hop when poked: a short boing.
    floppyHop: () => tone({ seconds: 0.14, volume: 0.035, type: 'triangle', from: 260, to: 520 }),
    // Speaking up: the seek chatter of a floppy drive, two or three quick clicks.
    floppyChatter: () => {
      const clicks = 2 + Math.floor(Math.random() * 2)
      for (let index = 0; index < clicks; index++) {
        noiseBurst({ seconds: 0.02, volume: 0.06, filter: 'bandpass', from: 2200 + Math.random() * 900, q: 4, delay: index * 0.055 })
      }
    },
    // Taking the mouse: a cheeky rising arpeggio.
    floppyHijack: () => {
      for (const [index, frequency] of [523, 659, 784, 1047].entries()) {
        tone({ seconds: 0.09, volume: 0.03, type: 'square', from: frequency, delay: index * 0.07 })
      }
    },
    // The fake crash: a falling buzz and a burst of static.
    floppyCrash: () => {
      tone({ seconds: 0.5, volume: 0.04, type: 'sawtooth', from: 440, to: 55 })
      noiseBurst({ seconds: 0.3, volume: 0.05, filter: 'lowpass', from: 3000, to: 200 })
    },
    // The simulated computer. A mouse click: duller and rounder than a key.
    uiClick: () => {
      noiseBurst({ seconds: 0.02, volume: 0.09, filter: 'bandpass', from: 1400, q: 3 })
      tone({ seconds: 0.035, volume: 0.04, type: 'sine', from: 900, to: 500 })
    },
    // A window or page opening.
    windowOpen: () => {
      tone({ seconds: 0.12, volume: 0.035, type: 'triangle', from: 480, to: 900 })
      noiseBurst({ seconds: 0.15, volume: 0.025, filter: 'bandpass', from: 700, to: 2200, q: 0.8 })
    },
    // Downloading: data chatter, a tiny modem-like blip each call.
    dataBlip: () => tone({ seconds: 0.025, volume: 0.018, type: 'square', from: 900 + Math.random() * 1300 }),
    // Installing: a short disk grind.
    diskGrind: () => noiseBurst({ seconds: 0.05, volume: 0.05, filter: 'lowpass', from: 500 + Math.random() * 400, q: 2 }),
    // Loading the model into memory: a whir that climbs as it fills (progress 0..1).
    loadWhir: (progress: number) => tone({ seconds: 0.09, volume: 0.022, type: 'sawtooth', from: 90 + progress * 280 }),
    // A streamed token in the chat: a soft key tap.
    token: () => noiseBurst({ seconds: 0.02, volume: 0.07, filter: 'bandpass', from: 2800 + Math.random() * 1200, q: 2 }),
    // An action finished: two rising notes.
    chime: () => {
      tone({ seconds: 0.18, volume: 0.05, type: 'sine', from: 784 })
      tone({ seconds: 0.3, volume: 0.05, type: 'sine', from: 1175, delay: 0.09 })
    },
    // The sound that belongs to this step, if it has one. The previous scene fades out.
    playScene: (id?: StepId) => {
      if (!context || !master) return
      const now = context.currentTime
      sceneGain?.gain.setTargetAtTime(0, now, 0.12)
      for (const source of sceneSources) source.stop(now + 1)
      sceneSources = []
      sceneGain = undefined
      const play = id && SCENE_SOUNDS[id]
      if (!play) return
      sceneGain = context.createGain()
      sceneGain.gain.value = SCENE_VOLUME
      sceneGain.connect(master)
      play(context, sceneGain)
    },
    // The CRT hum is only heard in the room.
    setHum: (isOn: boolean) => {
      isHumWanted = isOn
      if (humGain && context) humGain.gain.setTargetAtTime(isOn ? HUM_VOLUME : 0, context.currentTime, 0.3)
    },
  }
}
