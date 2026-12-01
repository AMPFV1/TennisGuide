// Stammdaten des Vereins. Der Standort bestimmt, für welchen Ort die Wettervorhersage geladen wird.
// (Der Verein ist fiktiv, als Ort dient Wien.)
export const verein = {
  name: 'TC Netzroller',
  ort: 'Wien',
  breite: 48.21, // Breitengrad
  laenge: 16.37, // Längengrad
  zeitzone: 'Europe/Vienna',
} as const;
