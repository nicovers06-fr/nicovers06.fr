import { cacheKaraokeVideo } from './pwa';
import { createSelectionHighlight } from './selection-highlight';
import { Box3, CanvasTexture, Group, Mesh, MeshBasicMaterial, PlaneGeometry, SRGBColorSpace, Vector3, VideoTexture } from 'three';
import type { SelectionSurface } from './selection-surface';
import { createKaraokeMicrophone } from './karaoke-microphone';

interface Video { title: string; file: string }
interface Button { x: number; y: number; width: number; height: number; activate: () => void }

const pageSize = 5;
const normalize = (text: string) => text.toLowerCase().normalize('NFD').replace(/\p{Diacritic}/gu, '');

export function mountKaraoke(landscape: Group, assets: string): (SelectionSurface & { updateMicrophone: (listener: Vector3) => void }) | undefined {
  const panel = landscape.getObjectByName('Karaoké_·_écran_violet');
  if (!panel) return;
  landscape.updateMatrixWorld(true);
  const bounds = new Box3().setFromObject(panel);
  const barrel = landscape.getObjectByName('Poubelle_·_chalet');
  const top = barrel && new Box3().setFromObject(barrel).max.y;
  if (top !== undefined && top + .05 > bounds.min.y) {
    const lift = new Vector3(0, top + .05 - bounds.min.y, 0);
    const parent = panel.parent!;
    panel.position.copy(parent.worldToLocal(panel.getWorldPosition(new Vector3()).add(lift)));
    bounds.translate(lift);
  }
  const center = bounds.getCenter(new Vector3());
  const size = bounds.getSize(new Vector3()).multiplyScalar(.96);
  for (const label of ['Karaoké', '♫']) {
    const object = landscape.getObjectByName(label);
    if (object) object.removeFromParent();
  }

  const canvas = document.createElement('canvas');
  canvas.width = 1200;
  canvas.height = 540;
  const ctx = canvas.getContext('2d')!;
  const texture = new CanvasTexture(canvas);
  texture.colorSpace = SRGBColorSpace;
  const face = new Mesh(new PlaneGeometry(size.x, size.y), new MeshBasicMaterial({ map: texture }));
  face.name = 'Écran de karaoké interactif';
  face.position.copy(landscape.worldToLocal(new Vector3(center.x, center.y, bounds.max.z + .015)));
  landscape.add(face);

  const video = document.createElement('video');
  video.playsInline = true;
  video.preload = 'metadata';
  const videoTexture = new VideoTexture(video);
  videoTexture.colorSpace = SRGBColorSpace;
  const picture = new Mesh(new PlaneGeometry(1, 1), new MeshBasicMaterial({ map: videoTexture }));
  picture.visible = false;
  picture.position.set(0, size.y * .05, .002);
  face.add(picture);
  video.addEventListener('loadedmetadata', () => {
    const width = Math.min(size.x * .96, size.y * .78 * video.videoWidth / video.videoHeight);
    picture.scale.set(width, width * video.videoHeight / video.videoWidth, 1);
    picture.visible = Boolean(current);
  });

  let videos: Video[] = [];
  let query = '';
  let page = 0;
  let current: Video | undefined;
  let message = 'Chargement du catalogue…';
  const hover = createSelectionHighlight(face, canvas);
  const buttons: Button[] = [];
  const microphone = createKaraokeMicrophone(draw);
  // Position of the microphone capsule authored in the stage mesh.
  const microphonePosition = landscape.localToWorld(new Vector3(-12.72, 1.83, -7.16));

  function button(label: string, x: number, y: number, width: number, height: number, activate: () => void) {
    ctx.fillStyle = '#344c43';
    ctx.fillRect(x, y, width, height);
    ctx.fillStyle = '#fff4da';
    ctx.font = '26px system-ui';
    ctx.fillText(label, x + 12, y + height / 2 + 9, width - 24);
    buttons.push({ x, y, width, height, activate });
  }

  function play() {
    void video.play().catch(() => {
      message = 'Appuie sur Lecture pour démarrer la vidéo.';
      draw();
    });
  }

  function choose(entry: Video) {
    current = entry;
    message = '';
    hover();
    video.src = assets + entry.file;
    cacheKaraokeVideo(video.src);
    play();
  }

  function draw() {
    buttons.length = 0;
    ctx.fillStyle = '#17251e';
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    if (current) {
      ctx.fillStyle = '#fff4da';
      ctx.font = '30px system-ui';
      ctx.fillText(current.title, 24, 43, 740);
      ctx.font = '26px system-ui';
      ctx.fillText(message, 450, 505, 720);
      button('Catalogue', 24, 464, 190, 55, () => {
        current = undefined;
        video.pause();
        picture.visible = false;
        hover();
      });
      button(video.paused ? 'Lecture' : 'Pause', 228, 464, 190, 55, () => {
        if (video.paused) play();
        else video.pause();
      });
    } else {
      const results = videos.filter(entry => normalize(entry.title).includes(normalize(query.trim())));
      ctx.fillStyle = '#fff4da';
      ctx.font = 'bold 36px system-ui';
      ctx.fillText('Karaoké', 24, 54);
      ctx.font = '29px system-ui';
      ctx.fillText(query || 'Rechercher par titre', 24, 105, 700);
      if (!results.length) ctx.fillText(videos.length ? 'Aucun titre trouvé' : message, 24, 175, 700);
      results.slice(page * pageSize, (page + 1) * pageSize).forEach((entry, index) => {
        button(entry.title, 24, 124 + index * 64, 691, 54, () => choose(entry));
      });
      if (page > 0) button('Précédent', 24, 455, 205, 56, () => { page--; });
      if ((page + 1) * pageSize < results.length) button('Suivant', 510, 455, 205, 56, () => { page++; });
      if (videos.length) {
        const keys = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789';
        [...keys].forEach((key, index) => {
          button(key, 750 + index % 6 * 71, 124 + Math.floor(index / 6) * 55, 64, 47, () => {
            if (query.length < 48) query += key;
            page = 0;
          });
        });
        button('Espace', 750, 455, 136, 56, () => { if (query.length < 48) query += ' '; page = 0; });
        button('Effacer', 892, 455, 136, 56, () => { query = query.slice(0, -1); page = 0; });
        button('Vider', 1034, 455, 135, 56, () => { query = ''; page = 0; });
      }
    }
    if (microphone.error) {
      ctx.fillStyle = '#fff4da';
      ctx.font = '23px system-ui';
      ctx.fillText(microphone.error, 750, 105, 420);
    }
    button(microphone.label, 912, 15, 256, 52, () => { void microphone.toggle(); });
    texture.needsUpdate = true;
  }

  for (const event of ['playing', 'pause', 'ended']) video.addEventListener(event, draw);
  video.addEventListener('error', () => {
    message = navigator.onLine ? 'Cette vidéo est indisponible.' : 'Vidéo non enregistrée hors ligne.';
    draw();
  });
  async function loadCatalogue(): Promise<Video[]> {
    try {
      const response = await fetch(assets + 'catalogue.json');
      if (!response.ok) return [];
      const entries: Video[] = await response.json();
      return entries
        .filter(entry => typeof entry.title === 'string' && /^[A-Za-z0-9_-]+\.mp4$/.test(entry.file));
    } catch {
      return [];
    }
  }

  void loadCatalogue().then(entries => {
    videos = entries;
    message = 'Aucune vidéo publiée.';
    draw();
  });
  draw();

  return {
    face,
    updateMicrophone: playerPosition => microphone.update(Math.hypot(
      playerPosition.x - microphonePosition.x,
      playerPosition.z - microphonePosition.z,
    )),
    actionAt(uv) {
      const x = uv.x * canvas.width;
      const y = (1 - uv.y) * canvas.height;
      const index = buttons.findIndex(b => x >= b.x && x <= b.x + b.width && y >= b.y && y <= b.y + b.height);
      if (index < 0) return;
      const action = buttons[index];
      return { index, activate: () => { action.activate(); draw(); } };
    },
    highlight(index) {
      hover(index === undefined ? undefined : buttons[index]);
    },
  };
}
