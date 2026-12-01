const version = document.querySelector<HTMLMetaElement>('meta[name="app-build"]')?.content;
const updatePanel = document.querySelector<HTMLElement>('#app-update');

export function cacheKaraokeVideo(url: string) {
  if (!('serviceWorker' in navigator) || !navigator.onLine) return;
  navigator.serviceWorker.controller?.postMessage({ type: 'cache-media', path: new URL(url, document.baseURI).href });
}

if (version && updatePanel && 'serviceWorker' in navigator) {
  const workerURL = new URL('./sw.js', document.baseURI);
  function checkVersion() {
    const controller = navigator.serviceWorker.controller;
    if (!controller || controller.scriptURL !== workerURL.href) return;
    const channel = new MessageChannel();
    channel.port1.onmessage = event => {
      channel.port1.close();
      if (typeof event.data === 'string' && event.data !== version) updatePanel!.hidden = false;
    };
    controller.postMessage({ type: 'get-version' }, [channel.port2]);
  }

  updatePanel.querySelector('button')!.addEventListener('click', () => location.reload());
  navigator.serviceWorker.addEventListener('controllerchange', checkVersion);
  checkVersion();
  void navigator.serviceWorker.register(workerURL, { updateViaCache: 'none' }).then(registration => {
    const checkForUpdate = () => {
      if (navigator.onLine && document.visibilityState === 'visible') void registration.update().catch(() => {});
    };
    document.addEventListener('visibilitychange', checkForUpdate);
    window.addEventListener('online', checkForUpdate);
    window.setInterval(checkForUpdate, 60_000);
  }).catch(console.warn);
}
