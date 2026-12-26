// Platzhalter, solange eine per React.lazy nachgeladene Seite noch unterwegs ist
function Ladeanzeige(): React.JSX.Element {
  return (
    <p className='ladeanzeige' role='status'>
      Seite wird geladen …
    </p>
  );
}

export default Ladeanzeige;
