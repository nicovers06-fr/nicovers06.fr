import {
  Box3, CanvasTexture, Color, DoubleSide, Float32BufferAttribute, Group, Matrix4, Mesh,
  Object3D, ShaderMaterial, UniformsLib, UniformsUtils, Vector3, Vector4,
} from 'three';

function extendRiver(river: Object3D) {
  river.updateWorldMatrix(true, true);
  river.traverse(object => {
    if (!(object instanceof Mesh)) return;
    const geometry = object.geometry.clone();
    const source = geometry.getAttribute('position');
    const inverse = new Matrix4().copy(object.matrixWorld).invert();
    const point = new Vector3();
    const vertices: number[] = [];
    for (let i = 0; i < source.count; i++) {
      point.fromBufferAttribute(source, i).applyMatrix4(object.matrixWorld);
      if (point.z > 20.95) point.z = 29;
      if (point.z < -31.95) point.z = -46;
      vertices.push(...point.applyMatrix4(inverse).toArray());
    }
    geometry.setAttribute('position', new Float32BufferAttribute(vertices, 3));
    geometry.computeBoundingBox();
    geometry.computeBoundingSphere();
    object.geometry = geometry;
  });
}

const contactObjects = /^(Affleurements|Passerelle_·_culées|Amont_·_falaise|Vallée_·_relief)/u;

function foamMask(landscape: Group, river: Box3) {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 2048;
  const ctx = canvas.getContext('2d')!;
  const width = river.max.x - river.min.x;
  const length = river.max.z - river.min.z;
  const level = river.min.y;
  ctx.fillStyle = '#000';
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.lineCap = 'round';
  ctx.beginPath();

  const bounds = new Box3();
  const vertices = [new Vector3(), new Vector3(), new Vector3()];
  const intersection = new Vector3();
  for (const object of landscape.children) {
    if (!contactObjects.test(object.name)) continue;
    object.traverse(mesh => {
      if (!(mesh instanceof Mesh)) return;
      bounds.setFromObject(mesh);
      if (bounds.min.y > level || bounds.max.y < level || !bounds.intersectsBox(river)) return;
      const position = mesh.geometry.getAttribute('position');
      const indices = mesh.geometry.index;
      const count = indices?.count ?? position.count;
      for (let i = 0; i + 2 < count; i += 3) {
        for (let j = 0; j < 3; j++) {
          vertices[j].fromBufferAttribute(position, indices ? indices.getX(i + j) : i + j).applyMatrix4(mesh.matrixWorld);
        }
        let first = true;
        for (let j = 0; j < 3; j++) {
          const a = vertices[j];
          const b = vertices[(j + 1) % 3];
          if ((a.y < level) === (b.y < level)) continue;
          intersection.lerpVectors(a, b, (level - a.y) / (b.y - a.y));
          const x = (intersection.x - river.min.x) / width * canvas.width;
          const y = (river.max.z - intersection.z) / length * canvas.height;
          if (first) ctx.moveTo(x, y);
          else ctx.lineTo(x, y);
          first = false;
        }
      }
    });
  }
  for (const [width, color] of [[22, '#252525'], [13, '#696969'], [6, '#ededed']] as const) {
    ctx.strokeStyle = color;
    ctx.lineWidth = width;
    ctx.stroke();
  }
  // Encode the lateral deflection in the green channel of the foam texture.
  // A wider, softer copy gives the water room to split before reaching the rock.
  const softened = document.createElement('canvas');
  softened.width = canvas.width;
  softened.height = canvas.height;
  const soft = softened.getContext('2d')!;
  soft.fillStyle = '#000';
  soft.fillRect(0, 0, canvas.width, canvas.height);
  soft.filter = 'blur(10px)';
  soft.drawImage(canvas, 0, 0);

  const { width: columns, height: rows } = canvas;
  const blurred = soft.getImageData(0, 0, columns, rows).data;
  const mask = ctx.getImageData(0, 0, columns, rows);
  for (let y = 0; y < rows; y++) {
    for (let x = 0; x < columns; x++) {
      const row = y * columns;
      const left = blurred[(row + Math.max(0, x - 6)) * 4];
      const right = blurred[(row + Math.min(columns - 1, x + 6)) * 4];
      mask.data[(row + x) * 4 + 1] = 128 + (right - left) * 2.4;
    }
  }
  ctx.putImageData(mask, 0, 0);
  return new CanvasTexture(canvas);
}

