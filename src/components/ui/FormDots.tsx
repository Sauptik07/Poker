export default function FormDots({ form }: { form: ("W" | "L" | "P")[] }) {
  return (
    <div className="flex gap-1">
      {form.map((f, i) => (
        <span
          key={i}
          title={f === "W" ? "Win" : f === "L" ? "Loss" : "Even"}
          className={`flex h-4 w-4 items-center justify-center rounded-[5px] text-[9px] font-black ${
            f === "W" ? "bg-win-400/90 text-ink-950" : f === "L" ? "bg-loss-400/85 text-ink-950" : "bg-white/20 text-white"
          }`}
        >
          {f}
        </span>
      ))}
    </div>
  );
}
