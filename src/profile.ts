import { BufferGeometry, CanvasTexture, DoubleSide, Float32BufferAttribute, Group, Mesh, MeshBasicMaterial, SRGBColorSpace, Vector3 } from 'three';

export const profile = document.querySelector<HTMLDetailsElement>('#profile')!;

profile.addEventListener('toggle', () => {
  if (profile.open && document.pointerLockElement) document.exitPointerLock();
});

function panel(points: number[], indices: number[], material: MeshBasicMaterial, uv?: number[]) {
  const geometry = new BufferGeometry();
  geometry.setAttribute('position', new Float32BufferAttribute(points, 3));
  if (uv) geometry.setAttribute('uv', new Float32BufferAttribute(uv, 2));
  geometry.setIndex(indices);
  return new Mesh(geometry, material);
}

export function mountProfileSign(landscape: Group, spawn: Vector3) {
  const bench = landscape.getObjectByName('Banc_·_face_au_parvis');
  if (!bench) return;

  const towardBench = bench.position.clone().sub(spawn).setY(0).normalize();
  const left = new Vector3(towardBench.z, 0, -towardBench.x);
  const sign = new Group();
  sign.name = 'Pancarte de présentation';
  sign.position.copy(bench.position).addScaledVector(left, 1.95).addScaledVector(towardBench, -.45);
  sign.position.y = spawn.y - .06;
  sign.lookAt(spawn.x, sign.position.y, spawn.z);

  const timber = new MeshBasicMaterial({ color: '#67432e', side: DoubleSide });
  for (const x of [-.67, .67]) {
    sign.add(panel([
      x - .07, 0, -.10, x + .08, 0, -.10,
      x + .06, 1.72, -.10, x - .06, 1.78, -.10,
    ], [0, 1, 2, 0, 2, 3], timber));
  }
  const canvas = document.createElement('canvas');
  canvas.width = 1024;
  canvas.height = 704;
  const ctx = canvas.getContext('2d')!;
  const texture = new CanvasTexture(canvas);
  texture.colorSpace = SRGBColorSpace;
  const photo = profile.querySelector<HTMLImageElement>('#profile-photo')!;
  const name = profile.querySelector('#profile-name')!.textContent!;
  const fullName = profile.querySelector('#profile-full-name')!.textContent!;
  const bio = profile.querySelector('#profile-bio')!.textContent!;
  const links = [...profile.querySelectorAll<HTMLAnchorElement>('.profile-links a')];

  function draw() {
    ctx.fillStyle = '#67432e';
    ctx.fillRect(0, 0, 1024, 704);
    ctx.fillStyle = '#f3e7c9';
    ctx.fillRect(26, 26, 972, 652);
    ctx.fillStyle = '#24392e';
    const portrait = photo.complete && photo.naturalWidth;
    if (portrait) {
      const size = Math.min(photo.naturalWidth, photo.naturalHeight);
      ctx.drawImage(photo, (photo.naturalWidth - size) / 2, (photo.naturalHeight - size) / 2,
        size, size, 76, 80, 146, 146);
    }
    ctx.font = 'bold 61px system-ui';
    const titleX = portrait ? 256 : 76;
    ctx.fillText(name, titleX, 143, portrait ? 690 : 870);
    ctx.fillStyle = '#515d4f';
    ctx.font = '38px system-ui';
    ctx.fillText(fullName, titleX, 200);
    ctx.fillStyle = '#24392e';

    ctx.font = '36px system-ui';
    let line = '';
    let y = 282;
    for (const word of bio.trim().split(/\s+/)) {
      const next = line ? line + ' ' + word : word;
      if (line && ctx.measureText(next).width > 870) {
        ctx.fillText(line, 76, y);
        y += 46;
        line = word;
      } else {
        line = next;
      }
    }
    ctx.fillText(line, 76, y);
    ctx.font = 'bold 30px system-ui';
    links.forEach((link, i) => {
      const url = new URL(link.href);
      ctx.fillText(link.textContent + ' · ' + url.host + url.pathname, 76, 526 + i * 48, 870);
    });
    texture.needsUpdate = true;
  }
  photo.addEventListener('load', draw);
  draw();

  sign.add(panel([
    -.96, .76, .01, .96, .76, .01, .96, 2.08, .01, -.96, 2.08, .01,
  ], [0, 1, 2, 0, 2, 3], new MeshBasicMaterial({ map: texture }), [0, 0, 1, 0, 1, 1, 0, 1]));
  sign.add(panel([
    -.96, .76, 0, .96, .76, 0, .96, 2.08, 0, -.96, 2.08, 0,
  ], [2, 1, 0, 3, 2, 0], timber));
  landscape.add(sign);
}
