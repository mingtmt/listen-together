import { useEqStore } from '@/stores/useEqStore';
import { usePlayerStore } from '@/stores/usePlayerStore';
import { useRoomStore } from '@/stores/useRoomStore';
import { audioInfoUrl, audioUrl } from './audioUrl';
import { EQ_FREQS } from './eqPresets';

/**
 * The ONE audio element + Web Audio graph of the app.
 *
 *   <audio> -> MediaElementSource -> preamp -> 10 biquads -> eqOut
 *     eqOut -> (limiter | dry) -> master -> analyser -> volume -> destination
 *                                     master -> beatAnalyser (unsmoothed, onsets)
 *
 * The element lives for the whole app lifetime (a MediaElementSource can only
 * be created once per element) and only `src` is swapped per track.
 */

/** Subset of the YouTube player API that the room-sync code uses. */
export interface PlayerAdapter {
  playVideo(): void;
  pauseVideo(): void;
  seekTo(seconds: number, allowSeekAhead?: boolean): void;
  getCurrentTime(): number;
  getDuration(): number;
  /** YT codes: -1 unstarted, 0 ended, 1 playing, 2 paused, 3 buffering. */
  getPlayerState(): number;
  /** 0..100 */
  setVolume(volume: number): void;
}

export interface TrackErrorInfo {
  videoId: string;
  /** MediaError code (1..4) or null. */
  code: number | null;
}

export interface EngineHandlers {
  /** Metadata loaded: the track can be seeked. */
  onReady?: () => void;
  onPlay?: () => void;
  onPause?: () => void;
  onEnd?: () => void;
  onStateChange?: (code: number) => void;
  onError?: (info: TrackErrorInfo) => void;
}

const dbToGain = (db: number) => 10 ** (db / 20);
const EQ_Q = 1.1;
const PARAM_TC = 0.02;

type AudioContextCtor = typeof AudioContext;

class AudioEngine {
  readonly audio: HTMLAudioElement;
  ctx: AudioContext | null = null;
  analyser: AnalyserNode | null = null;
  beatAnalyser: AnalyserNode | null = null;
  /** Incremented per loaded track (lets analysis detect "never heard any sound"). */
  serial = 0;

  private preamp: GainNode | null = null;
  private filters: BiquadFilterNode[] = [];
  private limiterGain: GainNode | null = null;
  private dryGain: GainNode | null = null;
  private volumeGain: GainNode | null = null;
  private unsubEq: (() => void) | null = null;

  private videoId: string | null = null;
  private loaded = false;
  private errored = false;
  private retries = 0;
  private pendingSeek: number | null = null;
  private resumeAt: number | null = null;
  private fallbackDuration = 0;
  private infoAbort: AbortController | null = null;
  private volume = 50;
  private activatedFlag = false;
  private handlers = new Set<EngineHandlers>();
  private disposeListeners: (() => void) | null = null;

  constructor() {
    const audio = new Audio();
    audio.crossOrigin = 'anonymous';
    audio.preload = 'auto';
    this.audio = audio;
    const room = useRoomStore.getState();
    this.volume = room.isMuted ? 0 : room.volume;
    audio.volume = this.volume / 100;
    this.disposeListeners = this.bindElementEvents();
  }

  /* ------------------------------------------------------------ events */

  subscribe(handlers: EngineHandlers) {
    this.handlers.add(handlers);
    return () => {
      this.handlers.delete(handlers);
    };
  }

  private emit<K extends keyof EngineHandlers>(
    key: K,
    ...args: Parameters<NonNullable<EngineHandlers[K]>>
  ) {
    this.handlers.forEach((h) => {
      const fn = h[key] as ((...a: unknown[]) => void) | undefined;
      fn?.(...args);
    });
  }

