import * as THREE from 'three';
import type { CapabilityId } from '@/features/hero/domain/capabilities';

export interface CapabilityIconMaterials {
  /** Light surface used for the main strokes of every icon. */
  light: THREE.Material;
  /** Orange accent; one per capability so it can glow on its own. */
  accent: THREE.Material;
}

export interface CapabilityIcon {
  group: THREE.Group;
  /** Small motion that explains the icon. Receives accumulated seconds. */
  update: (time: number) => void;
}

const DEPTH = 0.05;

function extrude(shape: THREE.Shape, depth = DEPTH): THREE.ExtrudeGeometry {
  const geometry = new THREE.ExtrudeGeometry(shape, {
    depth,
    bevelEnabled: true,
    bevelThickness: 0.01,
    bevelSize: 0.008,
    bevelSegments: 3,
    curveSegments: 20,
  });
  geometry.translate(0, 0, -depth / 2);
  return geometry;
}

function traceRoundedRect(path: THREE.Path, w: number, h: number, radius: number): void {
  const x = w / 2;
  const y = h / 2;
  const r = Math.min(radius, x, y);
  path.moveTo(-x + r, -y);
  path.lineTo(x - r, -y);
  path.absarc(x - r, -y + r, r, -Math.PI / 2, 0, false);
  path.lineTo(x, y - r);
  path.absarc(x - r, y - r, r, 0, Math.PI / 2, false);
  path.lineTo(-x + r, y);
  path.absarc(-x + r, y - r, r, Math.PI / 2, Math.PI, false);
  path.lineTo(-x, -y + r);
  path.absarc(-x + r, -y + r, r, Math.PI, Math.PI * 1.5, false);
}

function createTile(w: number, h: number, radius: number, material: THREE.Material): THREE.Mesh {
  const shape = new THREE.Shape();
  traceRoundedRect(shape, w, h, radius);
  return new THREE.Mesh(extrude(shape), material);
}

/** Rounded bar running between two points on the icon plane. */
function createStroke(
  from: [number, number],
  to: [number, number],
  thickness: number,
  material: THREE.Material,
): THREE.Mesh {
  const dx = to[0] - from[0];
  const dy = to[1] - from[1];
  const bar = createTile(Math.hypot(dx, dy) + thickness, thickness, thickness / 2, material);
  bar.position.set((from[0] + to[0]) / 2, (from[1] + to[1]) / 2, 0);
  bar.rotation.z = Math.atan2(dy, dx);
  return bar;
}

function createGear(teeth: number, pitchRadius: number, material: THREE.Material): THREE.Mesh {
  const shape = new THREE.Shape();
  const step = (Math.PI * 2) / teeth;
  const root = pitchRadius - 0.03;
  const tip = pitchRadius + 0.028;
  for (let i = 0; i < teeth; i++) {
    const center = i * step;
    const corners: Array<[number, number]> = [
      [root, center - step * 0.29],
      [tip, center - step * 0.17],
      [tip, center + step * 0.17],
      [root, center + step * 0.29],
    ];
    corners.forEach(([radius, angle], corner) => {
      const x = Math.cos(angle) * radius;
      const y = Math.sin(angle) * radius;
      if (i === 0 && corner === 0) shape.moveTo(x, y);
      else shape.lineTo(x, y);
    });
  }
  shape.closePath();
  const bore = new THREE.Path();
  bore.absarc(0, 0, pitchRadius * 0.42, 0, Math.PI * 2, true);
  shape.holes.push(bore);
  return new THREE.Mesh(extrude(shape), material);
}

/** Management systems: a dashboard made of modules. */
function createDashboardIcon({ light, accent }: CapabilityIconMaterials): CapabilityIcon {
  const group = new THREE.Group();
  const tiles = [
    { x: -0.14, y: 0.09, h: 0.32, material: light },
    { x: 0.14, y: 0.16, h: 0.18, material: light },
    { x: 0.14, y: -0.09, h: 0.32, material: accent },
    { x: -0.14, y: -0.16, h: 0.18, material: light },
  ].map(({ x, y, h, material }) => {
    const tile = createTile(0.225, h - 0.02, 0.035, material);
    tile.position.set(x, y, 0);
    group.add(tile);
    return tile;
  });
  return {
    group,
    update: (time) => {
      tiles.forEach((tile, i) => {
        tile.position.z = Math.max(0, Math.sin(time * 1.4 - i * (Math.PI / 2))) * 0.07;
      });
    },
  };
}

/** Software: the familiar </> code mark. */
function createCodeIcon({ light, accent }: CapabilityIconMaterials): CapabilityIcon {
  const group = new THREE.Group();
  const createBracket = (side: 1 | -1) => {
    const bracket = new THREE.Group();
    bracket.add(
      createStroke([side * 0.3, 0], [side * 0.16, 0.15], 0.062, light),
      createStroke([side * 0.3, 0], [side * 0.16, -0.15], 0.062, light),
    );
    group.add(bracket);
    return bracket;
  };
  const left = createBracket(-1);
  const right = createBracket(1);
  group.add(createStroke([-0.055, -0.2], [0.055, 0.2], 0.062, accent));
  return {
    group,
    update: (time) => {
      const spread = (Math.sin(time * 1.5) + 1) * 0.012;
      left.position.x = -spread;
      right.position.x = spread;
    },
  };
}

