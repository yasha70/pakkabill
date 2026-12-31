// A text in English and Hindi; home.css shows the one for the chosen language.
export function T({ en, hi }) {
  return (
    <>
      <span data-l="en">{en}</span>
      <span data-l="hi">{hi}</span>
    </>
  );
}