  private bindElementEvents() {
    const a = this.audio;
    const on = (type: string, fn: () => void) => {
      a.addEventListener(type, fn);
      return () => a.removeEventListener(type, fn);
    };
    const offs = [
      on('loadstart', () => {
        if (this.videoId) this.emit('onStateChange', 3);
      }),
      on('loadedmetadata', () => this.handleMetadata()),
      on('waiting', () => {
        if (this.videoId && !a.ended) this.emit('onStateChange', 3);
      }),
      on('playing', () => {
        usePlayerStore.getState().setTrackError(null);
        this.checkBlocked();
        this.emit('onPlay');
        this.emit('onStateChange', 1);
      }),
      on('pause', () => {
        // The element also fires `pause` right before `ended`.
        if (a.ended || !this.videoId) return;
        this.emit('onPause');
        this.emit('onStateChange', 2);
      }),
      on('ended', () => {
        this.emit('onStateChange', 0);
        this.emit('onEnd');
      }),
      on('error', () => this.handleError()),
    ];
    return () => offs.forEach((off) => off());
  }

  private handleMetadata() {
    this.loaded = true;
    const a = this.audio;
    const seekTo = this.resumeAt ?? this.pendingSeek;
    this.resumeAt = null;
    this.pendingSeek = null;
    if (seekTo !== null && seekTo > 0) {
      try {
        a.currentTime = seekTo;
      } catch {
        /* ignore */
      }
    }
    if (!Number.isFinite(a.duration) || a.duration <= 0) {
      void this.fetchFallbackDuration();
    }
    this.emit('onReady');
  }

  private handleError() {
    const a = this.audio;
    const err = a.error;
    if (!this.videoId || !a.getAttribute('src')) return;
    if (err?.code === MediaError.MEDIA_ERR_ABORTED) return;

    // One silent retry for mid-stream network drops: reload and resume.
    if (
      err?.code === MediaError.MEDIA_ERR_NETWORK &&
      this.loaded &&
      this.retries < 1
    ) {
      this.retries += 1;
      this.resumeAt = a.currentTime;
      this.loaded = false;
      a.src = audioUrl(this.videoId);
      a.load();
      if (useRoomStore.getState().isPlaying) void this.play();
      return;
    }

    this.errored = true;
    this.emit('onError', { videoId: this.videoId, code: err?.code ?? null });
  }

  private async fetchFallbackDuration() {
    const videoId = this.videoId;
    if (!videoId) return;
    this.infoAbort?.abort();
    const ctl = new AbortController();
    this.infoAbort = ctl;
    try {
      const res = await fetch(audioInfoUrl(videoId), { signal: ctl.signal });
      if (!res.ok) return;
      const info = (await res.json()) as { duration?: number };
      if (this.videoId === videoId && Number(info.duration) > 0) {
        this.fallbackDuration = Number(info.duration);
      }
    } catch {
      /* optional */
    }
  }

  /* ------------------------------------------------------- track loading */

  /** Starts loading a track (no-op if it is already the loaded track). Plays if the room is playing. */
  load(videoId: string) {
    if (this.videoId === videoId && !this.errored) return;
    this.infoAbort?.abort();
    this.videoId = videoId;
    this.loaded = false;
    this.errored = false;
    this.retries = 0;
    this.pendingSeek = null;
    this.resumeAt = null;
    this.fallbackDuration = 0;
    this.serial += 1;
    usePlayerStore.getState().setTrackError(null);

    const a = this.audio;
    a.src = audioUrl(videoId);
    a.load();
    this.emit('onStateChange', 3);
    if (useRoomStore.getState().isPlaying) void this.play();
  }

  unload() {
    this.infoAbort?.abort();
    this.videoId = null;
    this.loaded = false;
    this.errored = false;
    this.pendingSeek = null;
    this.resumeAt = null;
    const a = this.audio;
    a.pause();
    a.removeAttribute('src');
    a.load();
    const p = usePlayerStore.getState();
    p.setTrackError(null);
    p.setAudioBlocked(false);
  }

  get currentVideoId() {
    return this.videoId;
  }

  isReady() {
    return this.loaded && !this.errored;
  }

  /* ---------------------------------------------------------- transport */

  async play() {
    if (!this.videoId) return;
    this.ensureGraph(false);
    void this.resumeContext();
    try {
      await this.audio.play();
    } catch (e) {
      if (e instanceof DOMException && e.name === 'NotAllowedError') {
        usePlayerStore.getState().setAudioBlocked(true);
      }
      // AbortError (interrupted by pause/load) and others: ignore, the
      // `error` event reports real failures.
      return;
    }
    this.checkBlocked();
  }

