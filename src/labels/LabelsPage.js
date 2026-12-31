'use client';

// Labels and packing chart: its own page (/labels.html), shown inside the app in a frame (?embed=1).
import { useEffect } from 'react';
import { startLabels } from './labels';

// React draws this frame once and never changes it; ./labels fills it in and handles every tap.
export default function LabelsPage() {
  useEffect(() => {
    startLabels();
  }, []);
  return (
    <>
      <header className="band">
        <div className="band-in">
          <a className="brand" href="/#/dashboard">PakkaBill</a>
          <a className="back" href="/#/labels">Open PakkaBill</a>
        </div>
      </header>
      <main className="wrap" id="app" />
    </>
  );
}
