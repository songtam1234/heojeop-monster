// 효과음·배경음 (전부 브라우저에서 합성)
const SFX = (() => {
  let ac = null, master = null, timer = null, step = 0, inMusic = false;
  let bgm = true; try { bgm = localStorage.getItem('heojeop-bgm') !== 'off'; } catch (e) {}
  let on = true; try { on = localStorage.getItem('heojeop-sound') !== 'off'; } catch (e) {}
  function ctx() {
    if (!ac) {
      const C = window.AudioContext || window.webkitAudioContext; if (!C) return null;
      ac = new C(); master = ac.createDynamicsCompressor(); master.connect(ac.destination);
    }
    if (ac.state === 'suspended') ac.resume().catch(() => {});
    return ac;
  }
  function tone(f0, f1, dur, type = 'square', vol = .2, at = 0) {
    if (!(inMusic ? bgm : on) || !ctx()) return;
    const t = ac.currentTime + at, o = ac.createOscillator(), g = ac.createGain();
    o.type = type; o.frequency.setValueAtTime(f0, t); o.frequency.exponentialRampToValueAtTime(Math.max(20, f1), t + dur);
    g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(.001, t + dur);
    o.connect(g); g.connect(master); o.start(t); o.stop(t + dur + .02);
  }
  function noise(dur, freq, vol = .4, at = 0, to = null, type = 'lowpass') {
    if (!(inMusic ? bgm : on) || !ctx()) return;
    const t = ac.currentTime + at, n = Math.floor(ac.sampleRate * dur), buf = ac.createBuffer(1, n, ac.sampleRate), d = buf.getChannelData(0);
    for (let i = 0; i < n; i++) d[i] = Math.random() * 2 - 1;
    const s = ac.createBufferSource(), f = ac.createBiquadFilter(), g = ac.createGain();
    s.buffer = buf; f.type = type; f.frequency.setValueAtTime(freq, t); if (to) f.frequency.exponentialRampToValueAtTime(to, t + dur);
    g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(.001, t + dur);
    s.connect(f); f.connect(g); g.connect(master); s.start(t);
  }
  const play = {
    charge: () => { tone(120, 900, .75, 'sawtooth', .1); tone(180, 1350, .75, 'triangle', .12); noise(.75, 200, .15, 0, 6000, 'bandpass'); },
    whoosh: () => noise(.22, 500, .22, 0, 4000, 'bandpass'),
    tap: () => tone(900, 1300, .06, 'triangle', .15),
    tear: () => { noise(.35, 700, .5, 0, 7000, 'highpass'); noise(.2, 3000, .3, .12, 900, 'bandpass'); },
    flip: () => { noise(.12, 2500, .25, 0, 5000, 'bandpass'); tone(500, 900, .1, 'triangle', .15, .04); },
    draw: () => noise(.18, 1500, .25, 0, 6000, 'bandpass'),
    summon: () => { tone(180, 900, .3, 'sawtooth', .16); noise(.35, 900, .5, .26, 80); tone(110, 40, .4, 'sine', .5, .26); },
    boss: () => { noise(.7, 200, .3, 0, 5000, 'bandpass'); [131, 196, 262, 392].forEach(f => tone(f, f * 1.01, 1.1, 'sawtooth', .12, .55)); noise(1, 1200, .7, .55, 50); tone(80, 28, 1, 'sine', .7, .55); },
    attack: () => { noise(.25, 400, .45, 0, 5000, 'bandpass'); tone(1400, 200, .22, 'sawtooth', .12); },
    hit: () => { noise(.3, 2500, .7, 0, 100); tone(160, 40, .28, 'square', .35); },
    destroy: () => { noise(.55, 5000, .6, 0, 120); for (let i = 0; i < 6; i++) tone(1200 - i * 150, 100, .12, 'square', .1, i * .05); },
    life: () => { for (let i = 0; i < 9; i++) tone(700 - i * 40, 650 - i * 40, .045, 'square', .12, i * .055); },
    item: () => [523, 659, 784, 1047].forEach((f, i) => tone(f, f, .28, 'triangle', .2, i * .07)),
    // 희귀 몬스터 등장: 두우웅
    dooong: () => { tone(98, 34, 2.4, 'sine', .8); tone(49, 30, 2.6, 'sine', .6); [65, 98, 131].forEach((f, i) => tone(f * (1 + i * .004), f * .96, 2, 'sawtooth', .09)); noise(1.8, 600, .55, 0, 40); noise(.12, 4000, .3, 0, 800, 'bandpass'); tone(784, 780, 1.4, 'triangle', .06, .12); },
    turn: () => { tone(440, 440, .12, 'square', .18); tone(660, 660, .3, 'square', .18, .13); noise(.3, 3000, .2, 0, 8000, 'highpass'); },
    win: () => [523, 659, 784, 1047, 784, 1047].forEach((f, i) => tone(f, f, i === 5 ? .8 : .18, 'square', .18, i * .15)),
    lose: () => [392, 349, 311, 196].forEach((f, i) => tone(f, f * .97, .45, 'sawtooth', .16, i * .28)),
    rare: () => [784, 988, 1175, 1568, 1976].forEach((f, i) => tone(f, f, .35, 'triangle', .18, i * .06)),
  };
  const BASS = [55, 55, 82.4, 55, 65.4, 65.4, 49, 58.3], LEAD = [440, 0, 523, 0, 659, 587, 523, 0, 392, 0, 440, 0, 523, 0, 494, 0];
  function music(start) {
    clearInterval(timer); timer = null;
    if (!start) return;
    timer = setInterval(() => {
      if (!bgm || document.hidden) return;
      inMusic = true;
      const b = BASS[Math.floor(step / 4) % 8];
      tone(b * 2, b * 2, .14, 'sawtooth', .07);
      if (step % 4 === 0) tone(120, 40, .15, 'sine', .22);
      if (step % 4 === 2) noise(.07, 5000, .08, 0, null, 'highpass');
      const l = LEAD[step % 16]; if (l && Math.floor(step / 16) % 2) tone(l, l, .16, 'triangle', .07);
      step++;
      inMusic = false;
    }, 170);
  }
  return {
    play: n => play[n] && play[n](), music, unlock: ctx, isOn: () => on,
    musicOn: () => bgm,
    toggleMusic() { bgm = !bgm; try { localStorage.setItem('heojeop-bgm', bgm ? 'on' : 'off'); } catch (e) {} return bgm; },
    toggle() { on = !on; try { localStorage.setItem('heojeop-sound', on ? 'on' : 'off'); } catch (e) {} return on; },
  };
})();
