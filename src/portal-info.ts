import { CanvasTexture, Mesh, MeshBasicMaterial, PlaneGeometry, SRGBColorSpace } from 'three';

type PortalInfo = {
  title: string;
  image: string;
  description: string;
  creationDate: string;
};

// Leave unused fields empty. Images are paths relative to public/assets/.
export const portalInfo = {
  monopoly: { title: 'Monopoly City', image: 'portals/presentation/monopoly.webp', description: 'Un monopoly multi-joueurs en VR et en Flat', creationDate: 'Le 28 Novembre 2026' },
  nocturne: { title: 'Nocturne', image: 'portals/presentation/nocturne.webp', description: "Un billard qui se joue comme au mini-golf au millieu d'une salle d'arcade ǃ Vous être le bienvenue dans cette partie de billard pour le moins originale ǃ Le jeu est en plaine phase de tests ⁄ correction de bugs", creationDate: 'Le 18 Septembre 2026' },
  chess: { title: 'Chess XR', image: 'portals/presentation/chess.webp', description: "Un jeu d'échec en VR et en Flat", creationDate: 'Le 29 Novembre 2026' },
} satisfies Record<string, PortalInfo>;

export function createPortalInfo(info: PortalInfo, asset: (name: string) => string) {
  const title = info.title.trim();
  const image = info.image.trim();
  const description = info.description.trim();
  const date = info.creationDate.trim();
  if (!title && !image && !description && !date) return;

  const canvas = document.createElement('canvas');
  canvas.width = 800;
  canvas.height = 640;
  const ctx = canvas.getContext('2d')!;
  const texture = new CanvasTexture(canvas);
  texture.colorSpace = SRGBColorSpace;
  const panel = new Mesh(new PlaneGeometry(1.0, .8), new MeshBasicMaterial({ map: texture, toneMapped: false }));
  panel.name = 'Fiche du portail';
  panel.position.set(-.96, .03, .30);
  panel.visible = false;
  let loadedImage: HTMLImageElement | undefined;
  let hovered = false;

  function draw() {
    ctx.fillStyle = '#17251e';
    ctx.fillRect(0, 0, 800, 640);
    ctx.strokeStyle = '#dbcb94';
    ctx.lineWidth = 6;
    ctx.strokeRect(3, 3, 794, 634);
    let y = 40;
    ctx.textBaseline = 'top';
    ctx.fillStyle = '#fff4da';
    if (title) {
      ctx.font = 'bold 43px system-ui';
      ctx.fillText(title, 40, y, 720);
      y += 63;
    }
    if (loadedImage) {
      const height = description ? 265 : 640 - y - (date ? 100 : 40);
      const scale = Math.min(720 / loadedImage.width, height / loadedImage.height);
      const width = loadedImage.width * scale;
      const imageHeight = loadedImage.height * scale;
      const imageY = title || date || description ? y : (640 - imageHeight) / 2;
      ctx.drawImage(loadedImage, 400 - width / 2, imageY, width, imageHeight);
      y = imageY + imageHeight + 24;
    }
    if (date) {
      ctx.fillStyle = '#f0c882';
      ctx.font = '30px system-ui';
      ctx.fillText(`Création · ${date}`, 40, y, 720);
      y += 52;
    }
    if (description) {
      ctx.fillStyle = '#fff4da';
      ctx.font = '32px system-ui';
      const lines: string[] = [];
      for (const paragraph of description.split('\n')) {
        let line = '';
        for (const word of paragraph.split(/\s+/)) {
          const next = line ? `${line} ${word}` : word;
          if (line && ctx.measureText(next).width > 720) {
            lines.push(line);
            line = word;
          } else {
            line = next;
          }
        }
        lines.push(line);
      }
      const capacity = Math.floor((600 - y) / 40);
      lines.slice(0, capacity).forEach((line, index) => {
        const truncated = index === capacity - 1 && lines.length > capacity;
        ctx.fillText(truncated ? `${line}…` : line, 40, y + index * 40, 720);
      });
    }
    texture.needsUpdate = true;
  }

  function show(active: boolean) {
    hovered = active;
    panel.visible = hovered && Boolean(title || description || date || loadedImage);
  }

  draw();
  if (image) {
    const source = new Image();
    source.onload = () => {
      loadedImage = source;
      draw();
      show(hovered);
    };
    source.src = asset(image);
  }
  return { panel, show };
}
