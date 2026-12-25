// Evaluated once per browser. Render on a transparent surface before adding
// the backdrop, so that duplicate geometry and empty frames can be detected.
(async cols => {
  const T = await import('three');
  const { createHologramMonsterModel } = await import('/src/ui/HologramMonsterModels.js');
  const width = 176;
  const renderer = new T.WebGLRenderer({ antialias: true, alpha: true, preserveDrawingBuffer: true });
  renderer.setSize(width, width);
  renderer.setClearColor(0, 0);
  const scene = new T.Scene();
  const camera = new T.PerspectiveCamera(34, 1, .05, 100);
  scene.add(new T.HemisphereLight(0xdde6ff, 0x8fa6cd, 1.6));
  const key = new T.DirectionalLight(0xffede3, 2.5);
  const rim = new T.DirectionalLight(0x6ddbff, 2.8);
  key.position.set(4, 6, 5);
  rim.position.set(-4, 3, -4);
  scene.add(key, rim);
  const sheet = document.createElement('canvas');
  sheet.width = sheet.height = cols * width;
  const ctx = sheet.getContext('2d');
  const frame = document.createElement('canvas');
  frame.width = frame.height = width;
  const reader = frame.getContext('2d', { willReadFrequently: true });
  const inks = { WATER: '#23638d', FIRE: '#983a24', DARK: '#623688', LIGHT: '#987539',
    EARTH: '#855146', WIND: '#187162', DIVINE: '#bb6e2d' };

  function compose(x, y, attribute) {
    ctx.save();
    ctx.translate(x, y);
    ctx.beginPath();
    ctx.rect(0, 0, width, width);
    ctx.clip();
    ctx.scale(width, width);
    const bg = ctx.createRadialGradient(.5, .42, .02, .5, .42, .6);
    bg.addColorStop(0, '#effaff');
    bg.addColorStop(.5, inks[attribute] || '#254c77');
    bg.addColorStop(1, '#080e1d');
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, 1, 1);
    for (let j = 0; j < 48; j++) {
      ctx.beginPath();
      ctx.arc((j * .323) % 1, (j * .1431) % 1, j % 3 ? .003 : .006, 0, 2 * Math.PI);
      ctx.fillStyle = '#aedefc80';
      ctx.fill();
    }
    ctx.lineWidth = .004;
    ctx.strokeStyle = '#d5f8ff80';
    for (const r of [.376, .39, .58]) {
      ctx.beginPath();
      ctx.ellipse(.5, .881, r, r * .22, 0, 0, 2 * Math.PI);
      ctx.stroke();
    }
    ctx.drawImage(frame, 0, 0, 1, 1);
    ctx.restore();
  }

  // Perspective fit, using every vertex instead of a bounding sphere for
  // slender bodies and wings. Keep the same three-quarter view per print.
  function aim(model) {
    model.rotation.y = -.31;
    const target = new T.Box3().setFromObject(model, true).getCenter(new T.Vector3());
    const direction = new T.Vector3(0, .165, 1).normalize();
    camera.position.copy(target).add(direction);
    camera.lookAt(target);
    const inverse = camera.quaternion.clone().invert();
    const point = new T.Vector3();
    const factor = 1.105 / Math.tan(camera.fov * Math.PI / 360);
    let distance = .3;
    model.traverse(part => {
      const points = part.geometry?.attributes.position;
      if (!points) return;
      for (let i = 0; i < points.count; ++i) {
        point.fromBufferAttribute(points, i).applyMatrix4(part.matrixWorld).sub(target).applyQuaternion(inverse);
        distance = Math.max(distance, point.z + Math.max(Math.abs(point.x), Math.abs(point.y)) * factor);
      }
    });
    camera.position.copy(target).addScaledVector(direction, distance);
  }

  window.portraits = async cards => {
    const stats = [];
    ctx.clearRect(0, 0, sheet.width, sheet.height);
    for (const [i, card] of cards.entries()) {
      const model = createHologramMonsterModel(card);
      scene.add(model);
      aim(model);
      renderer.render(scene, camera);
      reader.clearRect(0, 0, width, width);
      reader.drawImage(renderer.domElement, 0, 0);
      const raw = reader.getImageData(0, 0, width, width).data;
      let pixels = 0;
      for (let j = 3; j < raw.length; j += 4) if (raw[j] > 96) pixels++;
      const hash = Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256', raw))).join('-');
      stats.push({ hash, pixels });
      compose(width * (i % cols), width * Math.floor(i / cols), card.attribute);
      scene.remove(model);
      model.userData.poseRig?.dispose();
      model.traverse(part => { part.geometry?.dispose(); part.material?.dispose(); });
    }
    const gl = renderer.getContext();
    if (renderer.info.memory.geometries || gl.isContextLost() || gl.getError()) throw Error('WebGL resource error');
    return { stats, image: sheet.toDataURL('image/webp', .76) };
  };
})
