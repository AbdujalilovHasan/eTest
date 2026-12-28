import { Clock, AlertTriangle } from "lucide-react";

export default function Timer({ seconds }) {
  const safeSeconds = Math.max(0, seconds);
  const minutes = Math.floor(safeSeconds / 60);
  const remainingSeconds = safeSeconds % 60;
  const isWarning = safeSeconds <= 300;

  return (
    <div
      className={`flex items-center justify-center gap-3 rounded-2xl border px-5 py-4 ${
        isWarning
          ? "border-red-200 bg-red-50 text-red-600"
          : "border-blue-100 bg-blue-50 text-[#5868bd]"
      }`}
    >
      {isWarning ? <AlertTriangle size={23} /> : <Clock size={23} />}

      <div>
        <p className="text-[10px] font-semibold tracking-widest">
          {isWarning ? "VAQT TUGAMOQDA" : "QOLGAN VAQT"}
        </p>

        <p className="font-mono text-2xl font-bold tabular-nums">
          {String(minutes).padStart(2, "0")}:
          {String(remainingSeconds).padStart(2, "0")}
        </p>
      </div>
    </div>
  );
}