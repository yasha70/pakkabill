import { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import { classNames } from '../lib/format';

let pushToast = null;
let nextToastId = 1;
export function showToast(e, A = {}) {
  pushToast?.({
    id: nextToastId++,
    text: e,
    tone: A.tone || 'info',
    action: A.action,
  });
}
export function Toasts() {
  let [state, setState] = useState([]);
  useEffect(() => {
    pushToast = (e) => {
      setState((A) => [...A.slice(-2), e]);
      setTimeout(() => setState((A) => A.filter((A) => A.id !== e.id)), e.action ? 6500 : 3600);
    };
    return () => {
      pushToast = null;
    };
  }, []);
  return createPortal(
    <div className="pb-toasts" role="status" aria-live="polite">
      {state.map((e) => (
        <div key={e.id} className={classNames('pb-toast', e.tone === 'error' && 'is-error')}>
          <span>{e.text}</span>
          {e.action && (
            <button
              type="button"
              onClick={() => {
                e.action.run();
                setState((A) => A.filter((A) => A.id !== e.id));
              }}
            >
              {e.action.label}
            </button>
          )}
        </div>
      ))}
    </div>,
    document.body,
  );
}
