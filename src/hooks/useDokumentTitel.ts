import { useEffect } from 'react';

const VEREINSNAME = 'TC Netzroller';

// Setzt den Titel des Browser-Tabs passend zur Seite, z. B. "Platz buchen – TC Netzroller".
// So erkennen auch Screenreader-Nutzer und die Tab-Leiste, auf welcher Seite man ist.
function useDokumentTitel(seitenname: string): void {
  useEffect(() => {
    document.title = `${seitenname} – ${VEREINSNAME}`;
  }, [seitenname]);
}

export default useDokumentTitel;
