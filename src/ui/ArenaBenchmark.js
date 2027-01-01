// The same caps apply to the scene used in a real match. The option only
// affects WebGL. DOM cards, text, controls and playmat projection keep their size.
export const resolutionKey = 'ygo_real_resolution';
const surfaceKey = 'ygo_real_surface';
export function surfaceEnabled(win) {
  try { return win?.localStorage.getItem(surfaceKey) !== 'off'; }
  catch { return true; }
}
const atmosphereKey = 'ygo_real_atmosphere';
export function atmosphereEnabled(win) {
  try { return win?.localStorage.getItem(atmosphereKey) !== 'off'; }
  catch { return true; }
}

export function resolutionMode(win) {
  try {
    const mode = win?.localStorage.getItem(resolutionKey);
    return mode === 'eco' || mode === 'adaptive' ? mode : 'standard';
  } catch { return 'standard'; }
}

export function resolutionLimit(win) {
  return resolutionMode(win) === 'eco' ? 1 : 1.5;
}

// Bound the 3D drawing buffer on large displays. The CSS viewport and camera
// stay put. Keep the lighter buffer until the whole burst has finished.
export function adaptiveBuffer(width, height, dpr, count, wasBusy, pressure = 0) {
  const busy = count >= 4 || (wasBusy && count > 0);
  // A 1440×800 desktop already met the old busy limit, so animation
  // bursts paid the entire shading cost even with Adaptive selected.
  const pixels = Math.max(1, width * height);
  const normal = Math.min(dpr, 1.5, Math.sqrt(1920 * 1080 / pixels));
  const low = Math.min(pressure ? normal * .8 : normal, 1, Math.sqrt(960 * 720 / pixels));
  const level = Math.max(busy ? 2 : 0, pressure);
  const ratio = [normal, (normal + low) / 2, low, low * .8][level];
  return { busy, ratio, level };
}

// RAF spacing includes scheduling and GPU back-pressure. Synchronous render
// time catches stalls on the calling thread. Neither is a GPU timer query.
export class AdaptiveQuality {
  constructor(target = 30) { this.target = target === 60 ? 60 : 30; this.reset(); }

  reset() {
    this.level = 0;
    this.pause();
  }

  // An intentional gap (a static menu, a paused animation, an idle
  // street) is not a slow render. Keep the active buffer size.
  pause() {
    this.previous = null;
    this.slow = 0;
    this.fast = 0;
    this.longFrames = 0;
    this.overloaded = 0;
  }

  sample(now, renderMs) {
    const elapsed = now - this.previous;
    // Never lower quality after a single stalled frame (tab switches,
    // shader warm-up). A run of very slow frames on software renderers
    // must still be able to reach the lower levels.
    const timed=this.previous!==null&&elapsed>0&&Number.isFinite(renderMs)&&renderMs>=0;
    // At less than ten frames per second a sequence of intermediate
    // resizes can take several seconds. Include mixed 0.8 s / 1.2 s
    // intervals here, but neither a tab switch nor an isolated shader
    // compile should make the world drop straight to the last level.
    this.overloaded=timed&&elapsed>100&&elapsed<10000?this.overloaded+1:0;
    if(this.overloaded===3&&this.level<3){
      this.reset();
      this.level=3;
      return;
    }
    this.longFrames=timed&&elapsed>=1000&&elapsed<10000?this.longFrames+1:0;
    const valid = timed && (elapsed < 1000 || this.longFrames >= 2);
    this.previous = now;
    // Ignore isolated stalls and skip one sample after each resize.
    const high = this.target === 60;
    this.slow = valid && (elapsed > (high ? 19 : 36) || renderMs > (high ? 14 : 24)) ? this.slow + 1 : 0;
    this.fast = valid && elapsed < (high ? 17.8 : 23) && renderMs < (high ? 10 : 15) ? this.fast + elapsed : 0;
    if ((this.slow >= 3 && this.level < 3) || (this.fast >= 450 && this.level > 0)) {
      this.level += this.slow >= 3 ? 1 : -1;
      this.slow = this.fast = 0;
      this.previous = null;
    }
  }
}

