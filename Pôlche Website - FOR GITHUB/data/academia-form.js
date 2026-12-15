/* =====================================================================
   PÔLCHE ACADEMIA APPLICATION: CHOICES SHOWN IN THE FORM
   The database checks every answer against these same lists
   (backend/supabase_schema.sql, section "ACADEMIA APPLICATIONS v5").
   If you add a choice here, add it there too (or ask the developer to
   run backend/academia-choices-sql.mjs, which writes that SQL for you).
   No fees in this file: fees are kept in the database and shown only
   at the last step of an application.
   ===================================================================== */

var POLCHE_ACADEMIA_FORM = {

  /* Who is applying. The fee rule for each is kept in the database. */
  categories: [
    { code: "clinician", title: "Practising clinician", help: "A registered doctor or dentist who sees patients or reports on patient samples (including pathologists and oncologists)." },
    { code: "student",   title: "Student or doctor in training", help: "Enrolled in a degree, residency or fellowship programme. You will be asked for your student or trainee ID before the course starts." },
    { code: "industry",  title: "Industry or other employment", help: "Working in a company, laboratory, research institute, hospital administration or any other job that is not clinical practice." },
    { code: "other",     title: "None of these", help: "For example, between jobs or retired. Pôlche Academia will check the right fee with you." }
  ],

  /* Highest COMPLETED qualification, grouped */
  qualifications: [
    ["Medicine", [
      ["mbbs", "MBBS or equivalent basic medical degree"],
      ["md_path", "MD / DNB Pathology"],
      ["md_onc", "MD / DNB Medical or Radiation Oncology"],
      ["md_other", "MD / MS / DNB in another specialty"],
      ["dm_mch", "DM / MCh / DrNB (super-speciality)"],
      ["intl_spec", "Specialist qualification from outside India (for example FRCPath, MRCP, board certification)"]]],
    ["Dentistry", [
      ["bds", "BDS"],
      ["mds", "MDS"]]],
    ["AYUSH", [
      ["ayush", "BAMS / BHMS / BUMS / BSMS"]]],
    ["Nursing, pharmacy and allied health", [
      ["nursing", "BSc / MSc Nursing"],
      ["pharmacy", "BPharm / MPharm / PharmD"],
      ["mlt", "DMLT / BSc MLT / MSc MLT (medical laboratory technology)"],
      ["allied", "Another allied health degree or diploma"]]],
    ["Science", [
      ["bsc", "BSc (life sciences, biotechnology, genetics, microbiology or similar)"],
      ["msc", "MSc (life sciences, biotechnology, genetics, microbiology or similar)"],
      ["phd", "PhD"]]],
    ["Engineering and computing", [
      ["btech", "BE / BTech"],
      ["mtech", "ME / MTech"],
      ["computing", "BCA / MCA / BSc or MSc Computer Science / Data Science"]]],
    ["School", [
      ["class12", "Higher secondary (Class 12 or equivalent)"]]],
    ["Other", [
      ["other", "Other (type it in)"]]]
  ],

  experience: [
    ["lt1", "Less than 1 year"], ["1_2", "1 to 2 years"], ["3_5", "3 to 5 years"],
    ["6_10", "6 to 10 years"], ["11_20", "11 to 20 years"], ["gt20", "More than 20 years"]
  ],

  howHeard: [
    ["colleague", "A colleague or teacher"], ["faculty", "A Pôlche Academia faculty member"],
    ["social", "Social media"], ["search", "Web search"], ["event", "A conference or event"],
    ["institution", "My hospital, college or company"], ["email", "An email or newsletter"], ["other", "Other (type it in)"]
  ],

  /* The 193 member states of the United Nations and the 2 observer states.
     [ISO code, name, telephone country code]. "Other" is offered as well. */
  countries: [
    ["AF","Afghanistan","93"],["AL","Albania","355"],["DZ","Algeria","213"],["AD","Andorra","376"],["AO","Angola","244"],
    ["AG","Antigua and Barbuda","1"],["AR","Argentina","54"],["AM","Armenia","374"],["AU","Australia","61"],["AT","Austria","43"],
    ["AZ","Azerbaijan","994"],["BS","Bahamas","1"],["BH","Bahrain","973"],["BD","Bangladesh","880"],["BB","Barbados","1"],
    ["BY","Belarus","375"],["BE","Belgium","32"],["BZ","Belize","501"],["BJ","Benin","229"],["BT","Bhutan","975"],
    ["BO","Bolivia","591"],["BA","Bosnia and Herzegovina","387"],["BW","Botswana","267"],["BR","Brazil","55"],["BN","Brunei Darussalam","673"],
    ["BG","Bulgaria","359"],["BF","Burkina Faso","226"],["BI","Burundi","257"],["CV","Cabo Verde","238"],["KH","Cambodia","855"],
    ["CM","Cameroon","237"],["CA","Canada","1"],["CF","Central African Republic","236"],["TD","Chad","235"],["CL","Chile","56"],
    ["CN","China","86"],["CO","Colombia","57"],["KM","Comoros","269"],["CG","Congo","242"],["CR","Costa Rica","506"],
    ["CI","Côte d’Ivoire","225"],["HR","Croatia","385"],["CU","Cuba","53"],["CY","Cyprus","357"],["CZ","Czechia","420"],
    ["KP","Democratic People’s Republic of Korea","850"],["CD","Democratic Republic of the Congo","243"],["DK","Denmark","45"],["DJ","Djibouti","253"],["DM","Dominica","1"],
    ["DO","Dominican Republic","1"],["EC","Ecuador","593"],["EG","Egypt","20"],["SV","El Salvador","503"],["GQ","Equatorial Guinea","240"],
    ["ER","Eritrea","291"],["EE","Estonia","372"],["SZ","Eswatini","268"],["ET","Ethiopia","251"],["FJ","Fiji","679"],
    ["FI","Finland","358"],["FR","France","33"],["GA","Gabon","241"],["GM","Gambia","220"],["GE","Georgia","995"],
    ["DE","Germany","49"],["GH","Ghana","233"],["GR","Greece","30"],["GD","Grenada","1"],["GT","Guatemala","502"],
    ["GN","Guinea","224"],["GW","Guinea-Bissau","245"],["GY","Guyana","592"],["HT","Haiti","509"],["HN","Honduras","504"],
    ["HU","Hungary","36"],["IS","Iceland","354"],["IN","India","91"],["ID","Indonesia","62"],["IR","Iran","98"],
    ["IQ","Iraq","964"],["IE","Ireland","353"],["IL","Israel","972"],["IT","Italy","39"],["JM","Jamaica","1"],
    ["JP","Japan","81"],["JO","Jordan","962"],["KZ","Kazakhstan","7"],["KE","Kenya","254"],["KI","Kiribati","686"],
    ["KW","Kuwait","965"],["KG","Kyrgyzstan","996"],["LA","Lao People’s Democratic Republic","856"],["LV","Latvia","371"],["LB","Lebanon","961"],
    ["LS","Lesotho","266"],["LR","Liberia","231"],["LY","Libya","218"],["LI","Liechtenstein","423"],["LT","Lithuania","370"],
    ["LU","Luxembourg","352"],["MG","Madagascar","261"],["MW","Malawi","265"],["MY","Malaysia","60"],["MV","Maldives","960"],
    ["ML","Mali","223"],["MT","Malta","356"],["MH","Marshall Islands","692"],["MR","Mauritania","222"],["MU","Mauritius","230"],
    ["MX","Mexico","52"],["FM","Micronesia","691"],["MC","Monaco","377"],["MN","Mongolia","976"],["ME","Montenegro","382"],
    ["MA","Morocco","212"],["MZ","Mozambique","258"],["MM","Myanmar","95"],["NA","Namibia","264"],["NR","Nauru","674"],
    ["NP","Nepal","977"],["NL","Netherlands","31"],["NZ","New Zealand","64"],["NI","Nicaragua","505"],["NE","Niger","227"],
    ["NG","Nigeria","234"],["MK","North Macedonia","389"],["NO","Norway","47"],["OM","Oman","968"],["PK","Pakistan","92"],
    ["PW","Palau","680"],["PA","Panama","507"],["PG","Papua New Guinea","675"],["PY","Paraguay","595"],["PE","Peru","51"],
    ["PH","Philippines","63"],["PL","Poland","48"],["PT","Portugal","351"],["QA","Qatar","974"],["KR","Republic of Korea","82"],
    ["MD","Republic of Moldova","373"],["RO","Romania","40"],["RU","Russian Federation","7"],["RW","Rwanda","250"],["KN","Saint Kitts and Nevis","1"],
    ["LC","Saint Lucia","1"],["VC","Saint Vincent and the Grenadines","1"],["WS","Samoa","685"],["SM","San Marino","378"],["ST","Sao Tome and Principe","239"],
    ["SA","Saudi Arabia","966"],["SN","Senegal","221"],["RS","Serbia","381"],["SC","Seychelles","248"],["SL","Sierra Leone","232"],
    ["SG","Singapore","65"],["SK","Slovakia","421"],["SI","Slovenia","386"],["SB","Solomon Islands","677"],["SO","Somalia","252"],
    ["ZA","South Africa","27"],["SS","South Sudan","211"],["ES","Spain","34"],["LK","Sri Lanka","94"],["SD","Sudan","249"],
    ["SR","Suriname","597"],["SE","Sweden","46"],["CH","Switzerland","41"],["SY","Syrian Arab Republic","963"],["TJ","Tajikistan","992"],
    ["TH","Thailand","66"],["TL","Timor-Leste","670"],["TG","Togo","228"],["TO","Tonga","676"],["TT","Trinidad and Tobago","1"],
    ["TN","Tunisia","216"],["TR","Türkiye","90"],["TM","Turkmenistan","993"],["TV","Tuvalu","688"],["UG","Uganda","256"],
    ["UA","Ukraine","380"],["AE","United Arab Emirates","971"],["GB","United Kingdom","44"],["TZ","United Republic of Tanzania","255"],["US","United States of America","1"],
    ["UY","Uruguay","598"],["UZ","Uzbekistan","998"],["VU","Vanuatu","678"],["VE","Venezuela","58"],["VN","Viet Nam","84"],
    ["YE","Yemen","967"],["ZM","Zambia","260"],["ZW","Zimbabwe","263"],
    ["VA","Holy See (UN observer state)","39"],["PS","State of Palestine (UN observer state)","970"]
  ]
};
if (typeof module !== "undefined") module.exports = POLCHE_ACADEMIA_FORM;
