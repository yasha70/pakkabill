'use client';

import { useEffect } from 'react';

// Counts the visit, as the app does (src/tools/visit.js).
export default function Visit() {
  useEffect(() => { import('../../src/tools/visit').catch(() => {}); }, []);
  return null;
}
