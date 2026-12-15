/* =====================================================================
   PÔLCHE BIOMARKER GUIDE (for doctors)   — data only; the page is biomarkers.html
   ---------------------------------------------------------------------
   WHAT THIS IS: for each cancer type, the biomarkers that current
   international guidelines recommend testing, with the source and the date
   it was last checked, and the Pôlche tests that cover each biomarker.
   It is educational, for registered medical practitioners. It gives no
   advice about any individual patient and shows no prices.

   RULES BEFORE IT GOES LIVE
   1. Pôlche's pathologist reads every line against the source and fills in
      reviewedBy and reviewedOn below. Until reviewedOn is filled in, the guide
      is shown with a DRAFT banner ("being reviewed by pathologists"), also on
      the live website (user's decision, 13 Dec 2026).
   2. Lines marked  verify: true  were taken from a secondary report of the
      guideline, or the guideline was updated recently: check them against the
      full published guideline first, then delete "verify: true".
   3. Re-check every source at least every 3 months, and whenever a society
      publishes an update. Change "checked" on each source you re-check.
   4. Test IDs (T001 …) must exist in data/tests.js. The page shows the test
      name and sample from there, so they stay in step automatically.

   HOW TO EDIT: copy a biomarker line and change the words. Keep "why" short
   and factual (what the guideline uses the result for), never an instruction
   about a patient.
   ===================================================================== */
