export type Mood = "idle" | "over" | "working" | "done";

export function Zipy({ mood }: { mood: Mood }) {
  const violet = "#6366F1", mint = "#10B981";
  return (
    <svg viewBox="0 0 160 150" className={`h-32 w-32 ${mood === "working" ? "" : "animate-float"} transition-transform duration-300 ${mood === "over" ? "scale-110" : ""}`} role="img" aria-label={`Zipy, o robô mascote, ${mood === "working" ? "convertendo seu arquivo" : mood === "done" ? "comemorando a conversão concluída" : mood === "over" ? "pronto para receber o arquivo" : "aguardando um arquivo"}`}>
      <ellipse cx="80" cy="142" rx="34" ry="5" fill="#0F172A" opacity="0.08" />
      <g className={mood === "working" ? "zipy-spin" : ""}>
        <line x1="80" y1="18" x2="80" y2="6" stroke="#334155" strokeWidth="3" strokeLinecap="round" />
        <circle cx="80" cy="5" r="4" fill={mood === "done" ? mint : violet} />
        <rect x="22" y="18" width="116" height="104" rx="52" fill="#FFFFFF" stroke="#334155" strokeWidth="3" />
        <rect x="16" y="58" width="8" height="24" rx="4" fill="#334155" />
        <rect x="136" y="58" width="8" height="24" rx="4" fill="#334155" />
        <rect x="38" y="44" width="84" height="48" rx="24" fill="#1E293B" />
        {mood === "done" ? (
          <g stroke={mint} strokeWidth="5" fill="none" strokeLinecap="round" strokeLinejoin="round">
            <path d="M52 72 L62 62 L72 72" /><path d="M88 72 L98 62 L108 72" />
          </g>
        ) : mood === "working" ? (
          <g stroke={violet} strokeWidth="4" strokeLinecap="round"><line x1="52" y1="68" x2="72" y2="68" /><line x1="88" y1="68" x2="108" y2="68" stroke={mint} /></g>
        ) : (
          <g>
            <circle className="zipy-eye" cx="62" cy="68" r={mood === "over" ? 11 : 8} fill={violet} />
            <circle className="zipy-eye" cx="98" cy="68" r={mood === "over" ? 11 : 8} fill={mint} />
            <circle cx="65" cy="64" r="2.5" fill="#fff" /><circle cx="101" cy="64" r="2.5" fill="#fff" />
          </g>
        )}
        <path d={mood === "over" ? "M68 104 Q80 114 92 104" : "M72 106 Q80 110 88 106"} stroke="#334155" strokeWidth="3" fill="none" strokeLinecap="round" />
      </g>
    </svg>
  );
}