export function mountRiver(landscape: Group) {
  const river = landscape.getObjectByName('Eau_·_surface_plane_pour_shader');
  if (!river) return;
  extendRiver(river);
  landscape.updateMatrixWorld(true);
  const bounds = new Box3().setFromObject(river, true);
  const uniforms = {
    ...UniformsUtils.clone(UniformsLib.fog),
    time: { value: 0 },
    contact: { value: foamMask(landscape, bounds) },
    area: { value: new Vector4(bounds.min.x, bounds.min.z, bounds.max.x - bounds.min.x, bounds.max.z - bounds.min.z) },
    deepWater: { value: new Color('#176a80') },
    brightWater: { value: new Color('#459ea8') },
    foamColor: { value: new Color('#d0eeee') },
  };

  const material = new ShaderMaterial({
    uniforms,
    fog: true,
    side: DoubleSide,
    vertexShader: `
      varying vec2 riverPoint;
      #include <fog_pars_vertex>
      void main() {
        riverPoint = (modelMatrix * vec4(position, 1.0)).xz;
        vec4 mvPosition = modelViewMatrix * vec4(position, 1.0);
        gl_Position = projectionMatrix * mvPosition;
        #include <fog_vertex>
      }`,
    fragmentShader: `
      varying vec2 riverPoint;
      uniform float time;
      uniform sampler2D contact;
      uniform vec4 area;
      uniform vec3 deepWater;
      uniform vec3 brightWater;
      uniform vec3 foamColor;
      #include <fog_pars_fragment>

      void main() {
        vec2 uv = (riverPoint - area.xy) / area.zw;
        float z = riverPoint.y + time * 1.15;
        float ribbon = sin(riverPoint.x * 5.2 + sin(z * 1.2) * 0.9 + z * 0.54);
        float ripples = sin(z * 5.1 + riverPoint.x * 2.1 + ribbon * 0.9);
        float shimmer = smoothstep(0.65, 0.98, ribbon * 0.55 + ripples * 0.45);
        vec3 water = mix(deepWater, brightWater, 0.28 + ribbon * 0.16 + ripples * 0.08 + shimmer * 0.24);
        // Advect bright streaks toward decreasing Z. The patterns are narrow
        // across the river and stretched along the direction of travel.
        vec2 obstacle = texture2D(contact, uv).rg;
        float flowX = riverPoint.x + (obstacle.g - 128.0 / 255.0) * 1.18;
        float flowZ = riverPoint.y + time * 2.7;
        float lane = flowX * 8.5 + 0.45 * sin(flowZ * 0.58);
        float thread = smoothstep(0.78, 0.97, sin(lane));
        float packet = sin(flowZ * 1.15 + flowX * 7.7)
          + 0.44 * sin(flowZ * 2.15 - flowX * 4.2);
        float streak = thread * smoothstep(0.26, 1.20, packet);
        water = mix(water, foamColor, 0.43 * streak);

        float shore = obstacle.r;
        float broken = smoothstep(-0.45, 0.38, ripples * 0.65 + ribbon * 0.35);
        gl_FragColor = vec4(mix(water, foamColor, shore * (0.25 + 0.67 * broken)), 1.0);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
        #include <fog_fragment>
      }`,
  });
  river.traverse(object => {
    if (object instanceof Mesh) object.material = material;
  });
  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
  return (elapsed: number) => {
    uniforms.time.value = reducedMotion.matches ? 0 : elapsed % 2048;
  };
}
