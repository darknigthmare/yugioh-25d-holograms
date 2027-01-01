import { castCourtDimensions } from '../content/CampaignCourtLayout.js';
export const REAL_DUEL_CAMERA_PRESET_IDS = Object.freeze([
  'player',
  'diagonal-left',
  'diagonal-right',
  'console',
  'overview'
]);

export const REAL_DUEL_CAMERA_PRESETS = Object.freeze({
  player: Object.freeze({
    label: 'JOUEUR',
    accessibleLabel: 'Vue joueur face au terrain',
    shortcut: 'Alt+1'
  }),
  'diagonal-left': Object.freeze({
    label: 'DIAG. G',
    accessibleLabel: 'Vue diagonale depuis la gauche',
    shortcut: 'Alt+2'
  }),
  'diagonal-right': Object.freeze({
    label: 'DIAG. D',
    accessibleLabel: 'Vue diagonale depuis la droite',
    shortcut: 'Alt+3'
  }),
  console: Object.freeze({
    label: 'CONSOLE',
    accessibleLabel: 'Vue rapprochée de la console du joueur',
    shortcut: 'Alt+4'
  }),
  overview: Object.freeze({
    label: 'GLOBALE',
    accessibleLabel: 'Vue globale surélevée de l’arène',
    shortcut: 'Alt+5'
  })
});

const CAMERA_POSES = Object.freeze({
  desktop: Object.freeze({
    player: Object.freeze({
      position: Object.freeze([0, 15, 25]),
      target: Object.freeze([0, 0, 0]),
      fov: 36
    }),
    'diagonal-left': Object.freeze({
      position: Object.freeze([-12.5, 15.5, 25]),
      target: Object.freeze([0, 0.8, -0.5]),
      fov: 39
    }),
    'diagonal-right': Object.freeze({
      position: Object.freeze([12.5, 15.5, 25]),
      target: Object.freeze([0, 0.8, -0.5]),
      fov: 39
    }),
    console: Object.freeze({
      position: Object.freeze([0, 8.5, 21]),
      target: Object.freeze([0, 1.35, 8.4]),
      fov: 40
    }),
    overview: Object.freeze({
      position: Object.freeze([0, 27, 25.5]),
      target: Object.freeze([0, 0, -0.5]),
      fov: 41
    })
  }),
  tablet: Object.freeze({
    player: Object.freeze({
      position: Object.freeze([0, 15.5, 26]),
      target: Object.freeze([0, 2.2, 0]),
      fov: 43
    }),
    'diagonal-left': Object.freeze({
      position: Object.freeze([-10, 16.5, 27]),
      target: Object.freeze([0, 1, -0.5]),
      fov: 46
    }),
    'diagonal-right': Object.freeze({
      position: Object.freeze([10, 16.5, 27]),
      target: Object.freeze([0, 1, -0.5]),
      fov: 46
    }),
    console: Object.freeze({
      position: Object.freeze([0, 9, 23]),
      target: Object.freeze([0, 1.35, 8]),
      fov: 41
    }),
    overview: Object.freeze({
      position: Object.freeze([0, 29, 27]),
      target: Object.freeze([0, 0.5, -1]),
      fov: 49
    })
  }),
  mobile: Object.freeze({
    player: Object.freeze({
      position: Object.freeze([0, 16, 27]),
      target: Object.freeze([0, 0.8, 0]),
      fov: 54
    }),
    'diagonal-left': Object.freeze({
      position: Object.freeze([-7.5, 17.5, 29]),
      target: Object.freeze([0, 1, -0.5]),
      fov: 55
    }),
    'diagonal-right': Object.freeze({
      position: Object.freeze([7.5, 17.5, 29]),
      target: Object.freeze([0, 1, -0.5]),
      fov: 55
    }),
    console: Object.freeze({
      position: Object.freeze([0, 10, 25]),
      target: Object.freeze([0, 1.4, 7.5]),
      fov: 49
    }),
    overview: Object.freeze({
      position: Object.freeze([0, 33, 30]),
      target: Object.freeze([0, 0.5, -1]),
      fov: 56
    })
  })
});

