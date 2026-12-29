
const questionBank = {
  // ==========================================
  // 1–4-SINFLAR
  // ==========================================
  primary: [
    {
      question: "28 + 17 ning qiymatini toping.",
      options: ["43", "45", "46", "47"],
    },
    {
      question: "$6 \\times 7 - 8$ ifodaning qiymati nechaga teng?",
      options: ["32", "34", "36", "40"],
    },
    {
      question: "Ketma-ketlikni davom ettiring: $3, 6, 12, 24, \\ldots$",
      options: ["36", "42", "48", "50"],
    },
    {
      question: "5 ta qutining har birida 4 tadan qalam bor. Jami nechta qalam bor?",
      options: ["9", "15", "20", "25"],
    },
    {
      question: "100 dan 27 va 18 sonlarining yig‘indisini ayiring.",
      options: ["45", "55", "65", "75"],
    },
    {
      question: "Tomoni 6 cm bo‘lgan kvadratning perimetrini toping.",
      diagram: {
        type: "rectangle",
        widthLabel: "6 cm",
        heightLabel: "6 cm",
        insideLabel: "P = ?",
      },
      options: ["12 cm", "18 cm", "24 cm", "36 cm"],
    },
    {
      question: "Soat 9:20 ni ko‘rsatmoqda. 2 soat 35 daqiqadan keyin soat necha bo‘ladi?",
      options: ["11:45", "11:55", "12:05", "12:15"],
    },
    {
      question: "20 sonining $\\dfrac{3}{4}$ qismini toping.",
      options: ["10", "12", "15", "18"],
    },
    {
      question: "Ketma-ketlikdagi keyingi sonni toping: $2, 5, 8, 11, \\ldots$",
      options: ["12", "13", "14", "15"],
    },
    {
      question: "48 ta konfet 6 nafar bolaga teng taqsimlandi. Har bir bola nechtadan konfet oldi?",
      options: ["6", "7", "8", "9"],
    },
    {
      question: "Uzunligi 7 cm, eni 4 cm bo‘lgan to‘g‘ri to‘rtburchakning yuzini toping.",
      diagram: {
        type: "rectangle",
        widthLabel: "7 cm",
        heightLabel: "4 cm",
        insideLabel: "S = ?",
      },
      options: ["11 cm²", "22 cm²", "28 cm²", "32 cm²"],
    },
    {
      question: "Qaysi sonni 125 ga qo‘shsak, 200 hosil bo‘ladi?",
      options: ["65", "70", "75", "85"],
    },
    {
      question: "Ketma-ketlikni davom ettiring: $4, 9, 16, 25, \\ldots$",
      options: ["30", "32", "36", "49"],
    },
    {
      question: "3 ta mushukning har biri 3 tadan sichqon tutdi. Jami nechta sichqon tutilgan?",
      options: ["6", "8", "9", "12"],
    },
    {
      question: "2 ta o‘nlik va 5 ta birlikdan qaysi son hosil bo‘ladi?",
      options: ["15", "20", "25", "52"],
    },
    {
      question: "36 sonining yarmini toping.",
      options: ["16", "18", "20", "22"],
    },
    {
      question: "Tomonlari 5 cm, 5 cm va 6 cm bo‘lgan uchburchak perimetrini toping.",
      diagram: {
        type: "triangle",
        leftLabel: "5 cm",
        rightLabel: "5 cm",
        baseLabel: "6 cm",
      },
      options: ["15 cm", "16 cm", "17 cm", "18 cm"],
    },
    {
      question: "$8 \\times \\square = 72$. Katak o‘rnidagi sonni toping.",
      options: ["7", "8", "9", "10"],
    },
    {
      question: "Ketma-ketlikni davom ettiring: $1, 2, 4, 7, 11, \\ldots$",
      options: ["14", "15", "16", "17"],
    },
    {
      question: "180 daqiqa necha soatga teng?",
      options: ["2", "3", "4", "5"],
    },
  ],

  // ==========================================
  // 5–8-SINFLAR
  // ==========================================
  middle: [
    {
      question: "Hisoblang: $\\dfrac{3}{5} + \\dfrac{1}{5}$",
      options: ["$\\dfrac{2}{5}$", "$\\dfrac{3}{10}$", "$\\dfrac{4}{5}$", "$1$"],
    },
    {
      question: "200 sonining 15 foizi nechaga teng?",
      options: ["15", "20", "30", "40"],
    },
    {
      question: "$2x + 7 = 25$ tenglamani yeching.",
      options: ["7", "8", "9", "10"],
    },
    {
      question: "Ketma-ketlikni davom ettiring: $2, 6, 12, 20, 30, \\ldots$",
      options: ["36", "40", "42", "44"],
    },
    {
      question: "$64$ sonining $\\dfrac{3}{4}$ qismini toping.",
      options: ["32", "40", "48", "52"],
    },
    {
      question: "Uzunligi 12 cm va eni 7 cm bo‘lgan to‘g‘ri to‘rtburchak perimetrini toping.",
      diagram: {
        type: "rectangle",
        widthLabel: "12 cm",
        heightLabel: "7 cm",
        insideLabel: "P = ?",
      },
      options: ["19 cm", "28 cm", "38 cm", "84 cm"],
    },
    {
      question: "Ikki sonning nisbati $2 : 3$. Ularning yig‘indisi 40 ga teng. Kichik sonni toping.",
      options: ["12", "16", "20", "24"],
    },
    {
      question: "6, 8, 10 va 12 sonlarining o‘rta arifmetigini toping.",
      options: ["8", "9", "10", "11"],
    },
    {
      question: "80 sonining 0,25 qismini toping.",
      options: ["15", "20", "25", "30"],
    },
    {
      question: "$x^2 = 81$ tenglamaning musbat ildizini toping.",
      options: ["7", "8", "9", "10"],
    },
    {
      question: "Uchburchakning ikki burchagi $50^\\circ$ va $60^\\circ$. Uchinchi burchagini toping.",
      diagram: {
        type: "triangle",
        angleLeft: "50°",
        angleRight: "60°",
        angleTop: "x = ?",
      },
      options: ["60°", "70°", "80°", "90°"],
    },
    {
      question: "$5!$ ifodaning qiymatini toping.",
      options: ["25", "60", "100", "120"],
    },
    {
      question: "$2^5$ ning qiymatini toping.",
      options: ["16", "24", "32", "64"],
    },
    {
      question: "150 sonining 40 foizini toping.",
      options: ["45", "50", "60", "75"],
    },
    {
      question: "$7x - 4 = 31$ tenglamani yeching.",
      options: ["4", "5", "6", "7"],
    },
    {
      question: "Kvadrat perimetri 36 cm. Uning yuzini toping.",
      diagram: {
        type: "rectangle",
        widthLabel: "a = ?",
        heightLabel: "a",
        insideLabel: "P = 36 cm",
      },
      options: ["36 cm²", "64 cm²", "81 cm²", "100 cm²"],
    },
    {
      question: "Ketma-ketlikni davom ettiring: $1, 4, 9, 16, 25, \\ldots$",
      options: ["30", "32", "36", "49"],
    },
    {
      question: "Qutida 3 ta qizil va 7 ta ko‘k shar bor. Tasodifan olingan sharning qizil bo‘lish ehtimoli qancha?",
      options: ["$\\dfrac{3}{7}$", "$\\dfrac{7}{10}$", "$\\dfrac{3}{10}$", "$\\dfrac{1}{2}$"],
    },
    {
      question: "$\\dfrac{3}{4}$ ni $\\dfrac{1}{2}$ ga bo‘ling.",
      options: ["$\\dfrac{3}{8}$", "$\\dfrac{1}{2}$", "$\\dfrac{3}{2}$", "$\\dfrac{2}{3}$"],
    },
    {
      question: "$x = 4$ va $y = 2$ bo‘lsa, $2x + 3y$ ifodaning qiymatini toping.",
      options: ["10", "12", "14", "16"],
    },
  ],

  // ==========================================
  // 9–11-SINFLAR
  // ==========================================
  senior: [
    {
      question: "$x^2 - 5x + 6 = 0$ tenglamaning ildizlarini toping.",
      options: ["1 va 6", "2 va 3", "-2 va -3", "3 va 5"],
    },
    {
      question: "Arifmetik progressiyada $a_1 = 5$, $d = 3$. $a_{10}$ ni toping.",
      options: ["29", "30", "32", "35"],
    },
    {
      question: "$x^2 - 6x + 5 = 0$ tenglamaning ildizlarini toping.",
      options: ["1 va 5", "2 va 4", "-1 va -5", "3 va 5"],
    },
    {
      question: "$2^x = 32$ tenglamani yeching.",
      options: ["3", "4", "5", "6"],
    },
    {
      question: "$\\sin 30^\\circ$ ning qiymatini toping.",
      options: ["0", "$\\dfrac{1}{2}$", "$\\dfrac{\\sqrt{2}}{2}$", "1"],
    },
    {
      question: "$\\log_2 32$ ning qiymatini toping.",
      options: ["3", "4", "5", "6"],
    },
    {
      question: "Radiusi 3 cm bo‘lgan aylananing yuzini toping.",
      diagram: {
        type: "circle",
        radiusLabel: "r = 3 cm",
      },
      options: ["$3\\pi$ cm²", "$6\\pi$ cm²", "$9\\pi$ cm²", "$12\\pi$ cm²"],
    },
    {
      question: "$x + y = 10$ va $x - y = 2$ sistema yechimini toping.",
      options: [
        "$x = 5,\\ y = 5$",
        "$x = 6,\\ y = 4$",
        "$x = 7,\\ y = 3$",
        "$x = 8,\\ y = 2$",
      ],
    },
    {
      question: "Geometrik progressiyada $3, 6, 12, 24, \\ldots$ ketma-ketlik berilgan. $a_7$ ni toping.",
      options: ["96", "128", "192", "256"],
    },
    {
      question: "Tomonlari 13 cm, 14 cm va 15 cm bo‘lgan uchburchak yuzini toping.",
      diagram: {
        type: "triangle",
        leftLabel: "13 cm",
        rightLabel: "15 cm",
        baseLabel: "14 cm",
      },
      options: ["72 cm²", "80 cm²", "84 cm²", "90 cm²"],
    },
    {
      question: "Ikkita kubik tashlanganda yig‘indi 7 bo‘lish ehtimoli qancha?",
      options: ["$\\dfrac{1}{3}$", "$\\dfrac{1}{6}$", "$\\dfrac{1}{9}$", "$\\dfrac{1}{12}$"],
    },
    {
      question: "$x^2 - 7x + 10 = 0$ tenglamaning ildizlari yig‘indisini toping.",
      options: ["5", "6", "7", "10"],
    },
    {
      question: "$3x - 2 = 2x + 9$ tenglamani yeching.",
      options: ["9", "10", "11", "12"],
    },
    {
      question: "$\\dfrac{1}{\\dfrac{1}{2} + \\dfrac{1}{3}}$ ifodaning qiymatini toping.",
      options: [
        "$\\dfrac{5}{6}$",
        "$\\dfrac{6}{5}$",
        "$\\dfrac{2}{5}$",
        "$\\dfrac{3}{2}$",
      ],
    },
    {
      question: "$2^3 \\times 3^2$ ifodaning qiymatini toping.",
      options: ["36", "54", "72", "81"],
    },
    {
      question: "To‘g‘ri burchakli uchburchakning katetlari 6 cm va 8 cm. Gipotenuzasini toping.",
      diagram: {
        type: "right_triangle",
        heightLabel: "6 cm",
        baseLabel: "8 cm",
        hypotenuseLabel: "c = ?",
      },
      options: ["9 cm", "10 cm", "12 cm", "14 cm"],
    },
    {
      question: "240 000 so‘mlik mahsulotga 25% chegirma berildi. Yangi narx qancha?",
      options: ["160 000", "170 000", "180 000", "200 000"],
    },
    {
      question: "Diametri 10 cm bo‘lgan aylana uzunligini toping.",
      diagram: {
        type: "circle",
        diameterLabel: "d = 10 cm",
      },
      options: ["$5\\pi$ cm", "$10\\pi$ cm", "$20\\pi$ cm", "$100\\pi$ cm"],
    },
    {
      question: "$1 + 2 + 3 + \\ldots + n = 210$ bo‘lsa, $n$ ni toping.",
      options: ["18", "19", "20", "21"],
    },
    {
      question: "$f(x) = x^2 - 2x$ bo‘lsa, $f(3)$ ni toping.",
      options: ["1", "2", "3", "5"],
    },
  ],
};

module.exports = questionBank;
