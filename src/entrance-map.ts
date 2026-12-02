import { Mesh, MeshStandardMaterial, Object3D, Source } from 'three';

export function addOnePieceToEntranceMap(landscape: Object3D) {
  const panel = landscape.getObjectByName('Plan_du_domaine_·_impression');
  if (!(panel instanceof Mesh) || !(panel.material instanceof MeshStandardMaterial)) return;
  const print = panel.material.map;
  const original = print?.image as ImageBitmap | undefined;
  if (!print || !original?.width || !original.height) return;

  const canvas = document.createElement('canvas');
  canvas.width = original.width;
  canvas.height = original.height;
  const ctx = canvas.getContext('2d')!;
  // Coordinates use the map's 2:1 layout. Keep the original cartography and UVs.
  ctx.scale(canvas.width / 800, canvas.height / 400);
  ctx.drawImage(original, 0, 0, 800, 400);

  ctx.lineWidth = 9;
  ctx.lineCap = 'round';
  ctx.strokeStyle = '#d9ac73';
  ctx.beginPath();
  ctx.moveTo(414, 206);
  ctx.bezierCurveTo(450, 218, 470, 250, 457, 289);
  ctx.stroke();

  ctx.lineWidth = 2;
  ctx.strokeStyle = '#6e5946';
  ctx.fillStyle = '#c9ab83';
  ctx.beginPath();
  ctx.ellipse(452, 311, 35, 29, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  ctx.strokeStyle = '#9b7a56';
  ctx.beginPath();
  ctx.ellipse(452, 311, 29, 23, 0, 0, Math.PI * 2);
  ctx.stroke();

  // A small stepped plinth represents the statue at the center of the plaza.
  ctx.fillStyle = '#6e5946';
  ctx.fillRect(442, 317, 20, 4);
  ctx.fillRect(446, 313, 12, 4);
  ctx.fillRect(449, 302, 6, 11);

  // Move the existing footer down to make room for the seventh legend item.
  ctx.fillStyle = '#193730';
  ctx.fillRect(547, 316, 219, 66);
  ctx.drawImage(original, original.width * 547 / 800, original.height * 320 / 400,
    original.width * 219 / 800, original.height * 45 / 400, 547, 344, 219, 45);

  function marker(x: number, y: number) {
    ctx.beginPath();
    ctx.arc(x, y, 10, 0, Math.PI * 2);
    ctx.fillStyle = '#284638';
    ctx.fill();
    ctx.lineWidth = 1.4;
    ctx.strokeStyle = '#ddc98e';
    ctx.stroke();
    ctx.fillStyle = '#f7eac5';
    ctx.font = 'bold 12px system-ui';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('7', x, y);
  }

  marker(427, 323);
  marker(560, 327);
  ctx.font = '16px system-ui';
  ctx.textAlign = 'left';
  ctx.fillText('Zone One Piece', 580, 327);

  const revised = print.clone();
  revised.source = new Source(canvas);
  revised.needsUpdate = true;
  panel.material = panel.material.clone();
  panel.material.map = revised;
}
