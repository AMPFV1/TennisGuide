import { useEffect, useRef, useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import Chatbox from '../komponenten/Chatbox.tsx';
import WetterLeiste from '../komponenten/WetterLeiste.tsx';
import BuchungsEntwurf from '../komponenten/BuchungsEntwurf.tsx';
import BuchungsListe from '../komponenten/BuchungsListe.tsx';
import KachelListe from '../komponenten/KachelListe.tsx';
import type { Buchung, Buchungsentwurf, Kachel, Trainer } from '../typen/buchung.ts';
import useAI from '../hooks/useAI.ts';
import useWetter from '../hooks/useWetter.ts';
import useDokumentTitel from '../hooks/useDokumentTitel.ts';
import { erstelleBrunoPrompt } from '../utils/brunoPrompt.ts';
import { leseDatenblock, leseKacheln } from '../utils/datenblock.ts';
import { plaetze } from '../daten/plaetze.ts';
import { trainerListe } from '../daten/trainer.ts';
import { geraete } from '../daten/geraete.ts';
import { belegungMock } from '../daten/belegungMock.ts';
import { ergaenzeKacheln, istVollstaendig, pruefeEntwurf } from '../utils/verfuegbarkeit.ts';
import {
  formatiereArt,
  formatiereDatumMitTag,
  formatiereSpielform,
  formatiereUhrzeit,
} from '../utils/formatierung.ts';

// Leerer Entwurf (ausserhalb der Komponente, wird nicht bei jedem Rendern neu erstellt)
const leererEntwurf: Buchungsentwurf = {
  art: null,
  spielform: null,
  datum: null,
  uhrzeit: null,
  platzId: null,
  namen: [],
  trainerId: null,
  geraete: [],
};

function PlatzBuchung(): React.JSX.Element {
  useDokumentTitel('Platz buchen');

  // Kommt man von der Trainerseite, steht im state, welcher Trainer gewaehlt wurde
  const location = useLocation();
  const navigate = useNavigate();

  // Den Trainer nur EINMAL beim ersten Rendern auslesen (Funktion in useState).
  // Danach aendert er sich nicht mehr, auch wenn der state geloescht wird.
  const [startTrainer] = useState<Trainer | null>(() => {
    const state = location.state as { trainerId?: string } | null;
    return trainerListe.find((t) => t.id === state?.trainerId) ?? null;
  });

  // Mit Trainer gleich als Training vorausfuellen, sonst leer
  const [entwurf, setEntwurf] = useState<Buchungsentwurf>(() =>
    startTrainer ? { ...leererEntwurf, art: 'training', trainerId: startTrainer.id } : leererEntwurf
  );

  // meine eigenen Buchungen (am Anfang leer)
  const [buchungen, setBuchungen] = useState<Buchung[]>([]);

  // Vorschlaege von Bruno zum Anklicken
  const [kacheln, setKacheln] = useState<Kachel[]>([]);

  // Buchungen von allen anderen + meine (fuer die Pruefungen)
  const alleBuchungen = [...belegungMock, ...buchungen];

  // Wettervorhersage von der Wetter-API (loading / success / error)
  const { wetter, status: wetterStatus, neuLaden: wetterNeuLaden } = useWetter();

  // Chat mit Bruno ist jetzt hier, damit Bruno auch meine Buchungen kennt
  const { nachrichten, isStreaming, fehler, sendeNachricht, zuruecksetzen } = useAI({
    systemPrompt: erstelleBrunoPrompt(buchungen, wetter, wetterStatus),
    // wenn Bruno fertig ist, seinen Datenblock in den Entwurf uebernehmen
    onAntwortFertig: (antwort) => {
      // neue Kacheln (oder keine) von Bruno
      setKacheln(leseKacheln(antwort));

      const daten = leseDatenblock(antwort);
      if (daten) {
        // vorher wurde zusammengefuehrt ({ ...prev, ...daten }), dabei sind aber alte
        // Sachen haengen geblieben (z.B. Trainer, obwohl man jetzt spielen will).
        // Darum jetzt komplett ersetzen, Bruno schickt immer alles mit.
        const neu: Buchungsentwurf = { ...leererEntwurf, ...daten };

        // was nicht zur Art passt, sicherheitshalber rausnehmen
        if (neu.art === 'training') {
          neu.spielform = null;
        } else {
          neu.trainerId = null;
          neu.geraete = [];
        }
        setEntwurf(neu);
      }
    },
  });

  const handleBuchen = (): void => {
    // dieselbe Pruefung wie beim Button (gibt es jetzt nur noch einmal)
    if (!istVollstaendig(entwurf)) {
      return;
    }

    const platz = plaetze.find((p) => p.id === entwurf.platzId);

    // pruefen ob wirklich alles frei ist (Buchungen von allen + meine)
    const meldung = pruefeEntwurf(entwurf, alleBuchungen, wetter);
    if (meldung) {
      // statt roter Meldung sagen wir es Bruno, der sucht dann was anderes
      sendeNachricht(
        `Die Buchung hat nicht geklappt: ${platz?.name} am ${formatiereDatumMitTag(entwurf.datum)} um ${formatiereUhrzeit(entwurf.uhrzeit)} – ${meldung}`
      );
      return;
    }

    // naechste freie Nummer (hoechste id + 1)
    const neueId = buchungen.length > 0 ? Math.max(...buchungen.map((b) => b.id)) + 1 : 1;

    const neueBuchung: Buchung = {
      id: neueId,
      art: entwurf.art,
      datum: entwurf.datum,
      uhrzeit: entwurf.uhrzeit,
      platzId: entwurf.platzId,
      namen: entwurf.namen,
      geraete: entwurf.geraete,
    };
    if (entwurf.trainerId) {
      neueBuchung.trainerId = entwurf.trainerId;
    }

    setBuchungen([...buchungen, neueBuchung]);
    setEntwurf(leererEntwurf);

    // Bruno Bescheid sagen, dass gebucht wurde
    let text = `Ich habe gerade gebucht: ${platz?.name} am ${formatiereDatumMitTag(neueBuchung.datum)}`;
    text += ` um ${formatiereUhrzeit(neueBuchung.uhrzeit)} (${formatiereArt(neueBuchung.art)})`;
    text += ` für ${neueBuchung.namen.join(', ')}.`;
    sendeNachricht(text);
  };

  // "Neues Match": Chat, Entwurf und Kacheln leeren
  const handleNeuesMatch = (): void => {
    zuruecksetzen();
    setEntwurf(leererEntwurf);
    setKacheln([]);
  };

  // wenn man selber was tippt, sind die alten Kacheln nicht mehr aktuell
  const handleSenden = async (text: string): Promise<void> => {
    setKacheln([]);
    await sendeNachricht(text);
  };

  // Klick auf eine Kachel: in den Entwurf eintragen und Bruno Bescheid sagen
  const handleKachelKlick = (kachel: Kachel): void => {
    const neu: Buchungsentwurf = { ...entwurf };
    let text = 'Ich nehme: ';

    if (kachel.typ === 'art') {
      neu.art = kachel.art;
      if (kachel.art === 'training') {
        neu.spielform = null;
      } else {
        neu.trainerId = null;
        neu.geraete = [];
      }
      text += formatiereArt(kachel.art);
    } else if (kachel.typ === 'spielform') {
      neu.spielform = kachel.spielform;
      text += formatiereSpielform(kachel.spielform);
    } else if (kachel.typ === 'termin') {
      neu.datum = kachel.datum;
      neu.uhrzeit = kachel.uhrzeit;
      neu.platzId = kachel.platzId;
      const platz = plaetze.find((p) => p.id === kachel.platzId);
      text += `${platz?.name} am ${formatiereDatumMitTag(kachel.datum)} um ${formatiereUhrzeit(kachel.uhrzeit)}`;
    } else if (kachel.typ === 'trainer') {
      neu.trainerId = kachel.trainerId;
      const trainer = trainerListe.find((t) => t.id === kachel.trainerId);
      text += trainer ? `Trainer ${trainer.name}` : 'ohne Trainer';
    } else {
      // Geraete nur an- und abwaehlen, Bruno bekommt erst bei "Fertig" Bescheid
      if (neu.geraete.includes(kachel.geraetId)) {
        neu.geraete = neu.geraete.filter((id) => id !== kachel.geraetId);
      } else {
        neu.geraete = [...neu.geraete, kachel.geraetId];
      }
      setEntwurf(neu);
      return;
    }

    setEntwurf(neu);
    handleSenden(text);
  };

  // "Fertig" bei den Geraeten: jetzt Bruno sagen, welche es sind
  const handleGeraeteFertig = (): void => {
    if (entwurf.geraete.length === 0) {
      handleSenden('Ich nehme: keine Geräte');
      return;
    }
    const namen = geraete.filter((g) => entwurf.geraete.includes(g.id)).map((g) => g.name);
    handleSenden(`Ich nehme die Geräte: ${namen.join(', ')}`);
  };

  // Am Anfang (leerer Chat) gleich Spielen oder Training anbieten, ohne Bruno zu fragen
  const startKacheln: Kachel[] = [
    { typ: 'art', art: 'spielen' },
    { typ: 'art', art: 'training' },
  ];
  const angezeigteKacheln =
    nachrichten.length === 0 ? startKacheln : ergaenzeKacheln(kacheln, entwurf, alleBuchungen, wetter);

  const handleStornieren = (id: number): void => {
    setBuchungen(buchungen.filter((b) => b.id !== id));
  };

  // handleSenden ist bei jedem Rendern eine neue Funktion. Damit der Effekt unten nicht
  // jedes Mal neu startet, merken wir uns immer die aktuelle Version in einem Ref.
  const handleSendenRef = useRef(handleSenden);
  useEffect(() => {
    handleSendenRef.current = handleSenden;
  });

  // Merker, damit die Nachricht nur einmal geschickt wird
  // (im StrictMode laeuft useEffect beim Entwickeln zweimal)
  const trainerSchonGesendet = useRef<boolean>(false);

  // Kommt man mit einem Trainer von der Trainerseite: Bruno einmal Bescheid sagen.
  // startTrainer und navigate aendern sich nicht, der Effekt laeuft also nur am Anfang.
  useEffect(() => {
    if (!startTrainer || trainerSchonGesendet.current) return;
    trainerSchonGesendet.current = true;

    handleSendenRef.current(`Ich möchte ein Training mit ${startTrainer.name} buchen.`);

    // state wieder loeschen, sonst kommt die Nachricht beim Neuladen nochmal
    navigate('.', { replace: true, state: null });
  }, [startTrainer, navigate]);

  return (
    <section>
      <h2>Platz buchen</h2>
      <p>
        Sag unserem Platzwart Bruno, wann du spielen oder trainieren willst. Er
        trägt alles bei "Deine Buchung" ein, du musst nur noch auf "Jetzt buchen" klicken.
      </p>
      <div className='buchung-layout'>
        <Chatbox
          nachrichten={nachrichten}
          isStreaming={isStreaming}
          fehler={fehler}
          onSenden={handleSenden}
          onZuruecksetzen={handleNeuesMatch}
        >
          <KachelListe
            kacheln={angezeigteKacheln}
            entwurf={entwurf}
            alleBuchungen={alleBuchungen}
            wetter={wetter}
            onKlick={handleKachelKlick}
            onGeraeteFertig={handleGeraeteFertig}
          />
        </Chatbox>
        <div className='buchung-seite'>
          <BuchungsEntwurf entwurf={entwurf} onBuchen={handleBuchen} isStreaming={isStreaming} />
          <div>
            <h3>Wetter</h3>
            <WetterLeiste wetter={wetter} status={wetterStatus} onNeuLaden={wetterNeuLaden} />
          </div>
          <BuchungsListe buchungen={buchungen} onStornieren={handleStornieren} />
        </div>
      </div>
    </section>
  );
}

export default PlatzBuchung;