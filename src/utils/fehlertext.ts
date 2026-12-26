// src/utils/fehlertext.ts
// Übersetzt technische Fehler in verständliche Sätze für die Oberfläche.
// Rohtexte wie "API Fehler: 429" sollen Nutzer:innen nie sehen.

// Fehler mit HTTP-Statuscode. Der Status steht als Feld im Objekt, damit die
// Übersetzung nicht am Fehlertext hängt.
export class ApiFehler extends Error {
  readonly status: number;

  constructor(status: number) {
    super(`API Fehler: ${status}`);
    this.name = 'ApiFehler';
    this.status = status;
  }
}

const STANDARD = 'Das hat leider nicht geklappt. Bitte versuche es noch einmal.';

export function chatFehlertext(fehler: unknown): string {
  if (fehler instanceof ApiFehler) {
    const { status } = fehler;
    if (status === 429) {
      return 'Bruno hat gerade viel zu tun. Bitte warte kurz und schick deine Nachricht noch einmal.';
    }
    if (status === 401 || status === 403 || status === 500) {
      return 'Bruno ist gerade nicht erreichbar. Das liegt nicht an dir, bitte versuche es später noch einmal.';
    }
    if (status === 400) {
      return 'Die Nachricht war zu lang oder ungültig. Bitte kürze sie oder starte den Chat neu.';
    }
    if (status >= 500) {
      return 'Der KI-Dienst hat gerade eine Störung. Bitte versuche es in ein paar Minuten noch einmal.';
    }
    return STANDARD;
  }
  // fetch() wirft bei fehlender Verbindung einen TypeError
  if (fehler instanceof TypeError) {
    return 'Keine Verbindung zu Bruno. Bitte prüfe deine Internetverbindung und versuche es erneut.';
  }
  return STANDARD;
}
