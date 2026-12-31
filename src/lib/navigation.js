let leaveGuard = null;
export let setLeaveGuard = (e) => {
  leaveGuard = e;
};
export let setHash = (e) => {
  if (location.hash !== '#' + e) {
    location.hash = e;
  }
};
export async function navigate(e) {
  if (!leaveGuard || (await leaveGuard())) {
    leaveGuard = null;
    setHash(e);
  }
}
export function navLink(e) {
  return {
    href: '#' + e,
    onClick: (A) => {
      A.preventDefault();
      navigate(e);
    },
  };
}

// Changes the address without loading anything. It uses the browser's own function: Next.js wraps
// history.replaceState and pushState and writes the address again a moment later, which would undo
// a screen (#/dashboard) set right after.
export function setAddress(url, push = false) {
  try {
    History.prototype[push ? 'pushState' : 'replaceState'].call(history, null, '', url);
  } catch {}
}
