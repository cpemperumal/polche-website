/* =====================================================================
   PÔLCHE ONCOLOGY ORDER: the choices offered on the order page
   The database accepts exactly these codes. After changing this file run
     node backend/oncology-sql.mjs
   and paste the ONCOLOGY block of backend/supabase_schema.sql into Supabase.
   Each choice is [code, label] or [code, label, short help]. Codes never change once used.
   ===================================================================== */
var POLCHE_ORDER_FORM = {
  who: [
    ["patient", "I am the patient", "Ordering for myself"],
    ["family", "Family member or carer", "Ordering for someone else"],
    ["clinic", "Doctor or hospital staff", "Ordering for a patient"]
  ],
  sex: [["female", "Female"], ["male", "Male"], ["other", "Other"], ["not_stated", "Prefer not to say"]],
  languages: [["English", "English"], ["Tamil", "Tamil"]],
  updates: [
    ["whatsapp", "WhatsApp", "Updates, the payment link and a daily reminder until paid or cancelled"],
    ["email_sms", "Email and SMS", "No WhatsApp messages"]
  ],
  sampleType: [
    ["ffpe_block", "Tissue block (FFPE)", "From a biopsy or surgery"], ["slides", "Slides", "Stained or unstained"],
    ["blood", "Blood", "A blood draw"], ["bone_marrow", "Bone marrow", "Taken by a doctor"],
    ["fresh_tissue", "Fresh tissue"], ["saliva", "Saliva or cheek swab"], ["urine", "Urine"],
    ["other", "Other"], ["not_sure", "Not sure", "We will check with your doctor"]
  ],
  sampleStatus: [
    ["to_collect", "It still needs to be taken", "For example, a blood sample"],
    ["with_patient", "I have the block or slides", "You hand them to us"],
    ["at_hospital", "A hospital holds it", "We can collect it with your permission"],
    ["not_sure", "Not sure"]
  ],
  collection: [
    ["walk_in", "At a collection point"], ["home", "Home collection", "Extra charge; we confirm it first"],
    ["from_hospital", "Collect from the hospital"], ["not_sure", "Please advise me"]
  ],
  familyHistory: [["yes", "Yes"], ["no", "No"], ["not_sure", "Not sure"]],
  tobacco: [["never", "Never"], ["former", "Used to"], ["smoke", "Smoke now"], ["chew", "Chew now"], ["both", "Smoke and chew now"]],
  alcohol: [["never", "Never"], ["former", "Used to"], ["occasional", "Occasionally"], ["regular", "Regularly"]],
  education: [["none", "No formal schooling"], ["school", "School"], ["graduate", "Graduate"], ["postgraduate", "Postgraduate"], ["not_stated", "Prefer not to say"]],
  paymentMode: [["self", "Self"], ["insurance", "Private insurance"], ["scheme", "Government scheme (CMCHIS / PM-JAY)"], ["employer", "Employer"], ["not_sure", "Not sure"]],
  consentBy: [
    ["self", "The patient (18 or over)"], ["guardian", "Parent or legal guardian (patient under 18)"], ["representative", "Legal representative of the patient"]
  ],
  relationship: [["mother", "Mother"], ["father", "Father"], ["parent", "Parent"], ["legal_guardian", "Legal guardian"], ["spouse", "Husband or wife"],
    ["son", "Son"], ["daughter", "Daughter"], ["sibling", "Brother or sister"], ["court_appointed", "Court-appointed representative"], ["other", "Other"]],
  residual: [
    ["discard", "Destroy it safely once it is no longer needed for my care and for legal record-keeping"],
    ["biobank", "Keep it: store my leftover DNA and RNA at Pôlche in India for up to 10 years, coded so that I cannot be identified, for technology development, clinical validation of tests and research approved by an ethics committee"],
    ["decide_later", "I will decide later (the front desk will ask me)"]
  ],
  /* States and union territories of India (the address step fills this from the PIN code) */
  states: ["Andaman and Nicobar Islands", "Andhra Pradesh", "Arunachal Pradesh", "Assam", "Bihar", "Chandigarh", "Chhattisgarh",
    "Dadra and Nagar Haveli and Daman and Diu", "Delhi", "Goa", "Gujarat", "Haryana", "Himachal Pradesh", "Jammu and Kashmir", "Jharkhand",
    "Karnataka", "Kerala", "Ladakh", "Lakshadweep", "Madhya Pradesh", "Maharashtra", "Manipur", "Meghalaya", "Mizoram", "Nagaland", "Odisha",
    "Puducherry", "Punjab", "Rajasthan", "Sikkim", "Tamil Nadu", "Telangana", "Tripura", "Uttar Pradesh", "Uttarakhand", "West Bengal"],
  /* Quick filters on the "which test" step: label → words matched against the test's cancer field */
  cancerFilters: [["Lung", "NSCLC|lung"], ["Breast", "breast"], ["Colorectal", "CRC|colorectal"], ["Blood cancers", "leuk|lymphom|myelo|AML|CML|ALL|MPN|MDS|CLL"],
    ["Ovarian and womb", "ovar|endometr|cervical"], ["Prostate", "prostate"], ["Stomach and food pipe", "gastric|GEJ|oesoph"], ["Head and neck, oral", "head|oral|HNSCC|thyroid"],
    ["Hereditary risk", "hereditary|germline|BRCA|Lynch"]]
};
if (typeof module !== "undefined") module.exports = POLCHE_ORDER_FORM;
