// Rebuild from the repository root: node_modules/.bin/esbuild puzzle-club/src/harbor-scene.mjs --bundle --minify --format=esm --supported:template-literal=false --outfile=puzzle-club/public/assets/harbor-scene.mjs
import * as T from 'three';
import { HarborCamera } from './harbor-camera.mjs';
import { harborRadius, sailingScale } from '../public/assets/harbor-voyage.mjs';
import { paths as courierPaths, stops as courierStops } from '../public/assets/harbor-courier-engine.mjs';

const material = (color, options = {}) => new T.MeshStandardMaterial({ color, roughness: .83, ...options });
const sand = material(0xe1be85);
const wood = material(0x9b6850);
const paleWood = material(0xd29366);
const darkWood = material(0x513b37);
const teal = material(0x317f78);
const paint = material(0xf2d8a1);
const clay = material(0xba5548);
const foliage = [0x6c8650, 0x417c61, 0x95a65c].map((color) => material(color, { flatShading: true }));
const rock = material(0x868e7f, { flatShading: true });
const light = material(0xffdc7a, { emissive: 0xffbf54, emissiveIntensity: .65 });
const fur = material(0x94654c);
const face = material(0xe6be8e);
const eyes = material(0x362925);
const shadow = new T.MeshBasicMaterial({ color: 0x526948, transparent: true, opacity: .23, depthWrite: false });
const cube = new T.BoxGeometry();
const boulder = new T.IcosahedronGeometry(1, 0);
const round = new T.SphereGeometry(1, 10, 7);

function mesh(parent, geometry, surface, x, y, z, sx = 1, sy = 1, sz = 1) {
  const object = new T.Mesh(geometry, surface);
  object.position.set(x, y, z);
  object.scale.set(sx, sy, sz);
  parent.add(object);
  return object;
}

function box(parent, surface, x, y, z, sx, sy, sz) {
  return mesh(parent, cube, surface, x, y, z, sx, sy, sz);
}

function cylinder(parent, surface, x, y, z, topRadius, bottomRadius, height, sides = 10) {
  return mesh(parent, new T.CylinderGeometry(topRadius, bottomRadius, height, sides), surface, x, y, z);
}

function groupAt(parent, x, y, z) {
  const group = new T.Group();
  group.position.set(x, y, z);
  parent.add(group);
  return group;
}

function island(scene) {
  const rings = [
    { scale: .99, y: -.85, tint: 0x466c69 },
    { scale: 1.035, y: -.27, tint: 0xae9874 },
    { scale: 1, y: .5, tint: 0xe2b879 },
    { scale: .80, y: .86, tint: 0xa7a663 },
    { scale: .58, y: .91, tint: 0x8b9a59 },
  ];
  const vertices = [];
  const colors = [];
  const triangles = [];
  const steps = 72;
  rings.forEach(({ scale, y, tint }, row) => {
    const tone = new T.Color(tint);
    for (let index = 0; index < steps; index++) {
      const angle = index / steps * Math.PI * 2;
      const r = harborRadius(angle) * scale;
      vertices.push(Math.cos(angle) * r * 1.28, y + .12 * Math.sin(3 * angle + row), Math.sin(angle) * r * .91);
      const grain = 1 + Math.sin(37 * angle + row) * .055;
      colors.push(tone.r * grain, tone.g * grain, tone.b * grain);
      if (!row) continue;
      const here = row * steps + index;
      const next = row * steps + (index + 1) % steps;
      triangles.push(here - steps, here, next, here - steps, next, next - steps);
    }
  });
  const center = vertices.length / 3;
  vertices.push(0, .9, 0);
  colors.push(...new T.Color(0x95a361).toArray());
  for (let i = 0; i < steps; i++) triangles.push(center, (rings.length - 1) * steps + (i + 1) % steps, (rings.length - 1) * steps + i);
  const geometry = new T.BufferGeometry();
  geometry.setAttribute('position', new T.Float32BufferAttribute(vertices, 3));
  geometry.setAttribute('color', new T.Float32BufferAttribute(colors, 3));
  geometry.setIndex(triangles);
  geometry.computeVertexNormals();
  mesh(scene, geometry, material(0xffffff, { vertexColors: true, side: T.DoubleSide }), 0, 0, 0);

  const uniforms = { time: { value: 0 } };
  const sea = new T.ShaderMaterial({
    uniforms,
    vertexShader: `
      varying vec2 surface;
      void main() {
        vec4 world = modelMatrix * vec4(position, 1.0);
        surface = world.xz;
        gl_Position = projectionMatrix * viewMatrix * world;
      }`,
    fragmentShader: `
      uniform float time;
      varying vec2 surface;
      void main() {
        vec2 p = surface / vec2(1.28, .91);
        float theta = atan(p.y, p.x);
        float shore = 10.0 + .83*cos(3.0*theta+.5) + .61*sin(5.0*theta) + .34*cos(9.0*theta);
        float d = length(p) - shore;
        vec3 blue = mix(vec3(.025,.16,.26), vec3(.075,.33,.43), smoothstep(-25.0,30.0,surface.x-surface.y*.5));
        vec3 color = mix(vec3(.13,.58,.55), blue, smoothstep(.0,8.0,d));
        float wave = sin(surface.x*1.27 + surface.y*1.82 - time*1.45 + sin(surface.y*.62+time*.6)*1.7);
        float crossing = sin(surface.x*.78 - surface.y*1.09 + time*.62);
        color += vec3(.19,.31,.33)*smoothstep(.82,1.0,wave)*smoothstep(.2,.94,crossing)*.43;
        float foam = 1.0-smoothstep(.07,.22,abs(d-.24-.13*sin(11.0*theta-time*1.3)));
        color = mix(color, vec3(.54,.79,.73), foam*.56);
        gl_FragColor = vec4(color,1.0);
      }`,
  });
  const seaPlane = mesh(scene, new T.PlaneGeometry(220, 220), sea, 0, 0, 0);
  seaPlane.rotation.x = -Math.PI / 2;
  return uniforms;
}

