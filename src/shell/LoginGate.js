// Every screen needs a login. Without one, an app address opens the login page over it; after logging
// in, the screen that was asked for shows. Help stays open: people who cannot log in need it.
import { useEffect, useState } from 'react';
import { useAccount } from '../lib/account';

const isOpen = () => /^#\/support\b/.test(location.hash);
const onHome = () => document.documentElement.classList.contains('pb-home-on');

export function LoginGate({ children }) {
  const { user } = useAccount(); // reads again on every change of address or account
  const [open, setOpen] = useState(isOpen);
  // stays mounted when a login ends by itself, so a bill being typed is still there after logging in again
  const [started, setStarted] = useState(false);
  const allowed = !!user || open;

  useEffect(() => {
    if (user) setStarted(true);
  }, [user]);
  useEffect(() => {
    const check = () => {
      setOpen(isOpen());
      // after the home page has shown or hidden itself for the new address
      setTimeout(() => {
        if (!user && !isOpen() && !onHome()) window.pbAuth?.({ from: 'app', gate: true });
      });
    };
    check();
    window.addEventListener('hashchange', check);
    return () => window.removeEventListener('hashchange', check);
  }, [user]);

  if (!allowed && !started) return null;
  return (
    <div className="gate" inert={!allowed} hidden={!allowed}>
      {children}
    </div>
  );
}
