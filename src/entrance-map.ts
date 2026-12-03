import { Mesh, MeshStandardMaterial, Object3D, Source } from 'three';

export function updateEntranceMap(landscape: Object3D) {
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

  ctx.beginPath();
  ctx.moveTo(478, 317);
  ctx.bezierCurveTo(502, 326, 496, 348, 481, 358);
  ctx.stroke();

  function plaza(x: number, y: number, width: number, height: number, color: string) {
    ctx.lineWidth = 2;
    ctx.strokeStyle = '#6e5946';
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.ellipse(x, y, width, height, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.strokeStyle = '#9b7a56';
    ctx.beginPath();
    ctx.ellipse(x, y, width - 5, height - 4, 0, 0, Math.PI * 2);
    ctx.stroke();

    ctx.fillStyle = '#6e5946';
    ctx.fillRect(x - 9, y + 5, 18, 4);
    ctx.fillRect(x - 5, y + 1, 10, 4);
    ctx.fillRect(x - 2, y - 8, 4, 9);
  }
  plaza(452, 311, 35, 29, '#c9ab83');
  plaza(466, 365, 27, 21, '#bda39c');

  function marker(x: number, y: number, number: number, legend = false) {
    ctx.beginPath();
    ctx.arc(x, y, legend ? 10 : 9, 0, Math.PI * 2);
    ctx.fillStyle = legend ? '#385a49' : '#284638';
    ctx.fill();
    ctx.lineWidth = legend ? 1 : 1.4;
    ctx.strokeStyle = legend ? '#dfca9a' : '#ddc98e';
    ctx.stroke();
    ctx.fillStyle = '#f8edcb';
    ctx.font = 'bold 11px "DejaVu Sans", sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'alphabetic';
    ctx.fillText(String(number), x, y + 4);
  }

  marker(427, 323, 7);
  marker(446, 374, 8);

  // Fit all eight entries in the existing legend above the footer.
  ctx.fillStyle = '#193730';
  ctx.fillRect(547, 86, 220, 233);
  const labels = [
    'Parvis et accueil', 'Chalet', 'Karaoké', 'Mini-golf',
    'Passerelle', 'Terrasse des portails', 'Zone One Piece', 'Zone Marvel',
  ];
  labels.forEach((label, index) => {
    const y = 98 + index * 30;
    marker(560, y, index + 1, true);
    ctx.font = '500 15.33px "DejaVu Sans", sans-serif';
    ctx.textAlign = 'left';
    ctx.fillText(label, 580, y + 4.67);
  });

  const revised = print.clone();
  revised.source = new Source(canvas);
  revised.needsUpdate = true;
  panel.material = panel.material.clone();
  panel.material.map = revised;
  // The GLB uses the same print for color and emission.
  if (panel.material.emissiveMap === print) panel.material.emissiveMap = revised;
}