var POLCHE_BIOMARKERS = {
  meta: {
    version: "2026-12-13",
    compiledBy: "Claude (AI assistant) for Pôlche, from the sources listed",
    reviewedBy: "",          // e.g. "Dr …, Consultant Pathologist, Pôlche Oncology"
    reviewedOn: "",          // e.g. "2027-01-15"; until then the guide shows a DRAFT banner
    nextReviewDue: ""        // e.g. "2027-04-15"
  },

  /* Typical turnaround per test, in working days, once agreed with the partner laboratories
     (for example "T001": "5–7"). Leave empty to show "confirmed when you order". */
  turnaround: {},

  sources: {
    "esmo-nsclc-oa": { cite: "Hendriks LE, et al. Oncogene-addicted metastatic non-small-cell lung cancer: ESMO Clinical Practice Guideline. Ann Oncol 2023;34(4):339–357.",
      url: "https://doi.org/10.1016/j.annonc.2022.12.009", checked: "2026-12-13" },
    "esmo-nsclc-noa": { cite: "Hendriks LE, et al. Non-oncogene-addicted metastatic non-small-cell lung cancer: ESMO Clinical Practice Guideline. Ann Oncol 2023;34(4):358–376.",
      url: "https://www.esmo.org/guidelines/lung-and-chest-tumours", checked: "2026-12-13", verify: true },
    "esmo-ngs-2024": { cite: "Mosele MF, et al. Recommendations for the use of next-generation sequencing (NGS) for patients with advanced cancer in 2024: a report from the ESMO Precision Medicine Working Group. Ann Oncol 2024;35(7):588–606.",
      url: "https://doi.org/10.1016/j.annonc.2024.04.005", checked: "2026-12-13" },
    "esmo-mcrc-2023": { cite: "Cervantes A, et al. Metastatic colorectal cancer: ESMO Clinical Practice Guideline. Ann Oncol 2023;34(1):10–32.",
      url: "https://pubmed.ncbi.nlm.nih.gov/36307056/", checked: "2026-12-13" },
    "esmo-mbc-2026": { cite: "de Azambuja E, et al. Metastatic breast cancer: ESMO Clinical Practice Guideline. Ann Oncol 2026 (updated May 2026; replaces the 2021 guideline).",
      url: "https://www.esmo.org/guidelines", checked: "2026-12-13", verify: true },
    "asco-cap-her2-2023": { cite: "Wolff AC, et al. Human epidermal growth factor receptor 2 testing in breast cancer: ASCO–College of American Pathologists guideline update. J Clin Oncol 2023;41(22):3867–3872.",
      url: "https://doi.org/10.1200/JCO.22.02864", checked: "2026-12-13", verify: true },
    "asco-cap-erpr-2020": { cite: "Allison KH, et al. Estrogen and progesterone receptor testing in breast cancer: ASCO/CAP guideline update. J Clin Oncol 2020;38(12):1346–1366.",
      url: "https://doi.org/10.1200/JCO.19.02309", checked: "2026-12-13", verify: true },
    "esgo-esmo-ovary-2024": { cite: "Ledermann JA, et al. ESGO–ESMO–ESP consensus conference recommendations on ovarian cancer: pathology and molecular biology and early, advanced and recurrent disease. Ann Oncol 2024;35(3):248–266.",
      url: "https://pubmed.ncbi.nlm.nih.gov/38307807/", checked: "2026-12-13" },
    "esmo-prostate-2026": { cite: "Fizazi K, et al. Advanced and metastatic prostate cancer: ESMO Clinical Practice Guideline. Ann Oncol 2026.",
      url: "https://doi.org/10.1016/j.annonc.2026.01.015", checked: "2026-12-13", verify: true },
    "esmo-gastric": { cite: "Lordick F, et al. Gastric cancer: ESMO Clinical Practice Guideline. Ann Oncol 2022;33(10):1005–1020, and ESMO Gastric Cancer Living Guideline v1.4 (September 2024). Updated as: Al-Batran S-E, et al. Gastric and oesophageal cancer: ESMO Clinical Practice Guideline. Ann Oncol, October 2026.",
      url: "https://www.esmo.org/living-guidelines/esmo-gastric-cancer-living-guideline", checked: "2026-12-13", verify: true },
    "esmo-endometrial-2022": { cite: "Oaknin A, et al. Endometrial cancer: ESMO Clinical Practice Guideline. Ann Oncol 2022;33(9):860–877.",
      url: "https://www.esmo.org/guidelines/gynaecological-cancers", checked: "2026-12-13", verify: true },
    "esgo-estro-esp-2020": { cite: "Concin N, et al. ESGO/ESTRO/ESP guidelines for the management of patients with endometrial carcinoma. Int J Gynecol Cancer 2021;31(1):12–39.",
      url: "https://doi.org/10.1136/ijgc-2020-002230", checked: "2026-12-13", verify: true },
    "esmo-btc-2023": { cite: "Vogel A, et al. Biliary tract cancer: ESMO Clinical Practice Guideline. Ann Oncol 2023;34(2):127–140.",
      url: "https://doi.org/10.1016/j.annonc.2022.10.506", checked: "2026-12-13" },
    "ehns-esmo-estro-2020": { cite: "Machiels J-P, et al. Squamous cell carcinoma of the oral cavity, larynx, oropharynx and hypopharynx: EHNS–ESMO–ESTRO Clinical Practice Guidelines. Ann Oncol 2020;31(11):1462–1475.",
      url: "https://pubmed.ncbi.nlm.nih.gov/33239190/", checked: "2026-12-13" },
    "asco-hn-io": { cite: "Yilmaz E, et al. Immunotherapy and biomarker testing in recurrent and metastatic head and neck cancers: ASCO guideline. J Clin Oncol 2023.",
      url: "https://www.asco.org/head-neck-cancer-guidelines", checked: "2026-12-13", verify: true },
    "eln-aml-2022": { cite: "Döhner H, et al. Diagnosis and management of AML in adults: 2022 recommendations from an international expert panel on behalf of the ELN. Blood 2022;140(12):1345–1377.",
      url: "https://pubmed.ncbi.nlm.nih.gov/35797463/", checked: "2026-12-13" },
    "eln-cml-2020": { cite: "Hochhaus A, et al. European LeukemiaNet 2020 recommendations for treating chronic myeloid leukemia. Leukemia 2020;34(4):966–984.",
      url: "https://doi.org/10.1038/s41375-020-0776-2", checked: "2026-12-13" },
    "who-myeloid-2022": { cite: "Khoury JD, et al. The 5th edition of the World Health Organization Classification of Haematolymphoid Tumours: myeloid and histiocytic/dendritic neoplasms. Leukemia 2022;36(7):1703–1719.",
      url: "https://doi.org/10.1038/s41375-022-01613-1", checked: "2026-12-13", verify: true }
  },

  cancers: [
    { id: "lung", name: "Lung: non-small-cell lung cancer (advanced or metastatic)", group: "solid",
      note: "Guidelines recommend testing advanced non-squamous NSCLC with a multigene panel (NGS) where available, so that all these results come from one sample.",
      markers: [
        { name: "EGFR mutations", why: "Selects EGFR-targeted therapy; repeat testing at progression looks for resistance mutations such as T790M.", src: ["esmo-nsclc-oa"], tests: ["T001", "T049", "T059"] },
        { name: "ALK fusions", why: "Selects ALK-targeted therapy.", src: ["esmo-nsclc-oa"], tests: ["T005", "T049"] },
        { name: "ROS1 fusions", why: "Selects ROS1-targeted therapy. A positive immunohistochemistry screen needs molecular confirmation.", src: ["esmo-nsclc-oa"], tests: ["T006", "T049"] },
        { name: "BRAF V600 mutation", why: "Selects BRAF/MEK-targeted therapy.", src: ["esmo-nsclc-oa"], tests: ["T004", "T049"] },
        { name: "KRAS G12C mutation", why: "Selects KRAS G12C inhibitors.", src: ["esmo-nsclc-oa"], tests: ["T002", "T049"] },
        { name: "MET exon 14 skipping and MET amplification", why: "Selects MET-targeted therapy.", src: ["esmo-nsclc-oa"], tests: ["T009", "T010", "T049"] },
        { name: "RET fusions", why: "Selects RET-targeted therapy.", src: ["esmo-nsclc-oa"], tests: ["T007", "T049"] },
        { name: "NTRK1/2/3 fusions", why: "Selects TRK-targeted therapy. A positive immunohistochemistry screen needs molecular confirmation.", src: ["esmo-nsclc-oa"], tests: ["T008", "T053"] },
        { name: "ERBB2 (HER2) mutations", why: "Selects HER2-targeted therapy.", src: ["esmo-nsclc-oa"], tests: ["T011", "T049"] },
        { name: "PD-L1 expression (tumour proportion score)", why: "Used to choose immunotherapy when no targetable driver is found.", src: ["esmo-nsclc-noa"], tests: ["T152"] },
        { name: "Multigene NGS panel", why: "Recommended for advanced non-squamous NSCLC.", src: ["esmo-ngs-2024"], tests: ["T049", "T052"] }
      ] },
    { id: "colorectal", name: "Colorectal cancer (metastatic)", group: "solid",
      note: "Recommended for all patients at the time metastatic disease is diagnosed, on the primary tumour or a metastasis.",
      markers: [
        { name: "KRAS and NRAS mutations (exons 2, 3 and 4)", why: "Required before anti-EGFR antibodies; RAS-mutant tumours do not benefit.", src: ["esmo-mcrc-2023"], tests: ["T002", "T003", "T050"] },
        { name: "BRAF V600E mutation", why: "Prognostic, and selects BRAF-targeted therapy in later lines.", src: ["esmo-mcrc-2023"], tests: ["T004", "T050"] },
        { name: "Mismatch repair (MMR) / microsatellite instability (MSI)", why: "Selects immunotherapy for dMMR/MSI-high tumours; can also point to Lynch syndrome.", src: ["esmo-mcrc-2023"], tests: ["T022", "T023"] },
        { name: "HER2 overexpression or amplification", why: "Selects HER2-targeted therapy in RAS wild-type disease.", src: ["esmo-mcrc-2023"], tests: ["T151"] },
        { name: "NTRK fusions (rare)", why: "Selects TRK-targeted therapy; mostly in MSI-high, RAS/BRAF wild-type tumours.", src: ["esmo-mcrc-2023"], tests: ["T008", "T053"] },
        { name: "Multigene NGS panel", why: "Recommended for metastatic colorectal cancer where it costs no more than single-gene tests.", src: ["esmo-ngs-2024"], tests: ["T050", "T051"], verify: true }
      ] },
    { id: "breast", name: "Breast cancer (metastatic)", group: "solid",
      note: "Receptor status should be re-assessed on a biopsy of the metastasis where possible, because it can change.",
      markers: [
        { name: "Oestrogen and progesterone receptors (ER, PR)", why: "Defines hormone-receptor-positive disease and endocrine treatment.", src: ["asco-cap-erpr-2020", "esmo-mbc-2026"], tests: ["T149"] },
        { name: "HER2, including HER2-low and HER2-ultralow", why: "HER2-positive, HER2-low or ultralow and HER2-0 lead to different treatments, including antibody–drug conjugates.", src: ["asco-cap-her2-2023", "esmo-mbc-2026"], tests: ["T149", "T150"] },
        { name: "PIK3CA mutations (ER-positive, HER2-negative)", why: "Selects PI3K-pathway inhibitors where they are available.", src: ["esmo-mbc-2026"], tests: ["T012"] },
        { name: "ESR1 mutations (on progression after endocrine therapy)", why: "Selects oral SERDs; can be tested on blood (ctDNA) or tissue.", src: ["esmo-mbc-2026"], tests: ["T013"] },
        { name: "AKT1 and PTEN alterations (ER-positive, HER2-negative)", why: "Selects AKT inhibitors where they are available.", src: ["esmo-mbc-2026"], tests: ["T014"], verify: true },
        { name: "Germline BRCA1/2 and PALB2 (HER2-negative)", why: "Selects PARP inhibitors; also important for the family. Offer genetic counselling.", src: ["esmo-mbc-2026"], tests: ["T075", "T076", "T084"] },
        { name: "PD-L1 (triple-negative)", why: "Selects immunotherapy in metastatic triple-negative breast cancer; the antibody and cut-off depend on the drug.", src: ["esmo-mbc-2026"], tests: ["T152"] },
        { name: "Multigene NGS panel", why: "Recommended in advanced breast cancer to detect several of these alterations in one test.", src: ["esmo-ngs-2024"], tests: ["T051", "T060"] }
      ] },
    { id: "ovarian", name: "Ovarian, fallopian tube and peritoneal cancer (high-grade, advanced)", group: "solid",
      markers: [
        { name: "BRCA1/2 mutations (germline and tumour)", why: "Selects PARP inhibitor maintenance; a germline result matters for the family. Offer genetic counselling.", src: ["esgo-esmo-ovary-2024"], tests: ["T075", "T018", "T054", "T084"] },
        { name: "Homologous recombination deficiency (HRD)", why: "Used for PARP inhibitor decisions in BRCA wild-type tumours.", src: ["esgo-esmo-ovary-2024"], tests: ["T019"] },
        { name: "Multigene NGS panel", why: "Recommended for advanced high-grade ovarian cancer.", src: ["esmo-ngs-2024"], tests: ["T054"] }
      ] },
    { id: "prostate", name: "Prostate cancer (metastatic)", group: "solid",
      markers: [
        { name: "BRCA1/2 and other homologous recombination repair genes (germline and tumour)", why: "Selects PARP inhibitors; a germline result matters for the family. Offer genetic counselling.", src: ["esmo-prostate-2026", "esmo-ngs-2024"], tests: ["T079", "T018", "T054", "T084"], verify: true },
        { name: "Multigene NGS panel", why: "Recommended for metastatic prostate cancer.", src: ["esmo-ngs-2024"], tests: ["T054", "T051"] }
      ] },
    { id: "gastric", name: "Gastric, gastro-oesophageal junction and oesophageal adenocarcinoma (advanced)", group: "solid",
      note: "Test before first-line treatment; the four results together decide the first-line regimen.",
      markers: [
        { name: "HER2 (immunohistochemistry, with in-situ hybridisation if equivocal)", why: "Selects HER2-targeted therapy.", src: ["esmo-gastric"], tests: ["T151"] },
        { name: "PD-L1 combined positive score (CPS)", why: "Used to decide whether to add immunotherapy.", src: ["esmo-gastric"], tests: ["T152"] },
        { name: "Mismatch repair (MMR) / microsatellite instability (MSI)", why: "dMMR/MSI-high tumours respond to immunotherapy.", src: ["esmo-gastric"], tests: ["T022", "T023"] },
        { name: "Claudin 18.2 (CLDN18.2)", why: "Selects zolbetuximab; positive means moderate or strong membrane staining in at least 75% of tumour cells.", src: ["esmo-gastric"], tests: ["T153"], verify: true }
      ] },
    { id: "endometrial", name: "Endometrial cancer", group: "solid",
      note: "Molecular classification is recommended for all endometrial carcinomas; it changes the risk group and treatment.",
      markers: [
        { name: "Molecular classification: POLE mutation, mismatch repair (MMR) and p53", why: "Places the tumour in one of four molecular groups with different prognosis and treatment.", src: ["esgo-estro-esp-2020", "esmo-endometrial-2022"], tests: ["T021", "T020", "T022"] },
        { name: "Mismatch repair (MMR) / MSI", why: "Also selects immunotherapy in advanced disease and screens for Lynch syndrome.", src: ["esmo-endometrial-2022"], tests: ["T022", "T023", "T024"] },
        { name: "HER2 (serous carcinoma)", why: "Selects HER2-targeted therapy in advanced serous carcinoma.", src: ["esmo-endometrial-2022"], tests: ["T151"], verify: true }
      ] },
    { id: "biliary", name: "Biliary tract cancer: cholangiocarcinoma and gallbladder cancer (advanced)", group: "solid",
      note: "Guidelines recommend molecular profiling with NGS for advanced biliary tract cancer, ideally before first-line treatment ends.",
      markers: [
        { name: "IDH1 mutations", why: "Selects IDH1 inhibitors (mainly intrahepatic cholangiocarcinoma).", src: ["esmo-btc-2023"], tests: ["T017", "T052"] },
        { name: "FGFR2 fusions", why: "Selects FGFR inhibitors (mainly intrahepatic cholangiocarcinoma).", src: ["esmo-btc-2023"], tests: ["T016", "T052"] },
        { name: "BRAF V600E mutation", why: "Selects BRAF/MEK-targeted therapy.", src: ["esmo-btc-2023"], tests: ["T004", "T052"] },
        { name: "HER2 (ERBB2) amplification or overexpression", why: "Selects HER2-targeted therapy (more common in gallbladder cancer).", src: ["esmo-btc-2023"], tests: ["T151", "T052"] },
        { name: "MSI-high / dMMR and NTRK fusions (rare)", why: "Select immunotherapy and TRK-targeted therapy.", src: ["esmo-btc-2023"], tests: ["T022", "T023", "T008"] },
        { name: "Multigene NGS panel", why: "Recommended for advanced biliary tract cancer.", src: ["esmo-ngs-2024"], tests: ["T052"] }
      ] },
    { id: "headneck", name: "Head and neck squamous cell carcinoma (including oral cavity)", group: "solid",
      markers: [
        { name: "p16 / HPV (oropharyngeal cancer)", why: "Changes staging and prognosis in oropharyngeal cancer. In oral cavity, larynx and hypopharynx, p16 testing is not required by this guideline.", src: ["ehns-esmo-estro-2020"], tests: ["T027"] },
        { name: "PD-L1 combined positive score (CPS), recurrent or metastatic disease", why: "Used to choose first-line immunotherapy.", src: ["asco-hn-io", "ehns-esmo-estro-2020"], tests: ["T152"] }
      ] },
    { id: "agnostic", name: "Any advanced solid tumour (tumour-agnostic markers)", group: "solid",
      note: "ESMO recommends NGS to look for tumour-agnostic alterations in metastatic cancers where the matching therapies are accessible.",
      markers: [
        { name: "NTRK fusions", why: "TRK inhibitors are approved regardless of where the cancer started.", src: ["esmo-ngs-2024"], tests: ["T008", "T053"] },
        { name: "Mismatch repair (MMR) / MSI", why: "Immunotherapy is approved for dMMR/MSI-high tumours regardless of origin.", src: ["esmo-ngs-2024"], tests: ["T022", "T023"] },
        { name: "Comprehensive genomic profiling", why: "Finds several tumour-agnostic alterations in one test.", src: ["esmo-ngs-2024"], tests: ["T052", "T056"] }
      ] },
    { id: "aml", name: "Acute myeloid leukaemia (AML), at diagnosis", group: "blood",
      markers: [
        { name: "FLT3 (ITD and TKD)", why: "Selects FLT3 inhibitors with induction; part of the ELN 2022 risk classification.", src: ["eln-aml-2022"], tests: ["T089"] },
        { name: "NPM1 mutation", why: "Risk classification, and later monitoring of measurable residual disease.", src: ["eln-aml-2022"], tests: ["T090"] },
        { name: "IDH1 and IDH2 mutations", why: "Select IDH inhibitors.", src: ["eln-aml-2022"], tests: ["T095"] },
        { name: "CEBPA (bZIP) mutation", why: "Only in-frame bZIP mutations count as favourable risk.", src: ["eln-aml-2022"], tests: ["T091"] },
        { name: "Myeloid gene panel (including TP53 and MDS-related genes)", why: "Required for the ELN 2022 genetic risk classification.", src: ["eln-aml-2022"], tests: ["T095"] },
        { name: "Karyotype and recurrent fusion genes", why: "Defines AML subtypes and risk.", src: ["eln-aml-2022"], tests: ["T098", "T093", "T096"] }
      ] },
    { id: "cml", name: "Chronic myeloid leukaemia (CML)", group: "blood",
      markers: [
        { name: "BCR::ABL1 transcript type (qualitative), at diagnosis", why: "Identifies the transcript so that it can be measured during treatment.", src: ["eln-cml-2020"], tests: ["T085"] },
        { name: "BCR::ABL1 quantitative, International Scale (monitoring)", why: "Measures response against the ELN milestones (for example at 3, 6 and 12 months).", src: ["eln-cml-2020"], tests: ["T086"] },
        { name: "ABL1 kinase-domain mutations", why: "Tested on treatment failure or warning, to guide the choice of the next tyrosine kinase inhibitor.", src: ["eln-cml-2020"], tests: ["T087"] }
      ] },
    { id: "mpn", name: "Myeloproliferative neoplasms: polycythaemia vera, essential thrombocythaemia, primary myelofibrosis", group: "blood",
      markers: [
        { name: "JAK2 V617F (and JAK2 exon 12 in suspected polycythaemia vera), CALR and MPL", why: "Driver mutations are major diagnostic criteria.", src: ["who-myeloid-2022"], tests: ["T088"] },
        { name: "BCR::ABL1", why: "Excludes chronic myeloid leukaemia.", src: ["who-myeloid-2022"], tests: ["T085"] }
      ] }
  ]
};
