// A short original score for the intro, made in the browser with the Web Audio API: no audio file, no licence.
// A tanpura-like drone on Sa and Pa, a plucked veena-like phrase in raga Mohanam (S R2 G3 P D2),
// and a soft mridangam-like stroke on each beat. Tonic D (about 146.8 Hz). Length about 6.5 seconds.

const SA = 146.83
// Mohanam degrees as ratios of Sa (just intonation).
const NOTE = { S: 1, R: 9 / 8, G: 5 / 4, P: 3 / 2, D: 5 / 3, 'S\'': 2, 'R\'': 9 / 4, 'G\'': 5 / 2 }
const BEAT = 0.6

/** A plucked string by the Karplus-Strong method: a burst of noise fed through a short, damped delay line. */
function pluck(ctx, freq, seconds, brightness = 0.5) {
  const rate = ctx.sampleRate
  const buffer = ctx.createBuffer(1, Math.floor(rate * seconds), rate)
  const out = buffer.getChannelData(0)
  const period = Math.max(2, Math.round(rate / freq))
  const line = new Float32Array(period)
  for (let i = 0; i < period; i += 1) line[i] = Math.random() * 2 - 1
  let last = 0
  const decay = 0.996
  for (let i = 0; i < out.length; i += 1) {
    const j = i % period
    const next = line[j]
    // Averaging two samples is a gentle low-pass; brightness keeps some of the raw edge.
    const value = decay * (brightness * next + (1 - brightness) * 0.5 * (next + last))
    last = next
    line[j] = value
    out[i] = value
  }
  return buffer
}

/** A soft room: noise that dies away, used as a convolution reverb. */
function room(ctx, seconds = 2.4) {
  const rate = ctx.sampleRate
  const buffer = ctx.createBuffer(2, Math.floor(rate * seconds), rate)
  for (let c = 0; c < 2; c += 1) {
    const data = buffer.getChannelData(c)
    for (let i = 0; i < data.length; i += 1) data[i] = (Math.random() * 2 - 1) * (1 - i / data.length) ** 3
  }
  return buffer
}

function playBuffer(ctx, buffer, at, gain, destination, detune = 0) {
  const source = ctx.createBufferSource()
  source.buffer = buffer
  source.detune.value = detune
  const level = ctx.createGain()
  level.gain.value = gain
  source.connect(level).connect(destination)
  source.start(at)
  return source
}

/** Mridangam-like strokes: "tha" is a low, falling thump; "ki" is a short bright tap. */
function stroke(ctx, at, kind, destination) {
  const osc = ctx.createOscillator()
  const level = ctx.createGain()
  if (kind === 'tha') {
    osc.type = 'sine'
    osc.frequency.setValueAtTime(120, at)
    osc.frequency.exponentialRampToValueAtTime(58, at + 0.25)
    level.gain.setValueAtTime(0.0001, at)
    level.gain.exponentialRampToValueAtTime(0.55, at + 0.008)
    level.gain.exponentialRampToValueAtTime(0.0001, at + 0.45)
  } else {
    osc.type = 'triangle'
    osc.frequency.setValueAtTime(SA * 4, at)
    osc.frequency.exponentialRampToValueAtTime(SA * 3.6, at + 0.08)
    level.gain.setValueAtTime(0.0001, at)
    level.gain.exponentialRampToValueAtTime(0.16, at + 0.004)
    level.gain.exponentialRampToValueAtTime(0.0001, at + 0.12)
  }
  osc.connect(level).connect(destination)
  osc.start(at)
  osc.stop(at + 0.5)
}