const round = value => Math.round(value * 10) / 10;
export function frameSummary(intervals, limitMs = 1000 / 30) {
  if (!intervals.length || !intervals.every(ms => Number.isFinite(ms) && ms > 0)) return null;
  const sorted = [...intervals].sort((a,b) => a-b);
  const duration = intervals.reduce((total, ms) => total + ms, 0);
  return {
    frames: intervals.length, elapsedMs:round(duration), fps:round(1000 * intervals.length / duration),
    p95Ms:round(sorted[Math.ceil(.95 * intervals.length)-1]),
    slowPercent:round(100 * intervals.filter(ms => ms > limitMs).length / intervals.length)
  };
}

// WebGL timer queries run asynchronously. Never wait for a result, expose
// device identifiers or substitute CPU frame intervals for GPU work.
export function gpuTimer(gl) {
  let ext;
  try { ext = gl?.getExtension('EXT_disjoint_timer_query_webgl2'); } catch { return null; }
  if (!ext) return null;
  let active = null, failed = false;
  const pending = [], values = [];
  function end() {
    if (!active) return;
    gl.endQuery(ext.TIME_ELAPSED_EXT);
    pending.push(active);
    active = null;
  }
  function dispose() {
    end();
    for (const q of pending) gl.deleteQuery(q);
    pending.length = 0;
  }
  function read() {
    if (failed) return;
    if (gl.getParameter(ext.GPU_DISJOINT_EXT)) {
      failed = true;
      dispose();
      return;
    }
    while (pending.length && gl.getQueryParameter(pending[0], gl.QUERY_RESULT_AVAILABLE)) {
      const q = pending.shift();
      const elapsed = gl.getQueryParameter(q, gl.QUERY_RESULT);
      gl.deleteQuery(q);
      if (Number.isFinite(elapsed) && elapsed > 0) values.push(elapsed / 1e6);
    }
  }
  return {
    begin() {
      read();
      if (failed || active || pending.length >= 4) return;
      active = gl.createQuery();
      if (active) gl.beginQuery(ext.TIME_ELAPSED_EXT, active);
    },
    end, dispose,
    summary() {
      end();
      read();
      dispose();
      if (failed || values.length < 3) return null;
      const {frames,p95Ms} = frameSummary(values);
      return {frames,p95Ms};
    }
  };
}

// Ten Main Monster Zones and two shared Extra Monster Zones. Empty
// public descriptors exercise the same markers without inventing cards.
export function setupArenaPulses(scene) {
  const zones = ['player','opponent'].flatMap((owner,side) => Array.from({length:6},(_,i) => ({
    faceUp:true, card:{}, owner, zoneType:i===5?'extra':'main', zoneIndex:i===5?side:i
  })));
  scene.updateFieldHolograms(zones);
  for (const [i,kind] of ['attack','recoil','casting','recoil','attack','summon'].entries()) {
    const index = [0,3,5,7,10,11][i];
    scene._startMonsterPose(zones[index],kind,0,900);
  }
  return { occupiedZones:scene._fieldHolograms.size, reactingZones:scene._monsterPoses.size };
}

// The benchmark owns the only frame clock. The duel itself stays paused.
export function updateArenaPulses(scene, elapsed, reduced) {
  const progress = reduced ? .46 : (elapsed % 900) / 900;
  for (const pose of scene._monsterPoses.values()) pose.animation.update(progress);
}

