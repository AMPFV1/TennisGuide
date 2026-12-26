// src/App.tsx
// Haupt-Komponente: Navigation und die Routen fuer die Seiten
import { lazy, Suspense, useEffect, useRef } from 'react';
import { Routes, Route, Navigate, useLocation } from 'react-router-dom';
import Navigation from './komponenten/Navigation.tsx';
import Ladeanzeige from './komponenten/Ladeanzeige.tsx';
import Startseite from './seiten/Startseite.tsx';

// Code Splitting: Diese Seiten werden erst geladen, wenn sie aufgerufen werden.
// PlatzBuchung ist die größte Seite (Chat, Streaming, Prompt, Prüfung), sie muss
// beim Start der Startseite nicht mitgeladen werden.
const PlatzBuchung = lazy(() => import('./seiten/PlatzBuchung.tsx'));
const TrainerUebersicht = lazy(() => import('./seiten/TrainerUebersicht.tsx'));

function App(): React.JSX.Element {
  const { pathname } = useLocation();
  const hauptRef = useRef<HTMLElement | null>(null);
  const letzterPfad = useRef<string>(pathname);

  // Nach einem Seitenwechsel den Fokus auf den Hauptinhalt setzen. Sonst bleibt er
  // auf dem angeklickten Link, und Tastatur- und Screenreader-Nutzer merken nicht,
  // dass sich die Seite geändert hat. Beim ersten Laden passiert nichts.
  useEffect(() => {
    if (letzterPfad.current === pathname) return;
    letzterPfad.current = pathname;
    hauptRef.current?.focus();
  }, [pathname]);

  return (
    <>
      <a className='skip-link' href='#inhalt'>
        Zum Inhalt springen
      </a>
      <Navigation />
      <main id='inhalt' tabIndex={-1} ref={hauptRef}>
        <Suspense fallback={<Ladeanzeige />}>
          <Routes>
            <Route path='/' element={<Startseite />} />
            <Route path='/plaetze' element={<PlatzBuchung />} />
            <Route path='/trainer' element={<TrainerUebersicht />} />
            {/* Unbekannte URL -> zurueck zur Startseite */}
            <Route path='*' element={<Navigate to='/' replace />} />
          </Routes>
        </Suspense>
      </main>
      <footer className='seitenfuss'>
        <p>TC Netzroller – ein fiktiver Verein. Beispielprojekt für SED502 Frontend Development.</p>
      </footer>
    </>
  );
}

export default App;