  pause() {
    this.audio.pause();
    usePlayerStore.getState().setAudioBlocked(false);
  }

  seekTo(seconds: number) {
    if (!Number.isFinite(seconds)) return;
    const t = Math.max(0, seconds);
    if (!this.loaded) {
      this.pendingSeek = t;
      return;
    }
    try {
      this.audio.currentTime = t;
    } catch {
      /* ignore */
    }
  }

  getCurrentTime() {
    if (!this.loaded) return this.pendingSeek ?? this.resumeAt ?? 0;
    return this.audio.currentTime || 0;
  }

  getDuration() {
    const d = this.audio.duration;
    return Number.isFinite(d) && d > 0 ? d : this.fallbackDuration;
  }

  getPlayerState() {
    const a = this.audio;
    if (!this.videoId) return -1;
    if (!this.loaded || this.errored) return this.errored ? -1 : 3;
    if (a.ended) return 0;
    if (a.paused) return 2;
    if (a.seeking || a.readyState < 3) return 3;
    return 1;
  }

  setVolume(volume: number) {
    this.volume = Math.min(Math.max(volume, 0), 100);
    this.applyVolume(false);
  }

  private applyVolume(immediate: boolean) {
    const gain = this.volume / 100;
    if (this.volumeGain && this.ctx) {
      this.audio.volume = 1;
      const p = this.volumeGain.gain;
      if (immediate) p.value = gain;
      else p.setTargetAtTime(gain, this.ctx.currentTime, 0.015);
    } else {
      this.audio.volume = gain;
    }
  }

  /* ------------------------------------------------- autoplay / unlock */

  /** Call from a user gesture (any click / key / touch). */
  markActivated() {
    this.activatedFlag = true;
  }

  private isActivated() {
    return (
      this.activatedFlag ||
      (typeof navigator !== 'undefined' &&
        navigator.userActivation?.hasBeenActive === true)
    );
  }

  /** Resumes the context and plays if the room is playing. Resolves true when audio is allowed. */
  async unlock() {
    this.activatedFlag = true;
    this.ensureGraph(true);
    await this.resumeContext();
    if (this.videoId && useRoomStore.getState().isPlaying) await this.play();
    else this.checkBlocked();
    return !usePlayerStore.getState().audioBlocked;
  }

  private async resumeContext() {
    const ctx = this.ctx;
    if (!ctx || ctx.state === 'running') return;
    try {
      await ctx.resume();
    } catch {
      /* needs a gesture */
    }
    this.checkBlocked();
  }

  /** Blocked = we should be playing but the context is not running (suspended/interrupted). */
  private checkBlocked() {
    const wants = !!this.videoId && useRoomStore.getState().isPlaying;
    const ctxBad = !!this.ctx && this.ctx.state !== 'running';
    const store = usePlayerStore.getState();
    if (wants && ctxBad) store.setAudioBlocked(true);
    else if (!wants || !this.audio.paused) store.setAudioBlocked(false);
  }

  /** True when the analyser is producing data from live playback. */
  isLive() {
    const a = this.audio;
    return (
      !!this.ctx &&
      this.ctx.state === 'running' &&
      !!this.analyser &&
      !this.errored &&
      this.loaded &&
      !a.paused &&
      !a.ended &&
      a.readyState >= 2
    );
  }

  /* --------------------------------------------------------- audio graph */

