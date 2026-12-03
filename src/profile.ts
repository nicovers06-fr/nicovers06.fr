import { natureAudioPreference } from './nature-audio';
import { createSelectionHighlight } from './selection-highlight';
import { BufferGeometry, CanvasTexture, DoubleSide, Float32BufferAttribute, Group, Mesh, MeshBasicMaterial, SRGBColorSpace, Vector2, Vector3 } from 'three';

export const profile = document.querySelector<HTMLDetailsElement>('#profile')!;

const audioToggle = profile.querySelector<HTMLButtonElement>('#nature-audio-toggle')!;
const audioToggleLabel = audioToggle.querySelector('span')!;
const audioToggleIcon = audioToggle.querySelector('path')!;
const speakerOutline = 'M11 5 6 9H3v6h3l5 4Z';
const muteIcon = speakerOutline + ' M16 9l6 6m0-6-6 6';
const unmuteIcon = speakerOutline + ' M15 9a4 4 0 0 1 0 6m3-9a8 8 0 0 1 0 12';

function audioActionIcon() {
  return natureAudioPreference.enabled ? muteIcon : unmuteIcon;
}

function updateAudioToggle() {
  audioToggleLabel.textContent = natureAudioPreference.label;
  audioToggleIcon.setAttribute('d', audioActionIcon());
  audioToggle.dataset.enabled = String(natureAudioPreference.enabled);
}
audioToggle.addEventListener('click', natureAudioPreference.toggle);
natureAudioPreference.onChange(updateAudioToggle);
updateAudioToggle();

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
  const links = [...profile.querySelectorAll<HTMLAnchorElement>('.profile-links a')].map(link => ({
    icon: new Path2D(link.querySelector('path')!.getAttribute('d')!),
    url: new URL(link.href),
  }));

  const linkTop = 492;
  const rowHeight = 48;

  function draw() {
    ctx.fillStyle = '#67432e';
    ctx.fillRect(0, 0, 1024, 704);
    ctx.fillStyle = '#f3e7c9';
    ctx.fillRect(26, 26, 972, 652);
    ctx.fillStyle = '#24392e';
    const photoWidth = photo.complete && photo.naturalWidth
      ? Math.min(146, 146 * photo.naturalWidth / photo.naturalHeight)
      : 0;
    if (photoWidth) {
      ctx.drawImage(photo, 76, 80, photoWidth, photoWidth * photo.naturalHeight / photo.naturalWidth);
    }
    ctx.font = 'bold 61px system-ui';
    const titleX = photoWidth ? 110 + photoWidth : 76;
    ctx.fillText(name, titleX, 143, 946 - titleX);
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
    links.forEach(({ icon, url }, i) => {
      const row = linkTop + i * rowHeight;
      const baseline = row + 34;
      ctx.fillStyle = '#e5d7b6';
      ctx.fillRect(60, row, 904, rowHeight - 4);
      ctx.fillStyle = '#24392e';
      ctx.save();
      ctx.translate(76, baseline - 26);
      ctx.scale(28 / 24, 28 / 24);
      ctx.fill(icon);
      ctx.restore();
      ctx.fillText(url.host + url.pathname, 120, baseline, 826);
    });
    const buttonTop = linkTop + links.length * rowHeight;
    ctx.fillStyle = natureAudioPreference.enabled ? '#385448' : '#e5d7b6';
    ctx.fillRect(60, buttonTop, 904, rowHeight - 4);
    ctx.fillStyle = natureAudioPreference.enabled ? '#fff4da' : '#24392e';
    ctx.save();
    ctx.translate(76, buttonTop + 8);
    ctx.scale(28 / 24, 28 / 24);
    ctx.strokeStyle = ctx.fillStyle;
    ctx.lineWidth = 2;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.stroke(new Path2D(audioActionIcon()));
    ctx.restore();
    ctx.fillText(natureAudioPreference.label, 120, buttonTop + 34, 826);
    texture.needsUpdate = true;
  }
  photo.addEventListener('load', draw);
  natureAudioPreference.onChange(draw);
  draw();

  const face = panel([
    -.96, .76, .01, .96, .76, .01, .96, 2.08, .01, -.96, 2.08, .01,
  ], [0, 1, 2, 0, 2, 3], new MeshBasicMaterial({ map: texture }), [0, 0, 1, 0, 1, 1, 0, 1]);
  sign.add(face);
  sign.add(panel([
    -.96, .76, 0, .96, .76, 0, .96, 2.08, 0, -.96, 2.08, 0,
  ], [2, 1, 0, 3, 2, 0], timber));
  landscape.add(sign);
  const hover = createSelectionHighlight(face, canvas);
  return {
    face,
    actionAt({ x, y }: Vector2) {
      const px = x * canvas.width;
      const py = (1 - y) * canvas.height;
      const row = Math.floor((py - linkTop) / rowHeight);
      if (px < 60 || px > 964 || py - (linkTop + row * rowHeight) >= rowHeight - 4) return;
      if (row === links.length) return { index: row, activate: natureAudioPreference.toggle };
      const link = links[row];
      if (link) return {
        index: row,
        activate: () => window.open(link.url.href, '_blank', 'noopener,noreferrer'),
      };
    },
    highlight(index?: number) {
      hover(index === undefined ? undefined : {
        x: 60, y: linkTop + index * rowHeight, width: 904, height: rowHeight - 4,
      });
    },
  };
}
