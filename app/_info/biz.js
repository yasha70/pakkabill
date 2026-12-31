'use client';

// Business details and prices saved in the admin panel (Settings → Business details), read from
// /api/config. Until they arrive, or when they are not filled in, the pages show the defaults.
import { createContext, useContext, useEffect, useState } from 'react';

const DEFAULTS = { name: 'PakkaBill', grievance: 'The PakkaBill team' };

function values(c) {
  const b = c?.biz || {};
  return {
    name: b.name || DEFAULTS.name,
    email: b.email || '',
    phone: b.phone || '',
    address: b.address || '',
    grievance: b.grievance || b.name || DEFAULTS.grievance,
    monthly: c?.monthly ? `₹${c.monthly.toLocaleString('en-IN')}` : '₹…',
    yearly: c?.yearly ? `₹${c.yearly.toLocaleString('en-IN')}` : '₹…',
  };
}

const BizContext = createContext(values(null));

export function BizProvider({ children }) {
  const [biz, setBiz] = useState(() => values(null));
  useEffect(() => {
    let live = true;
    fetch('/api/config')
      .then((r) => (r.ok ? r.json() : null))
      .then((c) => { if (live && c) setBiz(values(c)); })
      .catch(() => {});
    return () => { live = false; };
  }, []);
  return <BizContext.Provider value={biz}>{children}</BizContext.Provider>;
}

export function Biz({ k }) {
  const v = useContext(BizContext)[k];
  if (v && k === 'email') return <a href={`mailto:${v}`}>{v}</a>;
  if (v && k === 'phone') return <a href={`tel:${v.replace(/[^\d+]/g, '')}`}>{v}</a>;
  return v;
}

// Shows its content only when that detail is filled in.
export function BizIf({ of, children }) {
  return useContext(BizContext)[of] ? children : null;
}
