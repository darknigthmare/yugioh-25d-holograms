// The same caps apply to the scene used in a real match. The option only
// affects WebGL. DOM cards, text, controls and playmat projection keep their size.
export const resolutionKey = 'ygo_real_resolution';
export function resolutionLimit(win) {
  try { return win?.localStorage.getItem(resolutionKey) === 'eco' ? 1 : 1.5; }
  catch { return 1.5; }
}

const round = value => Math.round(value * 10) / 10;
export function frameSummary(intervals) {
  if (!intervals.length || !intervals.every(ms => Number.isFinite(ms) && ms > 0)) return null;
  const sorted = [...intervals].sort((a,b) => a-b);
  const duration = intervals.reduce((total, ms) => total + ms, 0);
  return {
    frames: intervals.length, elapsedMs:round(duration), fps:round(1000 * intervals.length / duration),
    p95Ms:round(sorted[Math.ceil(.95 * intervals.length)-1]),
    slowPercent:round(100 * intervals.filter(ms => ms > 1000/30).length / intervals.length)
  };
}

export function setupArenaBenchmark(panel, save) {
  const host = panel.querySelector('#arena-sample');
  const status = panel.querySelector('[role=status]');
  const start = panel.querySelector('#arena-start');
  const progress = panel.querySelector('progress');
  const select = panel.querySelector('select');
  const mixed = panel.querySelector('#arena-mixed');
  const download = panel.querySelector('#arena-download');
  const results = panel.querySelector('ul');
  select.value = resolutionLimit(window) === 1 ? 'eco' : 'standard';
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
    const ratios = [...new Set([Math.min(dpr,1.5), Math.min(dpr,1)])];
    const stress = mixed.checked;
    const kinds = stress
      ? ['xyz-attach','xyz-detach','counter-add','counter-remove','negate-activation','negate-effect']
      : ['token-fusion','token-synchro','token-link'];
    const samples = [];
    let scene, effects = [], frame, timeout;
    const stop = message => {
      if (cancel !== abort) return;
      cancel = null;
      clearTimeout(timeout);
      cancelAnimationFrame(frame);
      document.removeEventListener('visibilitychange', abort);
      window.removeEventListener('resize', resize);
      scene?.canvas?.removeEventListener('webglcontextlost', lose);
      for (const fx of effects) fx.dispose();
      scene?.dispose();
      progress.hidden = host.hidden = true;
      status.textContent = message;
      start.textContent = 'Tester la fluidité';
      mixed.disabled = select.disabled = false;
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
    download.hidden = mixed.disabled = select.disabled = true;
    report = null;
    results.replaceChildren();
    progress.value = 0;
    start.textContent = 'Arrêter le test';
    status.textContent = 'Préparation du plateau 3D…';
    try {
      const [{RealDuelScene3D}, {createBoardEffect3D}, {BoardEffectBatches}] = await Promise.all([
        import('./RealDuelScene3D.js'), import('./BoardEffect3D.js'), import('./BoardEffectBatches.js')
      ]);
      if (cancel !== abort) return;
      scene = new RealDuelScene3D({ hostElement:host, pixelRatioLimit:ratios[0] });
      scene.mount();
      if (!scene.webglAvailable || !scene.canvas) return lose();
      scene.canvas.addEventListener('webglcontextlost', lose);
      const batches = new BoardEffectBatches(scene.scene);
      for (const [i,kind] of kinds.entries()) {
        const fx = createBoardEffect3D({batches,kind,amount:4,anchor:[(i%3-1)*3,.62,i<3?1.4:-1.4]});
        scene.scene.add(fx.group);
        effects.push(fx);
      }
      const pass = () => {
        const ratio = ratios[samples.length];
        scene.renderer.setPixelRatio(ratio);
        const label = samples.length ? 'Éco' : ratios.length === 1 ? 'Standard et Éco' : 'Standard';
        status.textContent = label + ' · mesure en cours…';
        const intervals = [];
        let drawCalls = 0, triangles = 0;
        let warmup, previous, first;
        const draw = now => {
          if (!host.isConnected || !panel.open || document.hidden || window.devicePixelRatio !== dpr) return abort();
          try {
            // Shader compilation and driver startup can stall the first
            // frame. Time each measured pass separately from that work.
            if (warmup === undefined) {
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
            progress.value = (samples.length + Math.min(elapsed / 2400, 1)) / ratios.length;
            for (const fx of effects) fx.update(reduced ? .46 : (elapsed % fx.duration)/fx.duration,scene.camera);
            batches.update();
            if (!scene.render()) return lose();
            drawCalls = Math.max(drawCalls,scene.renderer.info.render.calls);
            triangles = Math.max(triangles,scene.renderer.info.render.triangles);
            if (elapsed < 2400 || intervals.length < 5) {
              frame = requestAnimationFrame(draw);
              return;
            }
            samples.push({ label, pixelRatio:ratio, drawCalls, triangles, width:scene.canvas.width, height:scene.canvas.height, ...frameSummary(intervals) });
            if (samples.length < ratios.length) return pass();
            report = { version:2, scene:stress ? 'arena-six-mixed' : 'arena-three-effects', reducedMotion:reduced, samples };
            for (const sample of samples) {
              const row = document.createElement('li');
              const n = value => value.toLocaleString('fr-FR');
              row.textContent = sample.label + ' · ' + sample.width + ' × ' + sample.height + ' px · ' +
                n(sample.drawCalls) + ' appels de dessin · ' + n(sample.fps) + ' i/s · P95 ' + n(sample.p95Ms) + ' ms · ' + n(sample.slowPercent) + ' % au-delà de 33 ms';
              results.append(row);
            }
            download.hidden = false;
            stop((ratios.length === 1 ? 'Résolution identique dans les deux modes. ' : 'Deux réglages testés. ') +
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
