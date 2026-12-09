// Camera interpolation and spherical placement adapted from xiaodao-island/src/island/camera.ts.
// Copyright (c) 2026 xiaowuzicode (小岛AI). MIT. See public/assets/harbor-licenses.txt.
import { MathUtils, PerspectiveCamera, Vector3 } from 'three';

export class HarborCamera {
  camera = new PerspectiveCamera(37, 1, .15, 160);
  #current = {};
  #target = {};
  #look = new Vector3();

  constructor() {
    this.reset(true);
  }

  reset(immediate = false) {
    this.#target = { azimuth: .57, tilt: .68, distance: 40 };
    if (immediate) this.#current = { ...this.#target };
  }

  resize(width, height) {
    this.camera.aspect = width / height;
    const reference = Math.tan(MathUtils.degToRad(37 / 2)) * 1.18;
    this.camera.fov = Math.max(37, MathUtils.radToDeg(2 * Math.atan(reference / this.camera.aspect)));
    this.#look.set(0, .1, 0);
    this.camera.updateProjectionMatrix();
  }

  rotate(horizontal, vertical = 0) {
    this.#target.azimuth += horizontal;
    this.#target.tilt = MathUtils.clamp(this.#target.tilt + vertical, .44, 1.12);
  }

  zoom(factor) {
    this.#target.distance = MathUtils.clamp(this.#target.distance * factor, 30, 58);
  }

  update(seconds, immediate) {
    const blend = immediate ? 1 : 1 - Math.exp(-12 * seconds);
    const cur = this.#current;
    const target = this.#target;
    const angle = target.azimuth - cur.azimuth;
    const shortest = Math.atan2(Math.sin(angle), Math.cos(angle));
    cur.azimuth += shortest * blend;
    cur.tilt += (target.tilt - cur.tilt) * blend;
    cur.distance += (target.distance - cur.distance) * blend;
    const horizontal = Math.cos(cur.tilt) * cur.distance;
    this.camera.position.set(this.#look.x + horizontal * Math.sin(cur.azimuth),
      this.#look.y + cur.distance * Math.sin(cur.tilt),
      this.#look.z + horizontal * Math.cos(cur.azimuth));
    this.camera.lookAt(this.#look);
    this.camera.updateMatrixWorld();
    return Math.abs(shortest) > .001 || Math.abs(target.tilt - cur.tilt) > .001 ||
      Math.abs(target.distance - cur.distance) > .01;
  }
}
