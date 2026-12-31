let claudeHost = () => {
  let claude = window.claude;
  if (claude && typeof claude.use == 'function') {
    return claude;
  } else {
    return null;
  }
};
export let device = (() => {
  let e = false;
  try {
    e = window.self !== window.top;
  } catch {
    e = true;
  }
  let A = navigator;
  return {
    file: location.protocol === 'file:' || location.protocol === 'content:',
    framed: e,
    inClaude: !!claudeHost(),
    standalone: window.matchMedia('(display-mode: standalone)').matches || A.standalone === true,
    ios:
      /iPad|iPhone|iPod/.test(navigator.userAgent) ||
      (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1),
    android: /Android/i.test(navigator.userAgent),
    pwa: !!document.querySelector('link[rel="manifest"]'),
  };
})();
let downloadsPromise = null;
export function claudeDownloads() {
  let e = claudeHost();
  if (e) {
    downloadsPromise ||= Promise.race([
      Promise.resolve()
        .then(() => e.use('downloads'))
        .catch(() => null),
      new Promise((e) => setTimeout(() => e(null), 11000)),
    ]);
    return downloadsPromise;
  } else {
    return Promise.resolve(null);
  }
}
export async function saveFile(e, A) {
  let t = await claudeDownloads();
  if (t) {
    try {
      await t.save({
        filename: A,
        data: e,
      });
      return 'saved';
    } catch (A) {
      let e = A?.code;
      if (e === 'declined') {
        return 'cancelled';
      }
      if (e === 'rate_limited') {
        throw Error('A save prompt is already open. Finish it, then try again.');
      }
      if (e === 'too_large') {
        throw Error('This file is too large to save here.');
      }
      return 'blocked';
    }
  }
  if (device.inClaude) {
    return 'blocked';
  }
  let r = URL.createObjectURL(e);
  let n = document.createElement('a');
  n.href = r;
  n.download = A;
  n.rel = 'noopener';
  n.style.display = 'none';
  document.body.appendChild(n);
  n.click();
  n.remove();
  setTimeout(() => URL.revokeObjectURL(r), 60000);
  return 'saved';
}
export async function shareFile(e, A, t) {
  let r = new File([e], A, {
    type: e.type || 'application/pdf',
  });
  if (
    navigator.canShare?.({
      files: [r],
    })
  ) {
    try {
      await navigator.share({
        files: [r],
        title: A,
        text: t,
      });
      return 'shared';
    } catch (e) {
      if (e?.name === 'AbortError') {
        return 'cancelled';
      }
    }
  }
  return saveFile(e, A);
}
export let safeFileName = (e) => e.replace(/[\\/:*?"<>|]+/g, '-').replace(/\s+/g, '-');
export async function readImage(e, A) {
  let t = await new Promise((A, t) => {
    let r = new FileReader();
    r.onload = () => A(String(r.result));
    r.onerror = () => t(Error('Could not read that file.'));
    r.readAsDataURL(e);
  });
  let r = await new Promise((e, A) => {
    let r = new Image();
    r.onload = () => e(r);
    r.onerror = () => A(Error('That file is not an image this browser can open.'));
    r.src = t;
  });
  let n = Math.min(1, A / Math.max(r.naturalWidth, r.naturalHeight));
  let a = document.createElement('canvas');
  a.width = Math.max(1, Math.round(r.naturalWidth * n));
  a.height = Math.max(1, Math.round(r.naturalHeight * n));
  let s = a.getContext('2d');
  if (s) {
    s.drawImage(r, 0, 0, a.width, a.height);
    return a.toDataURL('image/png');
  } else {
    return t;
  }
}
