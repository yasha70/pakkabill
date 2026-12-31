'use client';

import { useEffect } from 'react';
import { startHomePage } from './behaviour';

let started = false;

export default function HomeBehaviour() {
  useEffect(() => {
    if (started) return;
    started = true;
    startHomePage();
  }, []);
  return null;
}