function footpath(parent, coordinates) {
  const path = new T.Shape();
  for (let i = 0; i < coordinates.length; i++) {
    const [x, z] = coordinates[i];
    if (i) path.lineTo(x, -z);
    else path.moveTo(x, -z);
  }
  const strip = mesh(parent, new T.ShapeGeometry(path), sand, 0, 1.07, 0);
  strip.rotation.x = -Math.PI / 2;
  return strip;
}

function trees(scene) {
  const spots = [
    [-8,-2],[-7,-3.7],[-8.7,-.4],[-4.3,-4.7],[-2.8,-6.7],[2,-5.5],[3.6,-5.2],[5.1,-4.5],
    [6.6,-3.5],[7.7,-1.4],[9.1,-1.9],[8.7,.4],[3.4,4.6],[2.4,5.4],[-2.8,5.2],[-8.1,3.8],
  ];
  spots.forEach(([x, z], index) => {
    const height = .82 + index % 4 * .15;
    const shade = mesh(scene, new T.CircleGeometry(.54, 10), shadow, x + .19, 1.045, z + .23, 1.8, .85);
    shade.rotation.x = -Math.PI / 2;
    cylinder(scene, darkWood, x, .89 + height * .65, z, .10, .15, height * 1.3, 6);
    mesh(scene, boulder, foliage[index % 3], x, .94 + height * 1.35, z, .69, .88, .62);
    mesh(scene, boulder, foliage[(index + 1) % 3], x + .39, 1.16 + height, z + .08, .48, .54, .55);
  });
  const stones = [[-10, 3],[-10.8, 1],[8.6,-4.8],[9.1,-3.9],[11.1,1.3],[6.4,5.6],[7.8,5.0],[-4.2,7],[-5.2,6.5],[.9,-7],[-7,-6.1]];
  stones.forEach(([x,z], index) => {
    const stone = mesh(scene, boulder, rock, x, .49, z, .51 + (index % 3) * .19, .52, .63);
    stone.rotation.y = index * 1.7;
  });
}

