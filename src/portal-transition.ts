import { Color, Mesh, Object3D, PlaneGeometry, ShaderMaterial, Vector4 } from 'three';

export function mountPortalTransition(
  scene: Object3D,
  playCue: (onEnded: () => void) => (() => void) | undefined,
) {
  const panel = document.querySelector<HTMLElement>('#portal-transition')!;
  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
  const viewport = new Vector4();
  const material = new ShaderMaterial({
    transparent: true,
    depthTest: false,
    depthWrite: false,
    toneMapped: false,
    uniforms: {
      progress: { value: 0 },
      time: { value: 0 },
      aspect: { value: 1 },
      tint: { value: new Color() },
    },
    vertexShader: `
      varying vec2 screenPoint;
      void main() {
        screenPoint = position.xy;
        gl_Position = vec4(position.xy, 0.0, 1.0);
      }`,
    fragmentShader: `
      varying vec2 screenPoint;
      uniform float progress;
      uniform float time;
      uniform float aspect;
      uniform vec3 tint;

      float noise(float cell) {
        return fract(sin(cell * 127.1) * 43758.5453);
      }

      void main() {
        vec2 point = screenPoint * vec2(aspect, 1.0);
        float radius = length(point);
        float angle = atan(point.y, point.x + 0.00001);
        float depth = 1.0 / (radius + 0.21);

        float ribs = depth * 2.8 + time * 2.3 + 0.17 * sin(angle * 7.0 + depth);
        float ribbon = pow(0.5 + 0.5 * cos(ribs * 6.283), 11.0);
        float mist = 0.5 + 0.5 * sin(angle * 5.0 + depth * 2.1 - time * 1.4);
        float lane = (angle / 6.283 + 0.5) * 96.0;
        float seed = noise(floor(lane));
        float travel = fract(depth * (0.6 + seed * 0.5) + time * (0.7 + seed) + seed * 13.0);
        float streak = smoothstep(0.41, 0.49, 0.5 - abs(fract(lane) - 0.5))
          * smoothstep(0.59, 0.84, travel) * (1.0 - smoothstep(0.89, 1.0, travel));

        float core = exp(-radius * 10.0);
        vec3 color = vec3(0.009, 0.010, 0.028)
          + tint * (0.018 + mist * 0.052 + ribbon * 0.22 + streak * seed * 0.55 + core * 0.62);
        color += vec3(0.72, 0.83, 1.0) * (streak * 0.19 + core * 0.48);

        float edge = progress * (length(vec2(aspect, 1.0)) + 0.18);
        float alpha = (1.0 - smoothstep(edge - 0.14, edge, radius)) * smoothstep(0.0, 0.16, progress);
        float rim = (1.0 - smoothstep(0.0, 0.13, abs(radius - edge))) * (1.0 - progress);
        gl_FragColor = vec4(color + tint * rim * 0.45, alpha);
        #include <colorspace_fragment>
      }`,
  });
  const cover = new Mesh(new PlaneGeometry(2, 2), material);
  cover.name = 'Traversée du portail';
  cover.frustumCulled = false;
  cover.renderOrder = Number.MAX_SAFE_INTEGER;
  cover.visible = false;
  cover.onBeforeRender = renderer => {
    renderer.getCurrentViewport(viewport);
    material.uniforms.aspect.value = viewport.z / Math.max(viewport.w, 1);
    material.uniformsNeedUpdate = true;
  };
  scene.add(cover);

  let started: number | undefined;
  let navigationTimer: number | undefined;
  let stopCue: (() => void) | undefined;

  function update() {
    if (started === undefined) return false;
    const age = performance.now() - started;
    const fraction = Math.min(age / 580, 1);
    material.uniforms.progress.value = reducedMotion.matches ? 1 : 1 - (1 - fraction) ** 2;
    material.uniforms.time.value = reducedMotion.matches ? 0 : age / 1000;
    return true;
  }

  function begin(url: string, tint: number) {
    if (started !== undefined) return;
    started = performance.now();
    material.uniforms.tint.value.set(tint);
    panel.hidden = false;
    cover.visible = true;
    if (document.pointerLockElement) document.exitPointerLock();
    update();
    const navigate = () => {
      window.clearTimeout(navigationTimer);
      stopCue?.();
      stopCue = undefined;
      window.location.assign(url);
    };
    stopCue = playCue(() => {
      stopCue = undefined;
      navigate();
    });
    // Preserve navigation if audio is unavailable or interrupted.
    navigationTimer = window.setTimeout(navigate, stopCue ? 1600 : 1200);
  }

  window.addEventListener('pageshow', event => {
    if (!event.persisted) return;
    window.clearTimeout(navigationTimer);
    stopCue?.();
    stopCue = undefined;
    started = undefined;
    panel.hidden = true;
    cover.visible = false;
  });

  return { begin, update };
}