export function normalizeRealDuelCameraPreset(presetId, fallback = 'player') {
  if (REAL_DUEL_CAMERA_PRESET_IDS.includes(presetId)) return presetId;
  return REAL_DUEL_CAMERA_PRESET_IDS.includes(fallback) ? fallback : 'player';
}

// Physical bounds of the 16 x 20 table, foreground hand, opposing LP
// display and the two campaign platforms. The diagonal views use the
// same envelope on either side, including the taller duelist gestures.
const consoleArea = [
  [5.3, .9, 12.97], [5.3, 1.9, 9.7], [5.45, 3.6, 2.1],
  [8, .62, -10], [8, .62, 10]
];
const table = [
  ...consoleArea,
  [8.2, .62, -10], [8.2, .62, 10],
  [1.6, 4.95, -12.5], [11.05, 6, -4.4], [11.05, 6, 2.4]
];

function frameCampaign(pose, preset, width, height, suppliedLayout) {
  const consoleView = preset === 'console';
  const layout=suppliedLayout||castCourtDimensions();
  const end=layout.end??14.8;
  const head=(layout.ground-layout.height+2.12)/layout.scale;
  const bounds=[...(consoleView ? consoleArea : table),[.42/layout.scale,head,-end]];
  if(preset==='overview'||preset.startsWith('diagonal'))bounds.push([.42/layout.scale,head,end]);
  const portrait = preset === 'player' ? Math.min(1, Math.max(0, 4 * (height / width - 1))) : 0;
  const [x, y, z] = consoleView ? [0, 13.8, 22.5] : [
    pose.position[0],
    pose.position[1] + (20 - pose.position[1]) * portrait,
    pose.position[2] + (20 - pose.position[2]) * portrait
  ];
  const focus = consoleView ? pose.target[2] : 2;
  const distance = Math.hypot(x, z - focus);
  const sin = Math.abs(x) / distance;
  const cos = (z - focus) / distance;

  // Solve the vertical angle between the highest and lowest sight lines
  // with 60px for the toolbar and 10px below the hand. Adjust the pitch
  // before fitting the width, so the two renderers use one perspective.
  const points = [];
  let top = Infinity;
  let bottom = -Infinity;
  for (const [halfWidth, level, depth] of bounds) {
    for (const side of [-halfWidth, halfWidth]) {
      const dx = Math.abs(x) - side;
      const forward = dx * sin + (z - depth) * cos;
      const angle = Math.atan2(y - level, forward);
      points.push([Math.abs(dx * cos - (z - depth) * sin), forward, y - level]);
      top = Math.min(top, angle);
      bottom = Math.max(bottom, angle);
    }
  }
  const pitch = (top + bottom - Math.asin(50 * Math.sin(bottom - top) / (height - 70))) / 2;
  const halfHeight = Math.tan(bottom - pitch) * height / (height - 20);
  const halfWidth = Math.max(...points.map(([lateral, forward, drop]) =>
    lateral / (forward * Math.cos(pitch) + drop * Math.sin(pitch))));
  const tangent = Math.max(halfHeight, halfWidth * height / (width - 12));
  return {
    position: [x, y, z],
    target: [0, y - distance * Math.tan(pitch), focus],
    fov: Math.atan(tangent * (preset === 'overview' ? 1.09 : 1)) * 360 / Math.PI
  };
}

export function resolveRealDuelCameraPose(presetId, viewportWidth = 1280, boardHeight, layout) {
  const normalizedPreset = normalizeRealDuelCameraPreset(presetId);
  const width = Number(viewportWidth);
  const breakpoint = Number.isFinite(width) && width <= 600
    ? 'mobile'
    : (Number.isFinite(width) && width <= 1050 ? 'tablet' : 'desktop');
  const initial = CAMERA_POSES[breakpoint][normalizedPreset];
  const pose = Number.isFinite(boardHeight) && boardHeight >= 160 && Number.isFinite(width) && width >= 160
    ? frameCampaign(initial, normalizedPreset, width, boardHeight,layout) : initial;

  return Object.freeze({
    presetId: normalizedPreset,
    breakpoint,
    position: Object.freeze([...pose.position]),
    target: Object.freeze([...pose.target]),
    fov: pose.fov
  });
}

export default REAL_DUEL_CAMERA_PRESETS;