function lighthouse(scene) {
  const tower = groupAt(scene, -2.4, 1.03, -4.8);
  cylinder(tower, rock, 0, .19, 0, 1.48, 1.64, .38, 11);
  cylinder(tower, paint, 0, 1.51, 0, .67, 1.01, 2.35, 12);
  cylinder(tower, clay, 0, 2.14, 0, .73, .78, .47, 12);
  cylinder(tower, darkWood, 0, 2.85, 0, .92, .91, .22, 12);
  cylinder(tower, light, 0, 3.25, 0, .48, .48, .63, 12);
  for (let index = 0; index < 6; index++) {
    const angle = index / 6 * Math.PI * 2;
    box(tower, darkWood, Math.sin(angle) * .51, 3.26, Math.cos(angle) * .51, .085, .79, .085);
  }
  cylinder(tower, clay, 0, 3.81, 0, .05, .88, .58, 12);
  box(tower, teal, 0, .72, .98, .42, .65, .09);
  box(tower, teal, .84, 1.54, .1, .08, .42, .25);
  const shine = new T.PointLight(0xffbd57, 13, 8, 2);
  shine.position.set(0, 3.32, .03);
  tower.add(shine);
  return new T.Vector3(-2.4, 5.8, -4.8);
}

function workshop(scene) {
  const building = groupAt(scene, -5.5, 1.0, 2.6);
  building.rotation.y = -.20;
  box(building, rock, 0, .14, 0, 4.7, .28, 3.35);
  box(building, teal, 0, 1.18, 0, 4.2, 2.05, 2.77);
  box(building, darkWood, .59, 1.04, 1.4, 1.63, 1.68, .13);
  for (let i = 0; i < 6; i++) box(building, paleWood, -.08 + i * .25, 1.04, 1.48, .19, 1.5, .045);
  box(building, paint, -1.2, 1.32, 1.45, .82, .62, .11);
  box(building, light, -1.2, 1.32, 1.514, .63, .44, .025);
  box(building, teal, -1.2, 1.33, 1.54, .055, .46, .04);
  for (const side of [-1, 1]) {
    const roof = box(building, clay, 0, 2.37, side * .72, 4.76, .16, 1.85);
    roof.rotation.x = side * .39;
    for (let i = 0; i < 16; i++) {
      const rib = box(building, darkWood, -2.28 + i * .302, 2.47, side * .72, .027, .035, 1.86);
      rib.rotation.x = side * .39;
    }
  }
  box(building, darkWood, 0, 2.73, 0, 4.72, .14, .15);
  for (const [x,z] of [[2.45,1.5],[2.95,1.78],[-2.48,1.84]]) {
    box(building, paleWood, x, .3, z, .48, .6, .48);
    box(building, darkWood, x, .36, z + .244, .5, .075, .015);
  }
  return new T.Vector3(-5.5, 4.45, 2.6);
}

function pier(scene) {
  const dock = groupAt(scene, 5.9, .69, 6.24);
  dock.rotation.y = -.40;
  for (let i = 0; i < 15; i++) {
    box(dock, i % 3 ? wood : paleWood, 0, 0, i * .27, 2.22, .20, .247);
  }
  for (const side of [-1, 1]) {
    for (const z of [.36, 1.76, 3.57]) {
      box(dock, darkWood, side * .99, -.10, z, .18, 1.15, .18);
      box(dock, paint, side * .99, .49, z, .23, .09, .23);
    }
  }
  box(dock, teal, -.71, .83, 3.42, .12, .87, .12);
  box(dock, paint, -.71, 1.17, 3.42, .75, .39, .095);
  return new T.Vector3(5.55, 2.35, 8.25);
}

function boat(scene) {
  const skiff = groupAt(scene, 9.62, .02, 7.6);
  skiff.rotation.y = .28;
  mesh(skiff, round, teal, 0, .22, 0, .74, .29, 1.27);
  mesh(skiff, round, paint, 0, .41, 0, .65, .12, 1.06);
  box(skiff, wood, 0, .49, .18, .77, .07, .18);
  cylinder(skiff, darkWood, -.08, 1.29, -.27, .035, .045, 1.7, 6);
  const sail = new T.Shape();
  sail.moveTo(0,.14);
  sail.lineTo(.71,.14);
  sail.quadraticCurveTo(.28,.68,0,1.3);
  sail.closePath();
  mesh(skiff, new T.ShapeGeometry(sail), material(0xffe6af, { side: T.DoubleSide }), -.07, .56, -.27);
  return skiff;
}

