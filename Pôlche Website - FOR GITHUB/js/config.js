/* =====================================================================
   PÔLCHE WEBSITE SETTINGS
   This is the only file you need to edit to switch things on.
   Change the text between the quotes, then save. Leave "" if not ready.
   ===================================================================== */

var POLCHE = {

  /* --- 1. Contact details shown across the website ------------------ */
  phone:        "+91 78100 39406",      // front desk (Jio, also the WhatsApp Business number)
  whatsapp:     "917810039406",         // WhatsApp Business number, digits only with country code
  email:        "info@polche.com",
  academiaEmail:"info@polche.com",
  academiaPhone:"",                     // Academia admissions phone; if empty, the front desk number is shown
  hours:        "Monday to Saturday, 8:00 AM to 6:00 PM",

  /* Grievance Officer under the Digital Personal Data Protection Act 2023 */
  grievanceName:  "Grievance Officer",
  grievanceEmail: "info@polche.com",   // grievances and data requests: subject line "Grievances"

  /* Registration number under the Tamil Nadu Private Clinical
     Establishments (Regulation) Act. Shown in the footer once filled in. */
  clinicalEstablishmentReg: "",
  gstin: "",

  /* Languages of the patient pages and WhatsApp. The first version is English only.
     Tamil is drafted but switched off. To switch it on later (after a native speaker
     and the lawyer have checked it): see backend/languages/README.md.            */
  languages: { en: "English" },

  /* --- 2. Database (Supabase). See the guide, Part 5. ---------------- */
  supabaseUrl: "",                      // e.g. "https://abcdxyz.supabase.co"
  supabaseKey: "",                      // the "publishable" or "anon" key

  /* --- 3. Secure payments (Razorpay). See the guide, Part 6. --------- */
  /* One Razorpay Payment Page where people enter their reference number
     and the amount the front desk confirmed. */
  payBillLink: "",                      // e.g. "https://rzp.io/rzp/polche-pay"

  /* Academia fees are no longer paid through fixed Payment Page links.
     Each applicant gets their own Razorpay link for the exact fee worked
     out by the database (Edge Function "academia-pay"). */

  /* CAPTCHA in front of the Academia email code (Cloudflare Turnstile,
     free). Paste the SITE key here; the SECRET key goes into Supabase:
     Authentication > Attack Protection > Enable CAPTCHA protection. */
  turnstileSiteKey: "",

  /* Pôlche Academia Learning Hub (course platform) for paid learners.
     Shown on the Track application page once a course is paid.
     Course code → address. Leave "" to hide the button. */
  learningHub: {
    MD1: "https://polche-academia.vercel.app", MD2: "https://polche-academia.vercel.app",
    MD3: "https://polche-academia.vercel.app", MDCERT: "https://polche-academia.vercel.app",
    DIPLOMA: "https://polche-academia.vercel.app",
    AI1: "", AI2: "", AI3: "", AICERT: ""
  },

  /* --- 4. Test prices ------------------------------------------------ */
  /* Prices are NOT in the website. They are private (backend/oncology-prices.json and the
     database) and are shown only when an order is placed. Bot protection on orders uses
     the Turnstile site key above (turnstileSiteKey) and Supabase anonymous sign-ins. */

  /* --- 5. Visit statistics (see the guide, "Visit counter") -------- */
  /* Address of the Pôlche visit counter on Cloudflare, e.g. "https://polche-visits.yourname.workers.dev".
     Leave "" to switch visit counting off. No cookies; no personal data kept. */
  visitUrl: "",
  /* The home page shows "Visited from X states of India and Y countries"
     only after BOTH numbers reach these thresholds. show: false hides it always. */
  reach: { show: true, minStates: 10, minCountries: 5 },

  /* --- 6. Preview mode ----------------------------------------------- */
  /* true = shows the "private preview" bar. Set to false at public launch. */
  preview: true
};
