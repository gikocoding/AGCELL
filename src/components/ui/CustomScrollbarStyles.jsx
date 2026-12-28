export default function CustomScrollbarStyles({ dark }) {
  const css = dark
    ? `html, body, .ag-scroll { scrollbar-width: thin; scrollbar-color: #D4AF37 #0B0B0D; }
       ::-webkit-scrollbar { width: 7px; height: 7px; }
       ::-webkit-scrollbar-track { background: #0B0B0D; }
       ::-webkit-scrollbar-thumb { background: linear-gradient(180deg, #6E5616 0%, #D4AF37 100%); border-radius: 9999px; border: 2px solid #0B0B0D; }
       ::-webkit-scrollbar-thumb:hover { background: linear-gradient(180deg, #D4AF37 0%, #F5D061 100%); }`
    : `html, body, .ag-scroll { scrollbar-width: thin; scrollbar-color: #B89328 #F1EFEA; }
       ::-webkit-scrollbar { width: 7px; height: 7px; }
       ::-webkit-scrollbar-track { background: #F1EFEA; }
       ::-webkit-scrollbar-thumb { background: linear-gradient(180deg, #D4AF37 0%, #B89328 100%); border-radius: 9999px; border: 2px solid #F1EFEA; }`;
  return <style>{css}</style>;
}