/** Schedules the whole score on a running audio context. Returns a function that fades it out. */
function score(ctx) {
  const master = ctx.createGain()
  const reverb = ctx.createConvolver()
  reverb.buffer = room(ctx)
  const wet = ctx.createGain()
  wet.gain.value = 0.32
  // A gentle limiter keeps overlapping strings from clipping.
  const limiter = ctx.createDynamicsCompressor()
  limiter.threshold.value = -10
  limiter.ratio.value = 8
  limiter.connect(ctx.destination)
  master.connect(limiter)
  master.connect(reverb).connect(wet).connect(limiter)

  const t0 = ctx.currentTime + 0.05
  const end = t0 + 6.4
  master.gain.setValueAtTime(0.0001, t0)
  master.gain.exponentialRampToValueAtTime(0.6, t0 + 0.4)
  master.gain.setValueAtTime(0.6, end - 1.4)
  master.gain.exponentialRampToValueAtTime(0.0001, end)

  // Tanpura: Pa below, then Sa, Sa, and Sa below, each string left to ring.
  const tanpura = [SA * 0.75, SA, SA, SA * 0.5]
  const strings = tanpura.map((f) => pluck(ctx, f, 3.2, 0.25))
  for (let i = 0, at = t0; at < end - 0.8; i += 1, at += BEAT * 1.25) {
    playBuffer(ctx, strings[i % 4], at, 0.2, master, (Math.random() - 0.5) * 6)
  }

  // Veena phrase: G P D S' . D' (grace) S' D P G R S, rising then settling.
  const phrase = [
    ['G', 0.5], ['P', 1.0], ['D', 1.5], ['S\'', 2.0], ['R\'', 2.6], ['S\'', 2.9],
    ['D', 3.5], ['P', 4.0], ['G', 4.4], ['R', 4.8], ['S', 5.2],
  ]
  for (const [note, beatAt] of phrase) {
    const buffer = pluck(ctx, SA * 2 * NOTE[note], 2.2, 0.6)
    playBuffer(ctx, buffer, t0 + beatAt, 0.42, master)
  }

  // Strokes on the beat: tha . ki ki | tha . ki . | ... ending on a single tha with the last note.
  const pattern = ['tha', null, 'ki', 'ki', 'tha', null, 'ki', null]
  for (let i = 0; i < 16; i += 1) {
    const at = t0 + 0.5 + i * (BEAT / 2)
    if (at > t0 + 5.2) break
    const kind = pattern[i % pattern.length]
    if (kind) stroke(ctx, at, kind, master)
  }
  stroke(ctx, t0 + 5.2, 'tha', master)

  let stopped = false
  const stop = (fade = 0.35) => {
    if (stopped) return
    stopped = true
    const now = ctx.currentTime
    master.gain.cancelScheduledValues(now)
    master.gain.setValueAtTime(Math.max(master.gain.value, 0.0001), now)
    master.gain.exponentialRampToValueAtTime(0.0001, now + fade)
    setTimeout(() => ctx.close().catch(() => {}), fade * 1000 + 100)
  }
  setTimeout(() => stop(0.1), (end - ctx.currentTime + 0.3) * 1000)
  return stop
}

/**
 * The intro's sound. Browsers allow sound only after the visitor has tapped, clicked or pressed a key on the
 * page, so start() plays at once only where that is already allowed; otherwise the score waits for unlock(),
 * called from the visitor's first tap or key press.
 */
export function createIntroMusic() {
  const AudioContext = window.AudioContext || window.webkitAudioContext
  if (!AudioContext) return null
  const ctx = new AudioContext()
  let stopScore = null
  let closed = false
  const begin = () => {
    if (!stopScore && !closed && ctx.state === 'running') stopScore = score(ctx)
    return Boolean(stopScore)
  }
  return {
    /** Tries to play without a gesture. Resolves true when the music is playing. */
    async start() {
      // resume() never settles while sound is blocked, so wait only briefly for it.
      await Promise.race([ctx.resume().catch(() => {}), new Promise((resolve) => setTimeout(resolve, 150))])
      return begin()
    },
    /** Call from a tap, click or key press. */
    async unlock() {
      await ctx.resume().catch(() => {})
      return begin()
    },
    get playing() {
      return Boolean(stopScore)
    },
    stop(fade = 0.35) {
      if (stopScore) stopScore(fade)
      else if (!closed) ctx.close().catch(() => {})
      closed = true
    },
  }
}
