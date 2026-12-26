// api/chat.ts
// Vercel Function: leitet den Chat an OpenRouter weiter und haelt den API-Schluessel
// auf dem Server (Umgebungsvariable OPENROUTER_API_KEY, ohne VITE_-Praefix).
// So landet der Schluessel nie im JavaScript des Browsers.

const API_URL = 'https://openrouter.ai/api/v1/chat/completions';
const MODELL = 'nvidia/nemotron-3.5-super-vl:free';

// Schutz vor Missbrauch der oeffentlichen Funktion
const MAX_NACHRICHTEN = 60;
const MAX_ZEICHEN = 40_000;

interface ChatNachricht {
  role: 'system' | 'user' | 'assistant';
  content: string;
}

function istNachricht(wert: unknown): wert is ChatNachricht {
  if (typeof wert !== 'object' || wert === null) return false;
  const n = wert as Record<string, unknown>;
  return (
    (n.role === 'system' || n.role === 'user' || n.role === 'assistant') &&
    typeof n.content === 'string'
  );
}

export default {
  async fetch(request: Request): Promise<Response> {
    if (request.method !== 'POST') {
      return new Response('Nur POST erlaubt', { status: 405, headers: { Allow: 'POST' } });
    }

    const schluessel = process.env.OPENROUTER_API_KEY;
    if (!schluessel) {
      return new Response('Server nicht konfiguriert', { status: 500 });
    }

    let nachrichten: unknown;
    try {
      nachrichten = ((await request.json()) as { messages?: unknown }).messages;
    } catch {
      return new Response('Ungueltige Anfrage', { status: 400 });
    }

    if (
      !Array.isArray(nachrichten) ||
      nachrichten.length === 0 ||
      nachrichten.length > MAX_NACHRICHTEN ||
      !nachrichten.every(istNachricht) ||
      nachrichten.reduce((summe, n) => summe + n.content.length, 0) > MAX_ZEICHEN
    ) {
      return new Response('Ungueltige Anfrage', { status: 400 });
    }

    const antwort = await fetch(API_URL, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${schluessel}`,
      },
      body: JSON.stringify({ model: MODELL, messages: nachrichten, stream: true }),
    });

    // Statuscode und Stream unveraendert an den Browser weiterreichen
    return new Response(antwort.body, {
      status: antwort.status,
      headers: {
        'Content-Type': antwort.headers.get('Content-Type') ?? 'text/event-stream',
        'Cache-Control': 'no-cache, no-transform',
      },
    });
  },
};
