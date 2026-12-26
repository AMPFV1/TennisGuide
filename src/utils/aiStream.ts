import type { Nachricht } from '../typen/ai.ts';
import { ApiFehler } from './fehlertext.ts';

// Der Aufruf geht an die eigene Server-Funktion (api/chat.ts). Sie kennt den
// API-Schluessel und das Modell, der Browser sieht beides nie.
const API_URL = '/api/chat';

export async function chatStream(
  nachrichten: Nachricht[],
  onChunk: (text: string) => void,
  onFertig: () => void, 
  onFehler: (fehler: Error) => void 
): Promise<void> {
  try {

    const antwort = await fetch(API_URL, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ messages: nachrichten }),
    });

    if (!antwort.ok) {
      throw new ApiFehler(antwort.status);
    }

    const reader = antwort.body?.getReader();
    if (!reader) {
      throw new Error('Kein Stream vorhanden');
    }

    const decoder = new TextDecoder();
    let puffer = '';

    while (true) {
      const { done, value } = await reader.read();

      if (done) {
        onFertig();
        break;
      }

      puffer += decoder.decode(value, { stream: true });
      const zeilen = puffer.split('\n');
      puffer = zeilen.pop() ?? '';

      for (const zeile of zeilen) {
        if (!zeile.startsWith('data: ')) continue;

        const daten = zeile.slice(6).trim();

        if (daten === '[DONE]') {
          onFertig();
          return;
        }

        try {
          const json = JSON.parse(daten);
          const text = json.choices?.[0]?.delta?.content;
          if (text) {
            onChunk(text);
          }
        } catch {
          // Leere Zeilen oder unvollstaendige JSON-Pakete ignorieren 
        }
      }
    }
  } catch (fehler) {
    // Fehler unverändert weitergeben, die Übersetzung passiert in useAI (chatFehlertext)
    onFehler(fehler instanceof Error ? fehler : new Error('Unbekannter Fehler'));
  }
}
