import { useEffect, useRef } from 'react';
import { createPortal } from 'react-dom';
import { XIcon } from 'lucide-react';
import { classNames } from '../lib/format';
import { IconButton } from './controls';

export function Modal({ open, onClose, title, children, footer, wide }) {
  let nodeRef = useRef(null);
  let latest = useRef(onClose);
  latest.current = onClose;
  useEffect(() => {
    if (!open) {
      return;
    }
    let activeElement = document.activeElement;
    let t = (e) => e.key === 'Escape' && latest.current();
    document.addEventListener('keydown', t);
    let overflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    requestAnimationFrame(() => {
      let e = nodeRef.current?.querySelector('input, select, textarea, [data-autofocus]');
      (e || nodeRef.current)?.focus();
    });
    return () => {
      document.removeEventListener('keydown', t);
      document.body.style.overflow = overflow;
      activeElement?.focus?.();
    };
  }, [open]);
  if (open) {
    return createPortal(
      <div className="pb-modal" onMouseDown={(e) => e.target === e.currentTarget && onClose()}>
        <div
          ref={nodeRef}
          tabIndex={-1}
          className={classNames('pb-modal__panel', wide && 'is-wide')}
          role="dialog"
          aria-modal="true"
          aria-label={title}
        >
          <div className="pb-modal__head">
            <h2>{title}</h2>
            <IconButton label="Close" onClick={onClose}>
              <XIcon size={20} />
            </IconButton>
          </div>
          <div className="pb-modal__body">{children}</div>
          {footer && <div className="pb-modal__foot">{footer}</div>}
        </div>
      </div>,
      document.body,
    );
  } else {
    return null;
  }
}
