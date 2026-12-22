const wait = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

const RELOAD_KEY = 'garage:chunk-reload';

/** Runs a download, trying twice more when the connection drops. */
export async function retry<T>(load: () => Promise<T>): Promise<T> {
  for (const ms of [400, 1500]) {
    try {
      return await load();
    } catch {
      await wait(ms);
    }
  }
  return load();
}

/**
 * Runs a dynamic import, trying again when the connection drops. A chunk
 * that keeps failing while online has usually been replaced by a newer
 * deploy, so the page is reloaded once to pick up the new file names.
 */
export async function retryImport<T>(load: () => Promise<T>): Promise<T> {
  try {
    return await retry(load);
  } catch (error) {
    if (navigator.onLine && Date.now() - reloadedAt() > 60_000) {
      try {
        sessionStorage.setItem(RELOAD_KEY, String(Date.now()));
        window.location.reload();
        await new Promise(() => undefined); // the page is going away
      } catch {
        /* storage blocked: don't risk a reload loop */
      }
    }
    throw error;
  }
}

function reloadedAt(): number {
  try {
    return Number(sessionStorage.getItem(RELOAD_KEY)) || 0;
  } catch {
    return Date.now();
  }
}
