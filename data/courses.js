/* =====================================================================
   PÔLCHE ACADEMIA COURSES
   Course names, schedules and descriptions only. Fees are NOT kept in
   this public file: they are in the Pôlche database (table academia_fees)
   and are shown to an applicant only at the last step of the application.
   "code" must match the course codes in that table.
   ===================================================================== */

var POLCHE_ACADEMIA = {
  applicationsOpen: "1 March 2027",
  firstCourses: "July 2027 (MD1 and AI1)",
  scholarshipNote: "Pôlche Academia Scholarships, covering a portion of the fee, are available for deserving candidates. Overseas students from low- and middle-income countries are encouraged to apply.",
  feeNote: "Inaugural fees for our first intake are shown at the end of your application, before you pay.",
  seatNote: "Seats may fill quickly, and numbers in each class are limited. Please message or email Pôlche Academia to check seat availability before you apply.",

  programmes: [
    {
      title: "Certification in Molecular Diagnostics and Precision Oncology",
      code: "MDCERT",
      note: "All three molecular courses. Saturdays, 6:00 to 8:00 PM IST, live online and recorded.",
      courses: [
        { code: "MD1", title: "Molecular Oncodiagnostics", length: "13 weeks · 13 two-hour sessions", term: "January term",
          summary: "How cancer arises at the molecular level, and the tests that detect it: PCR, digital PCR, IHC, FISH and sequencing, specimen handling, reading a molecular pathology report, and laboratory quality.",
          entry: "Entry course. A free primer is provided." },
        { code: "MD2", title: "Next-Generation Sequencing", length: "13 weeks · 13 two-hour sessions", term: "May term",
          summary: "Design, read and question an NGS test, from library to report: choosing the right test, quality metrics, variant classification, and explaining MSI, TMB, HRD, ctDNA and MRD.",
          entry: "Take MD1 first, or have equivalent experience." },
        { code: "MD3", title: "Molecular Tumour Boards and Precision Oncology", length: "13 weeks · 13 two-hour sessions", term: "September term",
          summary: "Turn a molecular result into the right treatment decision: matching biomarkers to therapies, re-testing at progression, germline referral, finding clinical trials and leading a tumour board.",
          entry: "Take MD1 and MD2 first. Practising oncologists may join directly." }
      ]
    },
    {
      title: "Certification in AI and Precision Oncology",
      code: "AICERT",
      note: "All three AI courses. One weekday evening at 6:00 PM IST, live online and recorded. No coding needed.",
      courses: [
        { code: "AI1", title: "Basics of Machine Learning", length: "8 weeks · 8 sessions", term: "January term",
          summary: "What machine learning can and cannot do with health data: reading accuracy and AUC, spotting poor validation and bias, and building a simple model on a public cancer dataset.",
          entry: "Entry course for the AI track." },
        { code: "AI2", title: "Large Language Models", length: "8 weeks · 8 sessions", term: "May term",
          summary: "Using large language models safely and well in clinic, laboratory and research: prompting, grounding answers in trusted sources, checking outputs and protecting privacy.",
          entry: "AI1 helpful, not required." },
        { code: "AI3", title: "AI in Oncology Research and Practice", length: "8 weeks · 8 sessions", term: "September term",
          summary: "How AI is used across cancer research and clinical practice, and how to judge whether a tool is ready for patients.",
          entry: "AI1 and AI2 recommended." }
      ]
    }
  ],

  diploma: {
    code: "DIPLOMA", title: "Advanced Diploma in Precision Oncology and AI",
    note: "All six courses plus a supervised capstone project of about 90 learning hours. A Pôlche Academia professional diploma, not a university degree."
  },

  shortCourse: {
    code: "WEEK1", title: "1-week Molecular Diagnostics + 1-day hands-on workshop",
    note: "A one-week course followed by a one-day hands-on laboratory workshop, for students and partner colleges.",
    /* Workshop sites. To add a site, copy one line and change it. */
    sites: [
      { city: "Madurai", state: "Tamil Nadu",     admin: "Dr Suresh Govindan", org: "Pôlche Oncology, Madurai, Tamil Nadu" },
      { city: "Bhopal",  state: "Madhya Pradesh", admin: "Dr Amit Deshpande",  org: "Pôlche Oncology, Bhopal, Madhya Pradesh" }
    ],
    sitesNote: "Additional sites can be added for the 1-day hands-on workshop after an MOU is signed."
  },

  terms: [
    ["January to April", "MD1 Molecular Oncodiagnostics", "AI1 Basics of Machine Learning"],
    ["May to August", "MD2 Next-Generation Sequencing", "AI2 Large Language Models"],
    ["September to December", "MD3 Molecular Tumour Boards and Precision Oncology", "AI3 AI in Oncology Research and Practice"]
  ]
};