/** Automation: two meshing gears that really drive each other. */
function createGearsIcon({ light, accent }: CapabilityIconMaterials): CapabilityIcon {
  const group = new THREE.Group();
  const driver = { teeth: 10, radius: 0.19 };
  const driven = { teeth: 6, radius: 0.114 };
  const contact = -Math.PI * 0.22;
  const distance = driver.radius + driven.radius;

  const large = createGear(driver.teeth, driver.radius, light);
  large.position.set(-0.09, 0.075, 0);
  const small = createGear(driven.teeth, driven.radius, accent);
  small.position.set(
    large.position.x + Math.cos(contact) * distance,
    large.position.y + Math.sin(contact) * distance,
    0,
  );
  group.add(large, small);

  return {
    group,
    update: (time) => {
      const turn = time * 0.55;
      // A tooth of the large gear always meets a gap of the small one at the contact angle.
      large.rotation.z = contact + turn;
      small.rotation.z =
        contact + Math.PI + Math.PI / driven.teeth - turn * (driver.teeth / driven.teeth);
    },
  };
}

/** IT solutions: a lit bulb. */
function createBulbIcon({ light, accent }: CapabilityIconMaterials): CapabilityIcon {
  const group = new THREE.Group();
  const profile = [
    [0.075, -0.13],
    [0.085, -0.09],
    [0.12, -0.045],
    [0.155, 0.01],
    [0.165, 0.07],
    [0.148, 0.135],
    [0.105, 0.19],
    [0.05, 0.217],
    [0, 0.223],
  ].map(([x, y]) => new THREE.Vector2(x, y));
  const smoothProfile = new THREE.SplineCurve(profile).getPoints(36);
  smoothProfile[smoothProfile.length - 1].x = 0;
  const glass = new THREE.Mesh(new THREE.LatheGeometry(smoothProfile, 40), accent);
  glass.scale.z = 0.55;
  group.add(
    glass,
    createStroke([-0.06, -0.185], [0.06, -0.185], 0.045, light),
    createStroke([-0.035, -0.25], [0.035, -0.25], 0.045, light),
  );

  const rays = new THREE.Group();
  for (const degrees of [0, 45, 90, 135, 180]) {
    const angle = THREE.MathUtils.degToRad(degrees);
    const point = (radius: number): [number, number] => [
      Math.cos(angle) * radius,
      Math.sin(angle) * radius,
    ];
    rays.add(createStroke(point(0.235), point(0.29), 0.034, light));
  }
  rays.position.y = 0.06;
  group.add(rays);
  group.position.y = -0.03;
  return {
    group,
    update: (time) => {
      rays.scale.setScalar(1 + Math.sin(time * 1.8) * 0.045);
    },
  };
}

/** Websites: a browser window with a pointer. */
function createBrowserIcon({ light, accent }: CapabilityIconMaterials): CapabilityIcon {
  const group = new THREE.Group();
  const frame = new THREE.Shape();
  traceRoundedRect(frame, 0.62, 0.47, 0.055);
  const page = new THREE.Path();
  traceRoundedRect(page, 0.54, 0.3, 0.02);
  // Shift the opening down so the solid strip above it reads as the browser's top bar.
  const opening = new THREE.Path(page.getPoints(8).map((p) => new THREE.Vector2(p.x, p.y - 0.045)));
  frame.holes.push(opening);
  group.add(new THREE.Mesh(extrude(frame), light));

  const dotGeometry = new THREE.SphereGeometry(0.019, 16, 12);
  for (const x of [-0.245, -0.185, -0.125]) {
    const dot = new THREE.Mesh(dotGeometry, accent);
    dot.position.set(x, 0.17, DEPTH / 2 + 0.012);
    group.add(dot);
  }
  group.add(
    createStroke([-0.19, 0.035], [0.1, 0.035], 0.036, light),
    createStroke([-0.19, -0.045], [-0.02, -0.045], 0.036, light),
  );

  const arrow = new THREE.Shape(
    [
      [0, 0],
      [0, -0.235],
      [0.056, -0.182],
      [0.096, -0.262],
      [0.14, -0.24],
      [0.102, -0.162],
      [0.178, -0.158],
    ].map(([x, y]) => new THREE.Vector2(x, y)),
  );
  const pointer = new THREE.Mesh(extrude(arrow, 0.04), accent);
  group.add(pointer);
  return {
    group,
    update: (time) => {
      pointer.position.set(
        0.09 + Math.sin(time * 1.1) * 0.022,
        -0.035 + Math.cos(time * 1.1) * 0.016,
        0.085,
      );
    },
  };
}

const ICON_BUILDERS: Record<CapabilityId, (materials: CapabilityIconMaterials) => CapabilityIcon> =
  {
    systems: createDashboardIcon,
    software: createCodeIcon,
    automation: createGearsIcon,
    solutions: createBulbIcon,
    websites: createBrowserIcon,
  };

export function createCapabilityIcon(
  id: CapabilityId,
  materials: CapabilityIconMaterials,
): CapabilityIcon {
  const icon = ICON_BUILDERS[id](materials);
  icon.group.name = `capability-icon-${id}`;
  icon.update(0);
  return icon;
}
