export let installPrompt = null;
export let installListeners = new Set();
export async function promptInstall() {
  if (!installPrompt) {
    return false;
  }
  await installPrompt.prompt();
  let e = await installPrompt.userChoice;
  installPrompt = null;
  return e.outcome === 'accepted';
}
window.addEventListener('beforeinstallprompt', (e) => {
  e.preventDefault();
  installPrompt = e;
  installListeners.forEach((e) => e());
});
