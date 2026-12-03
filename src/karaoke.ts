import { cacheKaraokeVideo } from './pwa';
import { createSelectionHighlight } from './selection-highlight';
import { Box3, CanvasTexture, Group, Mesh, MeshBasicMaterial, PlaneGeometry, SRGBColorSpace, Vector3, VideoTexture } from 'three';
import type { SelectionSurface } from './selection-surface';
import { createKaraokeMicrophone } from './karaoke-microphone';

interface Video { title: string; file: string }
interface Button { x: number; y: number; width: number; height: number; activate: () => void }

const pageSize = 5;
const videoAreaHeight = 415;

function formatTime(seconds: number) {
  const whole = Math.floor(seconds);
  return `${Math.floor(whole / 60)}:${String(whole % 60).padStart(2, '0')}`;
}
const normalize = (text: string) => text.toLowerCase().normalize('NFD').replace(/\p{Diacritic}/gu, '');

export function mountKaraoke(landscape: Group, assets: string): (SelectionSurface & { updateMicrophone: (listener: Vector3) => void }) | undefined {
  const authoredPanel = landscape.getObjectByName('Karaoké_·_écran_violet');
  if (!authoredPanel) return;
  const panel = authoredPanel;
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
  const face = new Mesh(new PlaneGeometry(size.x, size.y), new MeshBasicMaterial({ map: texture, transparent: true, depthWrite: false }));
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
  const videoFraction = videoAreaHeight / canvas.height;
  picture.position.set(0, size.y * (1 - videoFraction) / 2, -.002);
  picture.scale.set(size.x, size.y * videoFraction, 1);
  face.add(picture);
  video.addEventListener('loadedmetadata', () => {
    if (!current || !video.videoWidth || !video.videoHeight) return;
    const aspect = video.videoWidth / video.videoHeight;
    const width = Math.min(size.x, size.y * videoFraction * aspect);
    face.scale.set(width / size.x, width / (aspect * videoFraction * size.y), 1);
    panel.visible = false;
    picture.visible = true;
    draw();
  });

  let videos: Video[] = [];
  let query = '';
  let page = 0;
  let current: Video | undefined;
  let message = 'Chargement du catalogue…';
  const hover = createSelectionHighlight(face, canvas);
  const buttons: Button[] = [];
  let controlScaleX = 1;
  const microphone = createKaraokeMicrophone(draw);
  // Position of the microphone capsule authored in the stage mesh.
  const microphonePosition = landscape.localToWorld(new Vector3(-12.72, 1.83, -7.16));

  function registerButton(x: number, y: number, width: number, height: number, activate: () => void) {
    buttons.push({ x: x * controlScaleX, y, width: width * controlScaleX, height, activate });
  }

  function button(label: string, x: number, y: number, width: number, height: number, activate: () => void) {
    ctx.fillStyle = '#344c43';
    ctx.fillRect(x, y, width, height);
    ctx.fillStyle = '#fff4da';
    ctx.font = '26px system-ui';
    ctx.fillText(label, x + 12, y + height / 2 + 9, width - 24);
    registerButton(x, y, width, height, activate);
  }

  function microphoneButton(x: number, y: number, width: number, height: number) {
    ctx.fillStyle = '#344c43';
    ctx.fillRect(x, y, width, height);
    ctx.save();
    ctx.translate(x + (width - 28) / 2, y + (height - 28) / 2);
    ctx.strokeStyle = microphone.active ? '#f2c985' : '#fff4da';
    ctx.globalAlpha = microphone.pending ? .5 : 1;
    ctx.lineWidth = 2.5;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.roundRect(10, 1, 8, 15, 4);
    ctx.moveTo(6, 12);
    ctx.arc(14, 12, 8, Math.PI, 0, true);
    ctx.moveTo(14, 20);
    ctx.lineTo(14, 26);
    ctx.moveTo(9, 26);
    ctx.lineTo(19, 26);
    if (!microphone.active) {
      ctx.moveTo(2, 2);
      ctx.lineTo(26, 26);
    }
    ctx.stroke();
    ctx.restore();
    registerButton(x, y, width, height, () => { void microphone.toggle(); });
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
      if (picture.visible) ctx.clearRect(0, 0, canvas.width, videoAreaHeight);
      // Match the horizontal drawing units to the physical proportions of the panel.
      const playbackWidth = Math.max(430, canvas.height * size.x * face.scale.x / (size.y * face.scale.y));
      controlScaleX = canvas.width / playbackWidth;
      ctx.save();
      ctx.scale(controlScaleX, 1);
      ctx.font = 'bold 30px system-ui';
      const titleWidth = Math.min(ctx.measureText(current.title).width, playbackWidth - 72);
      ctx.fillStyle = 'rgba(20, 33, 27, .58)';
      ctx.fillRect(20, 15, titleWidth + 32, 52);
      ctx.fillStyle = '#fff4da';
      ctx.fillText(current.title, 36, 50, titleWidth);

      const duration = Number.isFinite(video.duration) ? video.duration : 0;
      const progress = duration > 0 ? Math.min(video.currentTime / duration, 1) : 0;
      const inset = 24;
      const buttonTop = 453;
      const buttonHeight = 66;
      const iconWidth = 62;
      const catalogueWidth = 148;
      const catalogueX = playbackWidth - inset - catalogueWidth;
      const microphoneX = catalogueX - iconWidth - 12;
      const trackWidth = playbackWidth - 2 * inset;
      ctx.fillStyle = '#405b4e';
      ctx.fillRect(inset, 430, trackWidth, 8);
      ctx.fillStyle = '#f2c985';
      ctx.fillRect(inset, 430, trackWidth * progress, 8);

      ctx.fillRect(inset, buttonTop, iconWidth, buttonHeight);
      ctx.fillStyle = '#17251e';
      ctx.save();
      ctx.translate(inset + iconWidth / 2, buttonTop + buttonHeight / 2);
      if (video.paused) {
        ctx.beginPath();
        ctx.moveTo(-8, -13);
        ctx.lineTo(-8, 13);
        ctx.lineTo(13, 0);
        ctx.fill();
      } else {
        ctx.fillRect(-9, -13, 6, 26);
        ctx.fillRect(3, -13, 6, 26);
      }
      ctx.restore();
      registerButton(inset, buttonTop, iconWidth, buttonHeight, () => {
        if (video.paused) play();
        else video.pause();
      });

      ctx.font = '26px system-ui';
      ctx.fillStyle = '#fff4da';
      const timeX = inset + iconWidth + 18;
      const status = microphone.error || message;
      if (status) {
        ctx.fillText(status, timeX, 495, microphoneX - timeX - 12);
      } else {
        ctx.fillText(`${formatTime(video.currentTime)} / ${duration ? formatTime(duration) : '–:––'}`,
          timeX, 495, microphoneX - timeX - 12);
      }
      microphoneButton(microphoneX, buttonTop, iconWidth, buttonHeight);
      button('Catalogue', catalogueX, buttonTop, catalogueWidth, buttonHeight, () => {
        current = undefined;
        video.pause();
        picture.visible = false;
        face.scale.set(1, 1, 1);
        panel.visible = true;
        hover();
      });
      ctx.restore();
      controlScaleX = 1;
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
      if (microphone.error) {
        ctx.fillStyle = '#fff4da';
        ctx.font = '23px system-ui';
        ctx.fillText(microphone.error, 750, 105, 420);
      }
      microphoneButton(1100, 15, 76, 52);
    }
    texture.needsUpdate = true;
  }

  for (const event of ['playing', 'pause', 'ended', 'timeupdate', 'durationchange']) {
    video.addEventListener(event, () => { if (current) draw(); });
  }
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
