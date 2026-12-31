import './shell/startup';
import './lib/qr';
import './tools';
import { useEffect } from 'react';
import { BillHosts } from './bills/BillSheet';
import { claudeDownloads } from './lib/files';
import { LoginGate } from './shell/LoginGate';
import { Router } from './shell/Router';
import { StoreProvider } from './store/StoreProvider';
import { ConfirmHost } from './ui/confirm';
import { Toasts } from './ui/toast';

export function App() {
  useEffect(() => {
    claudeDownloads();
  }, []);
  return (
    <StoreProvider>
      <LoginGate>
        <Router />
      </LoginGate>
      <BillHosts />
      <Toasts />
      <ConfirmHost />
    </StoreProvider>
  );
}
