"""Generate the static video catalogue and browser-compatible MP4s."""
import json
import os
from pathlib import Path
import re
import subprocess
from tempfile import TemporaryDirectory
from urllib.parse import parse_qs, urlparse


def youtube_id(url):
    if not isinstance(url, str):
        raise ValueError('Chaque entrée doit être une URL YouTube.')
    parsed = urlparse(url)
    if parsed.scheme != 'https':
        raise ValueError(f'URL YouTube HTTPS attendue : {url}')
    if parsed.netloc == 'youtu.be':
        identifier = parsed.path.removeprefix('/')
    elif parsed.netloc in {'youtube.com', 'www.youtube.com', 'm.youtube.com'} and parsed.path == '/watch':
        identifier = parse_qs(parsed.query).get('v', [''])[0]
    else:
        raise ValueError(f'Lien de vidéo YouTube attendu : {url}')
    if not re.fullmatch(r'[A-Za-z0-9_-]{11}', identifier):
        raise ValueError(f'Identifiant YouTube invalide : {url}')
    return identifier


def main():
    urls = json.loads(os.environ.get('KARAOKE_YOUTUBE_URLS') or '[]')
    if not isinstance(urls, list):
        raise ValueError('KARAOKE_YOUTUBE_URLS doit contenir un tableau JSON.')
    identifiers = list(dict.fromkeys(map(youtube_id, urls)))
    output = Path('public/assets/karaoke')
    output.mkdir(parents=True, exist_ok=True)
    catalogue = []
    for identifier in identifiers:
        with TemporaryDirectory() as working:
            metadata = subprocess.check_output([
                'yt-dlp', '--no-playlist', '--quiet', '--no-progress', '--js-runtimes', 'node', '--print', '%(title)j',
                '--no-simulate', '-f', 'bv*[height<=720]+ba/b[height<=720]', '--merge-output-format', 'mkv',
                '-o', str(Path(working) / 'source.%(ext)s'), '--', f'https://www.youtube.com/watch?v={identifier}',
            ], text=True)
            source, = Path(working).glob('source.*')
            filename = f'{identifier}.mp4'
            subprocess.run([
                'ffmpeg', '-hide_banner', '-loglevel', 'error', '-y', '-i', str(source),
                '-map', '0:v:0', '-map', '0:a:0', '-c:v', 'libx264', '-preset', 'fast',
                '-pix_fmt', 'yuv420p', '-c:a', 'aac', '-movflags', '+faststart', str(output / filename),
            ], check=True)
            catalogue.append({'title': json.loads(metadata), 'file': filename})
    (output / 'catalogue.json').write_text(json.dumps(catalogue, ensure_ascii=False) + '\n', encoding='utf-8')


if __name__ == '__main__':
    main()
