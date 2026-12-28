import {
  BookOpen,
  Clock,
  ClipboardList,
  ShieldCheck,
  ArrowRight,
} from "lucide-react";

export default function TestIntro({ student, onStart }) {
  return (
    <main className="flex min-h-screen items-center justify-center bg-[#f1f3f9] p-5">
      <div className="w-full max-w-2xl overflow-hidden rounded-3xl bg-white shadow-xl shadow-slate-200/60">
        <div className="bg-gradient-to-br from-[#526bc3] to-[#6975c9] px-8 py-10 text-center text-white">
          <div className="mx-auto mb-5 flex h-16 w-16 items-center justify-center rounded-2xl border border-white/20 bg-white/15">
            <BookOpen size={32} />
          </div>

          <p className="text-xs font-semibold tracking-[3px] text-white/70">
            QISHKI OLIMPIADA
          </p>

          <h1 className="mt-4 text-3xl font-bold">Testga xush kelibsiz!</h1>

          <p className="mt-3 text-sm text-white/75">
            Bilimingizni namoyon etish vaqti keldi.
          </p>
        </div>

        <div className="p-7 sm:p-10">
          <div className="mb-7 rounded-2xl bg-blue-50 p-5">
            <p className="text-xs font-medium text-slate-500">ISHTIROKCHI</p>

            <h2 className="mt-2 text-xl font-bold text-slate-800">
              {student?.firstName} {student?.lastName}
            </h2>

            <p className="mt-1 text-sm text-slate-500">
              {student?.grade}-sinf o‘quvchisi
            </p>
          </div>

          <h2 className="mb-5 text-lg font-bold text-slate-800">
            Test haqida ma'lumot
          </h2>

          <div className="grid grid-cols-2 gap-3">
            <div className="rounded-xl border border-slate-100 p-4">
              <ClipboardList className="mb-3 text-[#6074c6]" size={23} />
              <p className="text-2xl font-bold text-slate-800">20</p>
              <p className="mt-1 text-xs text-slate-500">Savollar soni</p>
            </div>

            <div className="rounded-xl border border-slate-100 p-4">
              <Clock className="mb-3 text-[#6074c6]" size={23} />
              <p className="text-2xl font-bold text-slate-800">30:00</p>
              <p className="mt-1 text-xs text-slate-500">Ajratilgan vaqt</p>
            </div>

            <div className="rounded-xl border border-slate-100 p-4">
              <ShieldCheck className="mb-3 text-[#6074c6]" size={23} />
              <p className="text-base font-bold text-slate-800">1 marta</p>
              <p className="mt-1 text-xs text-slate-500">Urinish imkoniyati</p>
            </div>

            <div className="rounded-xl border border-slate-100 p-4">
              <BookOpen className="mb-3 text-[#6074c6]" size={23} />
              <p className="text-base font-bold text-slate-800">20 ta</p>
              <p className="mt-1 text-xs text-slate-500">Test topshirig‘i</p>
            </div>
          </div>

          <div className="my-7 rounded-xl border border-amber-200 bg-amber-50 p-4">
            <p className="text-sm font-bold text-amber-900">
              Muhim eslatma — test topshirish tartibi
            </p>

            <ul className="mt-3 space-y-2 text-xs leading-5 text-amber-800">
              <li>
                • Testni boshlash tugmasini bosganingizdan so‘ng 30 daqiqalik
                vaqt hisobi boshlanadi.
              </li>
              <li>
                • Test jami 20 ta savoldan iborat. Har bir savol uchun faqat
                bitta javob variantini tanlang.
              </li>
              <li>
                • Tanlangan javoblaringiz avtomatik saqlanadi. Sahifa yangilansa
                ham testni davom ettirishingiz mumkin.
              </li>
              <li>
                • Ajratilgan vaqt tugashi bilan test avtomatik yakunlanadi.
              </li>
              <li>
                • Testni yakunlaganingizdan so‘ng natijangiz tizimga yuboriladi.
              </li>
              <li>
                • Har bir ishtirokchiga testni faqat bir marta topshirish
                imkoniyati beriladi. Qayta topshirish yoki yangi urinish
                imkoniyati mavjud emas.
              </li>
              <li>
                • Testni boshlashdan oldin barcha shartlar bilan diqqat bilan
                tanishib chiqing.
              </li>
            </ul>

            <div className="mt-4 rounded-lg border border-amber-300 bg-amber-100/70 p-3">
              <p className="text-xs font-bold text-amber-900">Diqqat!</p>
              <p className="mt-1 text-xs leading-5 text-amber-800">
                «Testni boshlash» tugmasini bosish orqali siz test topshirish
                tartibi va shartlari bilan tanishganingizni tasdiqlaysiz.
              </p>
            </div>
          </div>

          <button
            onClick={onStart}
            className="group flex w-full items-center justify-center gap-3 rounded-full bg-[#5868bd] py-4 font-semibold text-white shadow-lg shadow-blue-200 transition hover:-translate-y-0.5 hover:bg-[#4658ac]"
          >
            Testni boshlash
            <ArrowRight
              size={19}
              className="transition-transform group-hover:translate-x-1"
            />
          </button>

          <p className="mt-4 text-center text-xs text-slate-400">
            SERGELI 55-MAKTAB · QISHKI OLIMPIADA
          </p>
        </div>
      </div>
    </main>
  );
}