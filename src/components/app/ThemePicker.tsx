import { useTheme, type Theme } from "@/lib/theme";

const OPTS: { id: Theme; label: string; sw: string }[] = [
  { id: "light", label: "Tema Light", sw: "linear-gradient(135deg,#F8FAFC 50%,#6366F1 50%)" },
  { id: "dark", label: "Tema Dark", sw: "linear-gradient(135deg,#1E293B 50%,#22D3EE 50%)" },
  { id: "orange", label: "Tema Orange", sw: "linear-gradient(135deg,#FFF7F0 50%,#FF5722 50%)" },
];

export function ThemePicker() {
  const [theme, setTheme] = useTheme();
  return (
    <div role="radiogroup" aria-label="Tema" className="flex items-center gap-1 rounded-full border border-border bg-card p-1 backdrop-blur-md">
      {OPTS.map((o) => (
        <button key={o.id} type="button" role="radio" aria-checked={theme === o.id} aria-label={o.label} title={o.label} onClick={() => setTheme(o.id)}
          className={`size-7 rounded-full border border-border transition-transform ${theme === o.id ? "scale-110 ring-2 ring-primary ring-offset-2 ring-offset-background" : "hover:scale-105"}`}
          style={{ background: o.sw }} />
      ))}
    </div>
  );
}
