const range = 4;
const maximumGain = 1.35;

export function microphoneGain(distance: number) {
  const proximity = Math.max(0, Math.min(1, 1 - distance / range));
  return maximumGain * proximity * proximity * (3 - 2 * proximity);
}

export function createKaraokeMicrophone(onChange: () => void) {
  let context: AudioContext | undefined;
  let stream: MediaStream | undefined;
  let volume: GainNode | undefined;
  let pending = false;
  let stopped = false;
  let error = '';
  let distance = range;

  function stop() {
    volume = undefined;
    stream?.getTracks().forEach(track => track.stop());
    stream = undefined;
    void context?.close().catch(() => {});
    context = undefined;
  }

  window.addEventListener('pagehide', () => { stopped = true; stop(); });
  window.addEventListener('pageshow', () => { stopped = false; onChange(); });

  function update(nextDistance: number) {
    distance = nextDistance;
    if (!volume || !context) return;
    const gain = microphoneGain(distance);
    const now = context.currentTime;
    volume.gain.cancelScheduledValues(now);
    if (gain === 0) volume.gain.setValueAtTime(0, now);
    else volume.gain.setTargetAtTime(gain, now, .045);
  }

  async function toggle() {
    if (pending) return;
    if (stream) {
      stop();
      onChange();
      return;
    }
    error = '';
    if (!navigator.mediaDevices?.getUserMedia || !window.AudioContext) {
      error = 'Micro indisponible sur ce navigateur.';
      onChange();
      return;
    }
    pending = true;
    onChange();
    try {
      const audio = new AudioContext();
      context = audio;
      const resumed = audio.resume().then(() => true, () => false);
      const input = await navigator.mediaDevices.getUserMedia({
        audio: { echoCancellation: true, noiseSuppression: true, autoGainControl: false },
      });
      if (stopped || context !== audio) {
        input.getTracks().forEach(track => track.stop());
        return;
      }
      stream = input;
      if (!await resumed || context !== audio) throw new Error('Audio unavailable');

      const source = audio.createMediaStreamSource(input);
      const filter = audio.createBiquadFilter();
      filter.type = 'highpass';
      filter.frequency.value = 110;
      source.connect(filter);

      const mix = audio.createGain();
      filter.connect(mix);
      const resonance = audio.createConvolver();
      const impulse = audio.createBuffer(1, Math.round(audio.sampleRate * .19), audio.sampleRate);
      const samples = impulse.getChannelData(0);
      for (let i = 0; i < samples.length; i++) {
        samples[i] = (Math.random() * 2 - 1) * (1 - i / samples.length) ** 4;
      }
      resonance.buffer = impulse;
      const wet = audio.createGain();
      wet.gain.value = .12;
      filter.connect(resonance).connect(wet).connect(mix);

      volume = audio.createGain();
      volume.gain.value = 0;
      const limiter = audio.createDynamicsCompressor();
      limiter.threshold.value = -18;
      limiter.ratio.value = 10;
      mix.connect(volume).connect(limiter).connect(audio.destination);
      input.getAudioTracks().forEach(track => track.addEventListener('ended', () => {
        if (stream !== input) return;
        stop();
        onChange();
      }));
      update(distance);
    } catch (reason) {
      stop();
      error = reason instanceof DOMException && reason.name === 'NotAllowedError'
        ? 'Autorisation du micro refusée.'
        : 'Impossible d’activer le micro.';
    } finally {
      pending = false;
      onChange();
    }
  }

  return {
    toggle,
    update,
    get label() {
      if (pending) return 'Autorisation…';
      return stream ? 'Couper le micro' : 'Activer le micro';
    },
    get error() { return error; },
  };
}
