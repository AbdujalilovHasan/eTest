import { CheckCircle2 } from "lucide-react";
import ReactMarkdown from "react-markdown";
import remarkMath from "remark-math";
import rehypeKatex from "rehype-katex";
import "katex/dist/katex.min.css";

// Matematik matnlarni chiqarish
function MathText({ children, block = false }) {
  const Tag = block ? "div" : "span";

  return (
    <Tag
      className={
        block
          ? "overflow-x-auto text-center leading-relaxed"
          : "inline align-middle leading-relaxed"
      }
    >
      <ReactMarkdown
        remarkPlugins={[remarkMath]}
        rehypePlugins={[rehypeKatex]}
        components={{
          p: ({ children }) => <>{children}</>,
        }}
      >
        {String(children ?? "")}
      </ReactMarkdown>
    </Tag>
  );
}

// Geometrik chizmalar
function QuestionDiagram({ diagram }) {
  if (!diagram) return null;

  // To'rtburchak / Kvadrat
  if (diagram.type === "rectangle") {
    return (
      <svg viewBox="0 0 320 190" className="mx-auto w-full max-w-sm text-slate-700">
        <rect
          x="65"
          y="25"
          width="190"
          height="115"
          rx="2"
          fill="#3B82F6"
          fillOpacity="0.08"
          stroke="#3B82F6"
          strokeWidth="2.5"
        />

        {diagram.insideLabel && (
          <text
            x="160"
            y="88"
            textAnchor="middle"
            fontSize="16"
            fontWeight="600"
            fill="#1E3A8A"
          >
            {diagram.insideLabel}
          </text>
        )}

        {diagram.widthLabel && (
          <text
            x="160"
            y="165"
            textAnchor="middle"
            fontSize="14"
            fontWeight="500"
            fill="currentColor"
          >
            {diagram.widthLabel}
          </text>
        )}

        {diagram.heightLabel && (
          <text
            x="266"
            y="87"
            fontSize="14"
            fontWeight="500"
            fill="currentColor"
          >
            {diagram.heightLabel}
          </text>
        )}
      </svg>
    );
  }

  // To'g'ri burchakli uchburchak
  if (diagram.type === "right_triangle") {
    return (
      <svg viewBox="0 0 320 190" className="mx-auto w-full max-w-sm text-slate-700">
        <path
          d="M80 35 L80 145 L245 145 Z"
          fill="#3B82F6"
          fillOpacity="0.08"
          stroke="#3B82F6"
          strokeWidth="2.5"
          strokeLinejoin="round"
        />
        {/* 90° belgisi */}
        <path
          d="M80 127 L98 127 L98 145"
          fill="none"
          stroke="#3B82F6"
          strokeWidth="2"
        />

        {diagram.heightLabel && (
          <text x="68" y="95" textAnchor="end" fontSize="14" fontWeight="500" fill="currentColor">
            {diagram.heightLabel}
          </text>
        )}

        {diagram.baseLabel && (
          <text x="162" y="169" textAnchor="middle" fontSize="14" fontWeight="500" fill="currentColor">
            {diagram.baseLabel}
          </text>
        )}

        {diagram.hypotenuseLabel && (
          <text x="172" y="80" fontSize="15" fontWeight="600" fill="#1E3A8A">
            {diagram.hypotenuseLabel}
          </text>
        )}
      </svg>
    );
  }

  // Oddiy uchburchak (tomonlar yoki burchaklar bilan)
  if (diagram.type === "triangle") {
    return (
      <svg viewBox="0 0 320 195" className="mx-auto w-full max-w-sm text-slate-700">
        <path
          d="M160 25 L55 155 L265 155 Z"
          fill="#3B82F6"
          fillOpacity="0.08"
          stroke="#3B82F6"
          strokeWidth="2.5"
          strokeLinejoin="round"
        />

        {/* Tomon yozuvlari */}
        {diagram.leftLabel && (
          <text x="95" y="85" textAnchor="end" fontSize="14" fontWeight="500" fill="currentColor">
            {diagram.leftLabel}
          </text>
        )}
        {diagram.rightLabel && (
          <text x="225" y="85" textAnchor="start" fontSize="14" fontWeight="500" fill="currentColor">
            {diagram.rightLabel}
          </text>
        )}
        {diagram.baseLabel && (
          <text x="160" y="178" textAnchor="middle" fontSize="14" fontWeight="500" fill="currentColor">
            {diagram.baseLabel}
          </text>
        )}

        {/* Burchak yozuvlari */}
        {diagram.angleTop && (
          <text x="160" y="62" textAnchor="middle" fontSize="13" fontWeight="600" fill="#1E3A8A">
            {diagram.angleTop}
          </text>
        )}
        {diagram.angleLeft && (
          <text x="95" y="144" textAnchor="middle" fontSize="13" fontWeight="600" fill="#1E3A8A">
            {diagram.angleLeft}
          </text>
        )}
        {diagram.angleRight && (
          <text x="225" y="144" textAnchor="middle" fontSize="13" fontWeight="600" fill="#1E3A8A">
            {diagram.angleRight}
          </text>
        )}
      </svg>
    );
  }

  // Aylana (radius yoki diametr)
  if (diagram.type === "circle") {
    const isDiameter = Boolean(diagram.diameterLabel);

    return (
      <svg viewBox="0 0 320 190" className="mx-auto w-full max-w-sm text-slate-700">
        <circle
          cx="160"
          cy="95"
          r="65"
          fill="#3B82F6"
          fillOpacity="0.08"
          stroke="#3B82F6"
          strokeWidth="2.5"
        />

        {isDiameter ? (
          <>
            <line
              x1="95"
              y1="95"
              x2="225"
              y2="95"
              stroke="#3B82F6"
              strokeWidth="2.5"
              strokeDasharray="4 3"
            />
            <text
              x="160"
              y="84"
              textAnchor="middle"
              fontSize="14"
              fontWeight="600"
              fill="#1E3A8A"
            >
              {diagram.diameterLabel}
            </text>
          </>
        ) : (
          <>
            <line
              x1="160"
              y1="95"
              x2="225"
              y2="95"
              stroke="#3B82F6"
              strokeWidth="2.5"
            />
            <text
              x="192"
              y="84"
              textAnchor="middle"
              fontSize="14"
              fontWeight="600"
              fill="#1E3A8A"
            >
              {diagram.radiusLabel || ""}
            </text>
          </>
        )}

        <circle cx="160" cy="95" r="3.5" fill="#3B82F6" />
      </svg>
    );
  }

  return null;
}

