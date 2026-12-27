
import { GraduationCap, Trophy } from "lucide-react";

export default function TestHeader({
  student,
  currentQuestion,
  totalQuestions,
}) {
  return (
    <header className="flex flex-col gap-4 rounded-2xl border border-slate-100 bg-white p-5 shadow-sm sm:flex-row sm:items-center sm:justify-between">

      <div className="flex items-center gap-3">
        <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-[#5868bd] text-white">
          <Trophy size={23} />
        </div>

        <div>
          <h1 className="font-bold text-slate-800">
            QISHKI OLIMPIADA
          </h1>
          <p className="text-xs text-slate-400">
            Sergeli tumani 55-maktab
          </p>
        </div>
      </div>

      <div className="flex items-center justify-between gap-4">
        <div className="flex items-center gap-2">
          <GraduationCap size={20} className="text-[#5868bd]" />
          <div>
            <p className="text-sm font-semibold text-slate-700">
              {student?.firstName} {student?.lastName}
            </p>
            <p className="text-xs text-slate-400">
              {student?.grade}-sinf
            </p>
          </div>
        </div>

        <div className="rounded-xl bg-blue-50 px-4 py-2 text-center">
          <p className="text-lg font-bold text-[#5868bd]">
            {currentQuestion}/{totalQuestions}
          </p>
          <p className="text-[10px] text-slate-500">
            SAVOL
          </p>
        </div>
      </div>
    </header>
  );
}
