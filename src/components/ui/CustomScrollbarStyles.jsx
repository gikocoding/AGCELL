export default function CustomScrollbarStyles({ dark }) {
  const thumb = dark ? "#2f2f34" : "#d4d4d8";
  const thumbHover = dark ? "#52525b" : "#a1a1aa";
  const track = dark ? "#0B0B0D" : "#F8F7F4";

  const css = `
    html, body, .ag-scroll { scrollbar-width: thin; scrollbar-color: ${thumb} ${track}; }
    ::-webkit-scrollbar { width: 8px; height: 8px; }
    ::-webkit-scrollbar-track { background: ${track}; }
    ::-webkit-scrollbar-thumb { background: ${thumb}; border-radius: 9999px; border: 2px solid ${track}; }
    ::-webkit-scrollbar-thumb:hover { background: ${thumbHover}; }
  `;

  return <style>{css}</style>;
}