function otter(scene) {
  const swimmer = groupAt(scene, 1.9, .15, 10.15);
  swimmer.rotation.y = -.5;
  mesh(swimmer, round, fur, 0, .1, -.17, .45, .27, .79);
  mesh(swimmer, round, face, 0, .29, -.17, .33, .12, .51);
  mesh(swimmer, round, fur, .05, .03, -.97, .15, .1, .48).rotation.y = .24;
  mesh(swimmer, round, fur, 0, .29, .47, .38, .33, .34);
  mesh(swimmer, round, face, 0, .24, .7, .25, .15, .13);
  for (const side of [-1, 1]) {
    mesh(swimmer, round, fur, side * .31, .52, .46, .12, .12, .10);
    mesh(swimmer, round, eyes, side * .13, .38, .74, .038, .045, .037);
    mesh(swimmer, round, fur, side * .23, .33, .13, .12, .09, .24);
  }
  mesh(swimmer, round, eyes, 0, .29, .806, .068, .041, .043);
  mesh(swimmer, boulder, clay, 0, .39, .115, .16, .055, .145);
  return swimmer;
}

function courierLandscape(scene) {
  const walkLayer = groupAt(scene, 0, 0, 0);
  walkLayer.visible = false;
  const track = material(0xf8d992);
  const wet = material(0x408e9b, { transparent: true, opacity: .94 });
  const rockGate = material(0x606d64);
  let tidal;
  for (const { from, to, tidal: shortcut } of courierPaths) {
    const length = Math.hypot(to.x - from.x, to.z - from.z);
    const strip = box(walkLayer, shortcut ? paleWood : track, (from.x + to.x) / 2, 1.07,
      (from.z + to.z) / 2, shortcut ? 1.37 : 1.34, .12, length + .3);
    strip.rotation.y = Math.atan2(to.x - from.x, to.z - from.z);
    if (shortcut) {
      tidal = strip;
      for (const end of [from, to]) {
        cylinder(walkLayer, rockGate, end.x - .34, 1.22, end.z + .38, .105, .16, .36, 7);
        mesh(walkLayer, round, light, end.x - .34, 1.46, end.z + .38, .12, .12, .12);
      }
    }
  }
  const stations = Object.fromEntries(Object.entries(courierStops).map(([id, at]) => {
    const ring = mesh(walkLayer, new T.RingGeometry(.42, .55, 24), new T.MeshBasicMaterial({
      color: 0xd8fff0, side: T.DoubleSide, transparent: true, opacity: .88,
    }), at.x, 1.15, at.z);
    ring.rotation.x = -Math.PI / 2;
    return [id, ring];
  }));
  return {
    layer: walkLayer,
    update(low, destination) {
      tidal.material = low ? paleWood : wet;
      tidal.position.y = low ? 1.08 : 1.19;
      for (const [id, marker] of Object.entries(stations)) {
        marker.material.color.setHex(destination.includes(id) ? 0xffcb63 : 0x98c8b7);
        marker.material.opacity = destination.includes(id) ? .98 : .48;
      }
    },
  };
}

function courierCharacter(parent) {
  const animal = groupAt(parent, 0, 1.15, 0);
  mesh(animal, round, fur, 0, .44, 0, .23, .36, .22);
  mesh(animal, round, face, 0, .47, .153, .171, .25, .097);
  mesh(animal, round, fur, 0, .785, .041, .255, .23, .227);
  mesh(animal, round, face, 0, .72, .212, .15, .105, .069);
  for (const side of [-1, 1]) {
    mesh(animal, round, fur, side * .19, .94, .038, .091, .082, .067);
    mesh(animal, round, eyes, side * .104, .827, .23, .025, .030, .02);
    mesh(animal, round, fur, side * .212, .45, .12, .083, .146, .101);
  }
  mesh(animal, round, eyes, 0, .765, .278, .042, .033, .031);
  mesh(animal, round, fur, 0, .19, -.32, .086, .067, .245).rotation.x = .15;
  const feet = [-1, 1].map((side) => mesh(animal, round, eyes, side * .117, .12, .063, .087, .083, .14));
  const pack = groupAt(animal, 0, .52, -.236);
  box(pack, teal, 0, 0, 0, .34, .247, .182);
  box(pack, paint, 0, .016, -.096, .22, .064, .018);
  return { animal, feet, pack };
}