export default function QuestionCard({
  question,
  questionNumber,
  selectedAnswer,
  onSelect,
}) {
  return (
    <div className="rounded-2xl border border-slate-100 bg-white p-5 shadow-sm sm:p-8">
      {/* Savol raqami */}
      <div className="mb-6 flex items-center justify-between">
        <span className="rounded-lg bg-blue-50 px-3 py-2 text-xs font-bold text-[#5868bd]">
          SAVOL {questionNumber}
        </span>

        <span className="text-xs text-slate-400">
          Bitta javobni tanlang
        </span>
      </div>

      {/* Savol matni */}
      <div className="mb-6 text-lg font-semibold leading-8 text-slate-800 sm:text-xl [&_.katex]:text-[1.12em]">
        <MathText>{question.question}</MathText>
      </div>

      {/* Chizma */}
      {question.diagram && (
        <div className="mb-7 rounded-xl border border-slate-100 bg-slate-50 p-4">
          <QuestionDiagram diagram={question.diagram} />
        </div>
      )}

      {/* Javob variantlari */}
      <div className="space-y-3">
        {question.options.map((option, index) => {
          const selected = selectedAnswer === index;

          return (
            <button
              key={index}
              type="button"
              onClick={() => onSelect(index)}
              aria-pressed={selected}
              className={`flex w-full items-center gap-4 rounded-xl border p-4 text-left transition duration-200 ${
                selected
                  ? "border-[#5868bd] bg-blue-50 text-[#5868bd] shadow-sm"
                  : "border-slate-200 bg-white text-slate-700 hover:border-blue-300 hover:bg-slate-50"
              }`}
            >
              <span
                className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-lg text-sm font-bold ${
                  selected
                    ? "bg-[#5868bd] text-white"
                    : "bg-slate-100 text-slate-500"
                }`}
              >
                {String.fromCharCode(65 + index)}
              </span>

              <span className="min-w-0 flex-1 text-base font-medium leading-7 [&_.katex]:text-[1.1em]">
                <MathText>{option}</MathText>
              </span>

              {selected && (
                <CheckCircle2
                  size={21}
                  className="shrink-0 text-[#5868bd]"
                />
              )}
            </button>
          );
        })}
      </div>
    </div>
  );
}