  /** Creates the graph. Without `force` this only happens once the user has interacted with the page (a suspended context would mute the element). */
  private ensureGraph(force: boolean) {
    if (this.ctx) return;
    if (!force && !this.isActivated()) return;
    const Ctor: AudioContextCtor | undefined =
      window.AudioContext ??
      (window as unknown as { webkitAudioContext?: AudioContextCtor })
        .webkitAudioContext;
    if (!Ctor) return;

    let ctx: AudioContext;
    try {
      ctx = new Ctor({ latencyHint: 'playback' });
    } catch {
      return;
    }
    let source: MediaElementAudioSourceNode;
    try {
      source = ctx.createMediaElementSource(this.audio);
    } catch {
      void ctx.close();
      return;
    }

    const preamp = ctx.createGain();
    const filters = EQ_FREQS.map((freq, i) => {
      const f = ctx.createBiquadFilter();
      f.type =
        i === 0
          ? 'lowshelf'
          : i === EQ_FREQS.length - 1
            ? 'highshelf'
            : 'peaking';
      f.frequency.value = freq;
      f.Q.value = EQ_Q;
      f.gain.value = 0;
      return f;
    });
    const eqOut = ctx.createGain();

    // Soft limiter against clipping when boosting.
    const limiter = ctx.createDynamicsCompressor();
    limiter.threshold.value = -4;
    limiter.knee.value = 6;
    limiter.ratio.value = 12;
    limiter.attack.value = 0.003;
    limiter.release.value = 0.2;
    const limiterGain = ctx.createGain();
    const dryGain = ctx.createGain();
    const master = ctx.createGain();

    const analyser = ctx.createAnalyser();
    analyser.fftSize = 2048;
    analyser.smoothingTimeConstant = 0.8;
    analyser.minDecibels = -90;
    analyser.maxDecibels = -20;
    const beatAnalyser = ctx.createAnalyser();
    beatAnalyser.fftSize = 1024;
    beatAnalyser.smoothingTimeConstant = 0;
    beatAnalyser.minDecibels = -90;
    beatAnalyser.maxDecibels = -20;
    const volumeGain = ctx.createGain();

    source.connect(preamp);
    let prev: AudioNode = preamp;
    for (const f of filters) {
      prev.connect(f);
      prev = f;
    }
    prev.connect(eqOut);
    eqOut.connect(limiter);
    limiter.connect(limiterGain);
    limiterGain.connect(master);
    eqOut.connect(dryGain);
    dryGain.connect(master);
    master.connect(analyser);
    master.connect(beatAnalyser);
    analyser.connect(volumeGain);
    volumeGain.connect(ctx.destination);

    this.ctx = ctx;
    this.preamp = preamp;
    this.filters = filters;
    this.limiterGain = limiterGain;
    this.dryGain = dryGain;
    this.analyser = analyser;
    this.beatAnalyser = beatAnalyser;
    this.volumeGain = volumeGain;

    this.applyEq(true);
    this.applyVolume(true);
    this.unsubEq = useEqStore.subscribe(() => this.applyEq(false));
    ctx.onstatechange = () => this.checkBlocked();
  }

  /** Pushes the EQ store to the graph (smoothly unless `immediate`). When disabled every gain is 0 dB. */
  private applyEq(immediate: boolean) {
    const ctx = this.ctx;
    if (!ctx || !this.preamp || !this.limiterGain || !this.dryGain) return;
    const eq = useEqStore.getState();
    const t = ctx.currentTime;
    const set = (p: AudioParam, v: number) => {
      if (immediate) p.value = v;
      else p.setTargetAtTime(v, t, PARAM_TC);
    };
    const on = eq.enabled;
    set(this.preamp.gain, on ? dbToGain(eq.preamp) : 1);
    this.filters.forEach((f, i) => set(f.gain, on ? (eq.gains[i] ?? 0) : 0));
    const boosting = on && (eq.preamp > 0 || eq.gains.some((g) => g > 0));
    set(this.limiterGain.gain, boosting ? 1 : 0);
    set(this.dryGain.gain, boosting ? 0 : 1);
  }

  /** Tears everything down (HMR). */
  dispose() {
    this.disposeListeners?.();
    this.unsubEq?.();
    this.infoAbort?.abort();
    this.audio.pause();
    this.audio.removeAttribute('src');
    this.audio.load();
    if (this.ctx) void this.ctx.close();
    this.handlers.clear();
  }
}

export const audioEngine = new AudioEngine();

/** The YouTube-player-like adapter stored in `playerRef`. */
export const audioPlayer: PlayerAdapter = {
  playVideo: () => void audioEngine.play(),
  pauseVideo: () => audioEngine.pause(),
  seekTo: (seconds) => audioEngine.seekTo(seconds),
  getCurrentTime: () => audioEngine.getCurrentTime(),
  getDuration: () => audioEngine.getDuration(),
  getPlayerState: () => audioEngine.getPlayerState(),
  setVolume: (volume) => audioEngine.setVolume(volume),
};

if (import.meta.hot) {
  import.meta.hot.dispose(() => audioEngine.dispose());
}
