import { Mesh, Object3D } from 'three';

export function mountGolfFlags(landscape: Object3D) {
  const time = { value: 0 };
  const motion = window.matchMedia('(prefers-reduced-motion: reduce)');

  for (const [index, id] of ['01', '02', '03'].entries()) {
    const flag = landscape.getObjectByName(`Drapeau_·_trou_${id}`);
    flag?.traverse(object => {
      if (!(object instanceof Mesh) || Array.isArray(object.material)
        || object.material.name !== 'Fanion carmin') return;

      object.geometry.computeBoundingBox();
      const bounds = object.geometry.boundingBox;
      if (!bounds || bounds.isEmpty()) return;
      const span = bounds.max.x - bounds.min.x;
      if (span <= 0) return;

      const cloth = object.material.clone();
      cloth.onBeforeCompile = (shader: { uniforms: Record<string, { value: number }>; vertexShader: string }) => {
        shader.uniforms.flagTime = time;
        shader.uniforms.flagSpan = { value: span };
        shader.uniforms.flagAttachX = { value: bounds.min.x };
        shader.uniforms.flagPhase = { value: index * 1.7 };
        shader.vertexShader = shader.vertexShader
          .replace('#include <common>', `
            #include <common>
            uniform float flagTime;
            uniform float flagSpan;
            uniform float flagAttachX;
            uniform float flagPhase;
          `)
          .replace('#include <begin_vertex>', `
            #include <begin_vertex>
            float along = clamp((position.x - flagAttachX) / flagSpan, 0.0, 1.0);
            float loose = along * along;
            float wave = along * 8.0 - flagTime * 4.2 + flagPhase;
            float gust = 0.74 + 0.26 * sin(flagTime * 1.4 + flagPhase);
            transformed.z += flagSpan * loose * gust * (0.15 * sin(wave) + 0.045 * sin(wave * 1.8));
            transformed.y += flagSpan * loose * 0.045 * sin(wave - 0.8);
          `);
      };
      object.material = cloth;
    });
  }

  return (elapsed: number) => { time.value = motion.matches ? 0 : elapsed; };
}
