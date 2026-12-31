import { useEffect, useState } from 'react';
import { Modal } from './Modal';
import { Button } from './controls';

let openConfirm = null;
export let confirmDialog = (e) => new Promise((A) => (openConfirm ? openConfirm(e, A) : A(window.confirm(e.title))));
export function ConfirmHost() {
  let [state, setState] = useState(null);
  useEffect(() => {
    openConfirm = (e, t) =>
      setState({
        o: e,
        resolve: t,
      });
    return () => {
      openConfirm = null;
    };
  }, []);
  let t = (t) => {
    state?.resolve(t);
    setState(null);
  };
  return (
    <Modal
      open={!!state}
      onClose={() => t(false)}
      title={state?.o.title || ''}
      footer={
        <>
          <Button variant="secondary" onClick={() => t(false)}>
            {state?.o.cancel || 'Keep it'}
          </Button>
          <Button variant={state?.o.danger ? 'danger' : 'primary'} onClick={() => t(true)} data-autofocus>
            {state?.o.confirm}
          </Button>
        </>
      }
    >
      {state?.o.body && <div className="pb-confirm-body">{state.o.body}</div>}
    </Modal>
  );
}
