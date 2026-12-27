// src/komponenten/Navigation.tsx
// Kopfbereich mit Menue fuer die Seiten
import { NavLink } from 'react-router-dom';

function Navigation(): React.JSX.Element {
  // NavLink bekommt die Klasse 'aktiv', wenn die Seite gerade offen ist
  const linkKlasse = ({ isActive }: { isActive: boolean }): string =>
    isActive ? 'aktiv' : '';

  return (
    <header className='seitenkopf'>
      <h1>
        <span aria-hidden='true'>🎾</span> TC Netzroller
      </h1>
      <nav aria-label='Hauptnavigation'>
        <ul>
          <li>
            <NavLink to='/' end className={linkKlasse}>
              Startseite
            </NavLink>
          </li>
          <li>
            <NavLink to='/plaetze' className={linkKlasse}>
              Platz buchen
            </NavLink>
          </li>
          <li>
            <NavLink to='/trainer' className={linkKlasse}>
              Trainer
            </NavLink>
          </li>
        </ul>
      </nav>
    </header>
  );
}

export default Navigation;
