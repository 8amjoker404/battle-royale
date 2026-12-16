let audio, noise;
export function unlock() {
  if (localStorage.sound === "off" || !window.AudioContext) return;
  audio ??= new AudioContext();
  if (audio.state === "suspended") audio.resume().catch(() => {});
  if (!noise) {
    noise = audio.createBuffer(1, audio.sampleRate * 2, audio.sampleRate);
    const samples = noise.getChannelData(0);
    for (let i = 0; i < samples.length; i++) samples[i] = Math.random() * 2 - 1;
  }
  return audio;
}
export function tone(freq) {
  const ctx = unlock();
  if (!ctx) return;
  const o = ctx.createOscillator(),
    g = ctx.createGain(),
    now = ctx.currentTime;
  o.frequency.value = freq;
  g.gain.value = 0.07;
  g.gain.exponentialRampToValueAtTime(0.001, now + 0.12);
  o.connect(g).connect(ctx.destination);
  o.start();
  o.stop(now + 0.13);
}
export function soundscape() {
  const ctx = unlock();
  if (!ctx) return { update() {}, pause() {}, stop() {}, play() {} };
  const bus = ctx.createGain(),
    loops = [];
  bus.gain.value = 0.65;
  bus.connect(ctx.destination);
  function voice(freq, level, duration, type = "noise", end = freq, pan = 0) {
    const now = ctx.currentTime,
      gain = ctx.createGain(),
      stereo = ctx.createStereoPanner();
    stereo.pan.value = Math.max(-1, Math.min(1, pan));
    gain.connect(stereo).connect(bus);
    let src, frequency;
    if (type === "noise") {
      src = ctx.createBufferSource();
      src.buffer = noise;
      src.loop = true;
      const filter = ctx.createBiquadFilter();
      filter.type = "bandpass";
      filter.Q.value = 0.78;
      frequency = filter.frequency;
      src.connect(filter).connect(gain);
    } else {
      src = ctx.createOscillator();
      src.type = type;
      frequency = src.frequency;
      src.connect(gain);
    }
    frequency.value = freq;
    gain.gain.value = 0;
    if (duration) {
      frequency.exponentialRampToValueAtTime(end, now + duration);
      gain.gain.linearRampToValueAtTime(level, now + 0.007);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);
    } else loops.push(src);
    if (type === "noise") src.start(now, Math.random() * 1.8);
    else src.start();
    if (duration) src.stop(now + duration + 0.01);
    return gain.gain;
  }
  const rain = voice(3650, 0, 0),
    motor = voice(103, 0, 0, "triangle");
  const air = voice(510, 0, 0),
    water = voice(2200, 0, 0),
    engine = voice(78, 0, 0, "triangle"),
    rumble = voice(128, 0, 0);
  function play(key, volume = 1, pan = 0) {
    const sound = (freq, level, d, type, end) =>
      voice(freq, level * volume, d, type, end, pan);
    switch (key) {
      case "shot":
        sound(1500, 0.36, 0.17, "noise", 150);
        sound(180, 0.2, 0.16, "triangle", 42);
        break;
      case "hit":
        sound(850, 0.08, 0.1, "sine", 390);
        break;
      case "splash":
        sound(880, 0.31, 0.39, "noise", 4500);
        sound(350, 0.16, 0.22, "noise", 120);
        break;
      case "grass":
        sound(2200, 0.12, 0.12, "noise", 480);
        sound(118, 0.073, 0.105, "sine", 58);
        break;
      case "road":
        sound(620, 0.16, 0.09, "noise", 160);
        sound(132, 0.08, 0.105, "triangle", 50);
        break;
      case "wood":
        sound(290, 0.12, 0.14, "triangle", 144);
        sound(700, 0.13, 0.12, "noise", 240);
        break;
      case "land":
        sound(144, 0.24, 0.29, "sine", 40);
        sound(750, 0.25, 0.24, "noise", 150);
        break;
      case "canopy":
        sound(430, 0.31, 0.65, "noise", 1900);
        sound(95, 0.17, 0.36, "triangle", 31);
        break;
      case "jump":
        sound(310, 0.12, 0.23, "noise", 1150);
        break;
    }
  }
  function update(phase, nearWater, elevation, t, wet = 0, speed) {
    const now = ctx.currentTime;
    rain.setTargetAtTime(wet * 0.12, now, 0.1);
    motor.setTargetAtTime(
      speed === undefined ? 0 : 0.042 + 0.004 * Math.abs(speed),
      now,
      0.085,
    );
    loops[1].frequency.setTargetAtTime(
      70 + Math.abs(speed || 0) * 5,
      now,
      0.11,
    );
    bus.gain.setTargetAtTime(0.65, now, 0.04);
    air.setTargetAtTime(
      (phase === "fall"
        ? 0.33
        : phase === "glide"
          ? 0.16
          : 0.035 + elevation * 0.012) *
        (1 + 0.18 * Math.sin(t * 1.8)),
      now,
      0.2,
    );
    engine.setTargetAtTime(phase === "flight" ? 0.13 : 0, now, 0.16);
    rumble.setTargetAtTime(phase === "flight" ? 0.47 : 0.018, now, 0.15);
    water.setTargetAtTime(phase === "fight" ? nearWater * 0.105 : 0, now, 0.22);
  }
  return {
    play,
    update,
    pause() {
      bus.gain.setTargetAtTime(0, ctx.currentTime, 0.025);
    },
    stop() {
      for (const src of loops) src.stop();
      bus.disconnect();
    },
  };
}