export function setupArenaBenchmark(panel, save) {
  const host = panel.querySelector('#arena-sample');
  const status = panel.querySelector('[role=status]');
  const start = panel.querySelector('#arena-start');
  const progress = panel.querySelector('progress');
  const select = panel.querySelector('select');
  const atmosphere = panel.querySelector('#arena-atmosphere');
  atmosphere.checked = atmosphereEnabled(window);
  atmosphere.addEventListener('change', () => {
    status.textContent = save(atmosphereKey, atmosphere.checked ? 'on' : 'off')
      ? 'Éclairage enregistré pour les prochaines vues du plateau.'
      : 'Éclairage pour ce test uniquement. Stockage indisponible.';
  });
  const surface = panel.querySelector('#arena-surface');
  surface.checked = surfaceEnabled(window);
  surface.addEventListener('change', () => {
    status.textContent = save(surfaceKey, surface.checked ? 'on' : 'off')
      ? 'Détails enregistrés pour les prochaines vues du plateau.'
      : 'Détails pour ce test uniquement. Stockage indisponible.';
  });
  const mixed = panel.querySelector('#arena-mixed');
  const attacks = panel.querySelector('#arena-attacks');
  const speed = panel.querySelector('#arena-speed');
  const toggleAttacks = () => {
    mixed.disabled = attacks.checked;
    speed.disabled = !attacks.checked;
  };
  attacks.addEventListener('change',toggleAttacks);
  toggleAttacks();
  const pulses = panel.querySelector('#arena-pulses');
  const download = panel.querySelector('#arena-download');
  const results = panel.querySelector('ul');
  select.value = resolutionMode(window);
  select.addEventListener('change', () => {
    status.textContent = save(resolutionKey,select.value)
      ? 'Réglage enregistré pour la prochaine Vue Réelle.'
      : 'Réglage non enregistré. Vérifiez le stockage du navigateur.';
  });

  let cancel, report;
  download.addEventListener('click', () => {
    if (!report) return;
    const link = document.createElement('a');
    link.download = 'fluidite-plateau.json';
    link.href = URL.createObjectURL(new Blob([JSON.stringify(report,null,2)], {type:'application/json'}));
    link.click();
    setTimeout(() => URL.revokeObjectURL(link.href), 5000);
  });
  panel.addEventListener('toggle', () => { if (!panel.open) cancel?.(); });
  start.addEventListener('click', async () => {
    if (cancel) return cancel();
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const dpr = window.devicePixelRatio || 1;
    const ratios = new Map([[Math.min(dpr,1.5),['Standard']]]);
    const includeMode = (ratio,label) => ratios.set(ratio,[...(ratios.get(ratio) || []),label]);
    includeMode(Math.min(dpr,1),'Éco');
    const elemental = attacks.checked;
    const rate = elemental ? Number(speed.value) : 1;
    const stress = mixed.checked && !elemental;
    const occupied = pulses.checked;
    const kinds = elemental ? ['15808381','52687916','52265835'] : stress
      ? ['xyz-attach','xyz-detach','counter-add','counter-remove','negate-activation','negate-effect']
      : ['token-fusion','token-synchro','token-link'];
    const samples = [];
    let scene, effects = [], frame, timeout, timer;
    const stop = message => {
      if (cancel !== abort) return;
      cancel = null;
      clearTimeout(timeout);
      cancelAnimationFrame(frame);
      document.removeEventListener('visibilitychange', abort);
      window.removeEventListener('resize', resize);
      timer?.dispose();
      scene?.canvas?.removeEventListener('webglcontextlost', lose);
      for (const fx of effects) fx.dispose();
      scene?.dispose();
      progress.hidden = host.hidden = true;
      status.textContent = message;
      start.textContent = 'Tester la fluidité';
      attacks.disabled = surface.disabled = atmosphere.disabled = pulses.disabled = select.disabled = false;
      toggleAttacks();
    };
    const abort = () => stop('Test interrompu. Relancez-le en gardant cette fenêtre visible et à la même taille.');
    const lose = () => stop('WebGL indisponible ou interrompu. Le plateau classique reste accessible.');
    cancel = abort;
    document.addEventListener('visibilitychange', abort);
    const initialWidth = window.innerWidth;
    const initialHeight = window.innerHeight;
    const resize = () => {
      if (window.innerWidth !== initialWidth || window.innerHeight !== initialHeight) abort();
    };
    window.addEventListener('resize', resize);
    const expire = () => stop('Test trop long. Fermez les autres applications et réessayez.');
    timeout = setTimeout(expire, 45000);
    host.hidden = progress.hidden = false;
    host.scrollIntoView({block:'center', behavior:'instant'});
    download.hidden = speed.disabled = attacks.disabled = surface.disabled = atmosphere.disabled = pulses.disabled = mixed.disabled = select.disabled = true;
    report = null;
    results.replaceChildren();
    progress.value = 0;
    start.textContent = 'Arrêter le test';
    status.textContent = 'Préparation du plateau 3D…';
    try {
      const [{RealDuelScene3D}, {createBoardEffect3D}, {BoardEffectBatches}, {createCombatVisualEffect}] = await Promise.all([
        import('./RealDuelScene3D.js'), import('./BoardEffect3D.js'), import('./BoardEffectBatches.js'), import('./CombatVisualEffects.js')
      ]);
      if (cancel !== abort) return;
      scene = new RealDuelScene3D({ hostElement:host, surface:surface.checked, eco:select.value==='eco', atmosphere:atmosphere.checked, pixelRatioLimit:Math.min(dpr,1.5) });
      scene.mount();
      if (!scene.webglAvailable || !scene.canvas) return lose();
      scene.canvas.addEventListener('webglcontextlost', lose);
      const markers = occupied ? setupArenaPulses(scene) : null;
      const batches = new BoardEffectBatches(scene.scene);
      for (const [i,kind] of kinds.entries()) {
        const fx = elemental ? createCombatVisualEffect({
          kind:'attack', attackStage:'impact', card:{id:kind},
          source:[(i-1)*4,1.9,4], target:[(i-1)*.84,1.8,-1.7]
        }) : createBoardEffect3D({batches,kind,amount:4,anchor:[(i%3-1)*3,.62,i<3?1.4:-1.4]});
        scene.scene.add(fx.group);
        effects.push(fx);
      }
      const load = Math.max(kinds.length,markers?.reactingZones ?? 0);
      const { ratio } = adaptiveBuffer(scene.canvas.clientWidth, scene.canvas.clientHeight, dpr, load, false);
      const adaptiveTest = select.value === 'adaptive';
      if (!adaptiveTest) includeMode(ratio,'Adaptatif initial');
      const passes = [...ratios];
      if (adaptiveTest) passes.push([ratio,['Adaptatif']]);
      const pass = () => {
        const [ratio, labels] = passes[samples.length];
        const previousRatio = scene.renderer.getPixelRatio();
        const transition = previousRatio === ratio ? null : { from:previousRatio, to:ratio };
        const label = labels.join(' / ');
        scene.adaptiveResolution = adaptiveTest && samples.length === passes.length - 1;
        const steps = [];
        let maxCpuRenderMs = 0;
        status.textContent = label + ' · mesure en cours…';
        const intervals = [];
        timer = gpuTimer(scene.renderer.getContext());
        let drawCalls = 0, triangles = 0;
        let warmup, previous, first;
        let switchedAt;
        const draw = now => {
          if (!host.isConnected || !panel.open || document.hidden || window.devicePixelRatio !== dpr) return abort();
          try {
            // Shader compilation and driver startup can stall the first
            // frame. Time each measured pass separately from that work.
            if (transition && switchedAt === undefined) {
              // Keep resize + first frame out of the steady-state sample.
              // This interval includes scheduling and is not GPU time.
              switchedAt = now;
              const begin = performance.now();
              scene.renderer.setPixelRatio(ratio);
              transition.resizeMs = round(performance.now()-begin);
              if (!scene.render(load)) return lose();
              frame = requestAnimationFrame(draw);
              return;
            }
            if (warmup === undefined) {
              if (transition) transition.frameMs = round(now-switchedAt);
              clearTimeout(timeout);
              timeout = setTimeout(expire, 25000);
              warmup = now;
            }
            if (now - warmup >= 480) {
              first ??= now;
              if (previous !== undefined && previous < now) intervals.push(now - previous);
              previous = now;
            }
            const elapsed = now - (first ?? now);
            progress.value = (samples.length + Math.min(elapsed / 2400, 1)) / passes.length;
            for (const fx of effects) {
              const duration = elemental ? 1150 : fx.duration;
              fx.update(reduced ? (elemental ? .7 : .46) : (elapsed*rate % duration)/duration,scene.camera);
            }
            if (occupied) updateArenaPulses(scene,elapsed,reduced);
            batches.update();
            if (first !== undefined) timer?.begin();
            const dynamic = scene.adaptiveResolution && first !== undefined;
            if (!(dynamic ? scene.renderAnimation(now,load) : scene.render(load))) return lose();
            timer?.end();
            if (dynamic) {
              maxCpuRenderMs = Math.max(maxCpuRenderMs,scene.frameRenderMs);
              if (steps.at(-1)?.level !== scene._bufferLevel) steps.push({
                elapsedMs:round(elapsed), level:scene._bufferLevel, ratio:scene.renderer.getPixelRatio(),
                width:scene.canvas.width, height:scene.canvas.height
              });
            }
            drawCalls = Math.max(drawCalls,scene.renderer.info.render.calls);
            triangles = Math.max(triangles,scene.renderer.info.render.triangles);
            if (elapsed < 2400 || intervals.length < 5) {
              frame = requestAnimationFrame(draw);
              return;
            }
            const gpu = timer?.summary() ?? null;
            timer = null;
            const worstMs = round(Math.max(...intervals));
            samples.push({ label, gpu, transition, worstMs, pixelRatio:scene.renderer.getPixelRatio(), drawCalls,
              triangles, width:scene.canvas.width, height:scene.canvas.height, ...frameSummary(intervals),
              ...(steps.length ? {steps, maxCpuRenderMs:round(maxCpuRenderMs)} : {}) });
            if (samples.length < passes.length) return pass();
            const name = elemental ? 'arena-elemental' : stress ? 'arena-six-mixed' : 'arena-three-effects';
            report = { version:4, scene:occupied ? name+'-pulses' : name,
              ...markers, reducedMotion:reduced, atmosphere:atmosphere.checked, surface:surface.checked,
              quality:select.value, shaftSamples:atmosphere.checked ? scene.shaftSamples : 0,
              ...(elemental ? { speed:reduced ? 0 : rate, bloomEnabled:scene.bloomEnabled } : {}), samples };
            for (const sample of samples) {
              const row = document.createElement('li');
              const n = value => value.toLocaleString('fr-FR');
              row.textContent = sample.label + ' · ' + sample.width + ' × ' + sample.height + ' px · ' +
                n(sample.drawCalls) + ' appels de dessin · ' + n(sample.fps) + ' i/s · P95 ' + n(sample.p95Ms) + ' ms · maximum ' +
                n(sample.worstMs) + ' ms · ' + n(sample.slowPercent) + ' % au-delà de 33 ms' +
                (sample.gpu ? ' · P95 GPU ' + n(sample.gpu.p95Ms) + ' ms sur ' + n(sample.gpu.frames) + ' images' : ' · mesure GPU indisponible') +
                (sample.steps ? ' · changements de palier ' + (sample.steps.length-1) + ' · temps CPU maximal ' +
                  n(sample.maxCpuRenderMs) + ' ms' : '') +
                (sample.transition ? ' · changement de résolution en ' + n(sample.transition.resizeMs) +
                  ' ms, image suivante après ' + n(sample.transition.frameMs) + ' ms' : '');
              results.append(row);
            }
            download.hidden = false;
            stop((passes.length === 1 ? 'Même résolution pour les trois modes dans cette scène. ' : 'Trois modes comparés. ') +
              (elemental ? 'Feu, glace et foudre' + (reduced ? '. ' : ' ×' + rate.toLocaleString('fr-FR') + '. ') : '') +
              (occupied ? markers.occupiedZones + ' zones occupées, ' + markers.reactingZones + ' en réaction. ' : '') +
              (samples.some(s => s.frames < 20) ? 'Peu d’images mesurées, résultat indicatif. ' : '') +
              (reduced ? 'Mouvements réduits.' : 'Animations actives.'));
          } catch { lose(); }
        };
        frame = requestAnimationFrame(draw);
      };
      pass();
    } catch { lose(); }
  });
  return () => cancel?.();
}