export function startHarbor(viewport, controls, onUnavailable) {
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const renderer = new T.WebGLRenderer({ antialias: true, alpha: false, powerPreference: 'low-power' });
  renderer.setPixelRatio(Math.min(devicePixelRatio || 1, 1.6));
  renderer.setClearColor(0x123f53);
  renderer.domElement.className = 'harbor-canvas';
  renderer.domElement.setAttribute('aria-hidden', 'true');

  const scene = new T.Scene();
  scene.add(new T.HemisphereLight(0xffecd0, 0x577e97, 2.05));
  const sun = new T.DirectionalLight(0xffd09d, 2.24);
  sun.position.set(-6, 14, 9);
  scene.add(sun);
  const sea = island(scene);
  const defaultTrail = footpath(scene, [[-6,1.9],[-3,2.5],[1.45,3.7],[4.8,5.65],[5.4,5.33],[1.6,2.8],[-.8,1.7],[-1.8,-3.9],[-2.69,-3.9],[-1.9,1.5],[-4,1.1]]);
  trees(scene);
  const landmarks = { dock: pier(scene), shipyard: workshop(scene), lighthouse: lighthouse(scene) };
  const skiff = boat(scene);
  const mooring = skiff.position.clone();
  const swimmer = otter(scene);
  const courier = courierLandscape(scene);
  const character = courierCharacter(courier.layer);
  const walkingCamera = new T.PerspectiveCamera(45, 1, .1, 90);
  const stopLabels = [...viewport.querySelectorAll('[data-stop]')];
  const rig = new HarborCamera();
  const chart = new T.OrthographicCamera(-19, 19, 15.5, -15.5, .1, 100);
  chart.position.set(0, 40, 0);
  chart.up.set(0, 0, -1);
  chart.lookAt(0, 0, 0);
  const projected = new T.Vector3();
  const pins = [...viewport.querySelectorAll('[data-harbor-pin]')].map((element) => [element, landmarks[element.dataset.harborPin]]);
  let width = 1;
  let height = 1;
  let frame = 0;
  let visible = true;
  let last = 0;
  let pointer;
  let disposed = false;
  let sailing = false;
  let walking = false;
  let walkFacing = 0;
  let lastWalkPosition;
  let movingCharacter = false;

  function request() {
    if (!disposed && !frame && visible && !document.hidden) frame = requestAnimationFrame(draw);
  }

  function draw(time) {
    frame = 0;
    if (last && !reduced.matches && time - last < 30) {
      request();
      return;
    }
    const dt = Math.min(.05, (time - last) / 1000);
    last = time;
    const moving = rig.update(dt, reduced.matches);
    const seconds = reduced.matches ? 0 : time / 1000;
    sea.time.value = seconds;
    skiff.position.y = .04 + .12 * Math.sin(seconds * 2);
    skiff.rotation.z = .036 * Math.sin(seconds * 1.6);
    swimmer.position.y = .15 + .06 * Math.sin(seconds * 1.75);
    swimmer.rotation.z = .04 * Math.sin(seconds * 2.2);
    if (walking) {
      character.animal.rotation.y = walkFacing;
      character.animal.position.y = 1.15 + (movingCharacter && !reduced.matches ? .046 * Math.abs(Math.sin(seconds * 15)) : 0);
      character.feet.forEach((foot, index) => {
        foot.position.z = .063 + (movingCharacter && !reduced.matches ? Math.sin(seconds * 16 + index * Math.PI) * .12 : 0);
      });
      walkingCamera.updateMatrixWorld();
      for (const label of stopLabels) {
        const at = courierStops[label.dataset.stop];
        projected.set(at.x, 2.28, at.z).project(walkingCamera);
        label.style.left = (projected.x * .5 + .5) * width + 'px';
        label.style.top = (projected.y * -.5 + .5) * height + 'px';
        label.hidden = projected.z < -1 || projected.z > 1 || Math.abs(projected.x) > .88 || Math.abs(projected.y) > .86;
      }
    }
    renderer.render(scene, walking ? walkingCamera : sailing ? chart : rig.camera);
    if (!sailing && !walking) {
      for (const [label, position] of pins) {
        projected.copy(position).project(rig.camera);
        label.style.left = (projected.x * .5 + .5) * width + 'px';
        label.style.top = (projected.y * -.5 + .5) * height + 'px';
        label.hidden = projected.z < -1 || projected.z > 1 || Math.abs(projected.x) > .92 || Math.abs(projected.y) > .91;
      }
    }
    if (!reduced.matches || moving) request();
  }

  function resize() {
    width = Math.max(1, viewport.clientWidth);
    height = Math.max(1, viewport.clientHeight);
    rig.resize(width, height);
    const scale = sailingScale(width, height);
    chart.left = -width / (2 * scale);
    chart.right = -chart.left;
    chart.top = height / (2 * scale);
    chart.bottom = -chart.top;
    chart.updateProjectionMatrix();
    walkingCamera.aspect = width / height;
    walkingCamera.fov = width / height < 1.2 ? 54 : 43;
    walkingCamera.updateProjectionMatrix();
    renderer.setSize(width, height, false);
    request();
  }

  viewport.prepend(renderer.domElement);
  resize();
  try {
    draw(performance.now());
  } catch (error) {
    disposed = true;
    renderer.domElement.remove();
    renderer.dispose();
    throw error;
  }
  const sizes = new ResizeObserver(resize);
  sizes.observe(viewport);
  const onscreen = new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting;
    if (visible) request();
    else {
      cancelAnimationFrame(frame);
      frame = 0;
    }
  });
  onscreen.observe(viewport);
  const canvas = renderer.domElement;
  canvas.addEventListener('pointerdown', (event) => {
    if (!event.isPrimary || event.button !== 0) return;
    pointer = { id: event.pointerId, x: event.clientX, y: event.clientY };
    canvas.setPointerCapture(event.pointerId);
    canvas.classList.add('is-dragging');
  });
  canvas.addEventListener('pointermove', (event) => {
    if (pointer?.id !== event.pointerId) return;
    rig.rotate((pointer.x - event.clientX) * .009, (event.clientY - pointer.y) * .006);
    pointer = { id: event.pointerId, x: event.clientX, y: event.clientY };
    request();
  });
  canvas.addEventListener('lostpointercapture', () => {
    pointer = null;
    canvas.classList.remove('is-dragging');
  });
  canvas.addEventListener('wheel', (event) => {
    if (!event.altKey) return;
    event.preventDefault();
    rig.zoom(Math.exp(event.deltaY * .0014));
    request();
  }, { passive: false });
  controls.addEventListener('click', (event) => {
    const action = event.target.closest('[data-harbor-view-action]')?.dataset.harborViewAction;
    if (!action) return;
    if (action === 'home') rig.reset(reduced.matches);
    else rig.rotate(action === 'left' ? -.42 : .42);
    request();
  });
  canvas.addEventListener('webglcontextlost', () => {
    disposed = true;
    cancelAnimationFrame(frame);
    sizes.disconnect();
    onscreen.disconnect();
    canvas.remove();
    controls.hidden = true;
    for (const [label] of pins) {
      label.removeAttribute('style');
      label.hidden = false;
    }
    onUnavailable();
  }, { once: true });
  document.addEventListener('visibilitychange', request);
  reduced.addEventListener('change', request);
  controls.hidden = false;
  return {
    setWalking(active) {
      walking = active;
      courier.layer.visible = active;
      defaultTrail.visible = !active;
      if (active) lastWalkPosition = null;
      request();
    },
    updateWalk(state, low, destination) {
      const { x, z } = state;
      movingCharacter = Boolean(lastWalkPosition && (x !== lastWalkPosition.x || z !== lastWalkPosition.z));
      lastWalkPosition = { x, z };
      character.animal.position.x = x;
      character.animal.position.z = z;
      walkFacing = state.facing;
      character.pack.visible = state.deliveries.length < state.task.destinations.length;
      walkingCamera.position.set(x, 7.8, z + 8.5);
      walkingCamera.lookAt(x, .85, z - .55);
      courier.update(low, destination);
      for (const label of stopLabels) label.classList.toggle('is-destination', destination.includes(label.dataset.stop));
      request();
    },
    setSailing(active) {
      sailing = active;
      if (!active) {
        skiff.position.copy(mooring);
        skiff.rotation.y = .28;
      }
      request();
    },
    moveBoat(place, direction) {
      skiff.position.x = place.x;
      skiff.position.z = place.z;
      if (direction) skiff.rotation.y = Math.atan2(direction.x - place.x, direction.z - place.z);
      request();
    },
  };
}
