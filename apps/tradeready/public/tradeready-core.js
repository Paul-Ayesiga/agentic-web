// TradeBridge TradeReady rules: the one copy used by the React page, the agent's site actions
// (site-actions.js), the action bridge (bridge/bridge-actions.js) and the tests.
// Plain ES module with no DOM access, so the bridge's hidden frame and Node can load it.
//
// GUIDANCE ONLY. Every checklist line below rests on an official page that was fetched and read
// on CHECKED_AT, and says only what that page says. Where no official page could be found or
// loaded, the line says so and is marked for checking with the authority. Nothing here is legal
// advice, a complete list of requirements, or a customs clearance guarantee.

export const NOTICE = "GUIDANCE ONLY — NOT LEGAL ADVICE, NO CUSTOMS GUARANTEE";
export const CHECKED_AT = "2026-12-05";
export const CATALOGUE_VERSION = `official-sources-${CHECKED_AT}`;
export const NEEDS_VERIFICATION = "Needs verification with the relevant authority";
export const MAX_KG = 20000;
export const MAX_DAYS_AHEAD = 90;
// Dates follow East Africa Time, where both countries are.
export const TIME_ZONE = "Africa/Nairobi";
export const BAG_KG = 60;

export const COMMODITIES = [
  { id: "green_coffee", label: "Green coffee beans", short: "green coffee" },
  { id: "roasted_coffee", label: "Roasted coffee", short: "roasted coffee" },
];

export const MARKETS = [
  { id: "nairobi", city: "Nairobi", country: "Kenya" },
  { id: "mombasa", city: "Mombasa", country: "Kenya" },
];

/** The plan's ReadinessItem statuses. "prepared" is only ever what the visitor said, never checked by this site. */
export const STATUSES = ["user_input_needed", "source_check_needed", "prepared", "not_applicable", "unknown"];
export const ANSWERS = ["yes", "no", "not_sure"];

const UG_PORTAL = "Uganda Trade Portal, Ministry of Trade, Industry and Cooperatives";
const tradePortal = (path) => `https://ugandatrades.go.ug/procedure/print/${path}?showRecourses=true&showCertification=false&l=en`;

/**
 * The curated catalogue: official pages only, each read on CHECKED_AT. `says` paraphrases the page; `pageDate` is a
 * date the page itself shows, when it shows one.
 */
export const SOURCES = [
  {
    id: "ug-coffee-export-licence",
    agency: "Ministry of Agriculture, Animal Industry and Fisheries (MAAIF), Coffee Department",
    publisher: UG_PORTAL,
    title: "Obtain coffee export license",
    url: tradePortal("32/step/0"),
    says: "Exporters get a coffee export licence from the MAAIF Coffee Department, starting with a performance bond. The page estimates the cost at UGX 1,500,000 plus USD 500, under the National Coffee Amendment Act 2025 and the Coffee Regulations 1994.",
    mentionsCoffee: true,
    pageDate: null,
  },
  {
    id: "ug-sales-contract",
    agency: "Ministry of Agriculture, Animal Industry and Fisheries (MAAIF), Coffee Department",
    publisher: UG_PORTAL,
    title: "Obtain letter of registration of sales contract",
    url: tradePortal("302/step/0"),
    says: "The exporter has each coffee sales contract registered with the MAAIF Coffee Department and receives a letter of registration.",
    mentionsCoffee: true,
    pageDate: null,
  },
  {
    id: "ug-quality-certificate",
    agency: "Ministry of Agriculture, Animal Industry and Fisheries (MAAIF), Coffee Department",
    publisher: UG_PORTAL,
    title: "Quality certificate - Coffee",
    url: tradePortal("13/step/43"),
    says: "The whole consignment is inspected for moisture, physical defects and grade (bean size and cup taste where needed), with the exporter, clearing agent or a representative present.",
    mentionsCoffee: true,
    pageDate: "Certified 28/10/2025",
  },
  {
    id: "ug-coffee-export-procedure",
    agency: "Ministry of Agriculture, Animal Industry and Fisheries (MAAIF), Coffee Department, and Uganda Revenue Authority (URA)",
    publisher: UG_PORTAL,
    title: "Coffee export: full procedure",
    url: tradePortal("138/step/0"),
    says: "Step by step from licence to exit at URA Malaba. The export customs entry lists the invoice, packing list, phytosanitary certificate (original), certificate of analysis, certificate of fumigation (original), quality certificate and sales contract; a certificate of origin is marked optional.",
    mentionsCoffee: true,
    pageDate: "Certified 27/10/2025",
  },
  {
    id: "ug-phytosanitary",
    agency: "Ministry of Agriculture, Animal Industry and Fisheries (MAAIF), Department of Crop Inspection and Certification",
    publisher: UG_PORTAL,
    title: "Obtain electronic phytosanitary certificate",
    url: tradePortal("244/step/0"),
    says: "The exporter applies online to MAAIF, pays through URA, and the consignment is inspected before an electronic phytosanitary certificate is issued. The page lists UGX 5,000 for the certificate.",
    mentionsCoffee: false,
    pageDate: null,
  },
  {
    id: "ug-eac-certificate-of-origin",
    agency: "Uganda Revenue Authority (URA)",
    publisher: UG_PORTAL,
    title: "EAC Certificate of Origin",
    url: tradePortal("12/step/0"),
    says: "The exporter gets access to URA's ASYCUDA World system, then applies there for an EAC Certificate of Origin.",
    mentionsCoffee: false,
    pageDate: null,
  },
  {
    id: "ura-export-procedure",
    agency: "Uganda Revenue Authority (URA)",
    publisher: "Uganda Revenue Authority",
    title: "Export Procedure",
    url: "https://ura.go.ug/en/export-procedures/",
    says: "The exporter appoints a customs agent to declare, and gets an export licence from the Uganda Export Promotion Board. Exports worth USD 2,000 or less can use simplified declarations and a Simplified Certificate of Origin issued at the border of exit.",
    mentionsCoffee: false,
    pageDate: null,
  },
  {
    id: "ura-prohibited-exports",
    agency: "Uganda Revenue Authority (URA)",
    publisher: "Uganda Revenue Authority",
    title: "Import & Export Facilitation",
    url: "https://ura.go.ug/en/import-export/import-export-facilitation/",
    says: "Lists coffee among unprocessed agricultural products whose export the government banned. The page gives no date or legal instrument and does not define unprocessed.",
    mentionsCoffee: true,
    pageDate: null,
  },
  {
    id: "kephis-plant-import-permit",
    agency: "Kenya Plant Health Inspectorate Service (KEPHIS)",
    publisher: "Kenya Plant Health Inspectorate Service",
    title: "Import/Exports",
    url: "https://kephis.go.ke/importexports",
    says: "Anyone bringing plants or plant products into Kenya must get a Plant Import Permit from KEPHIS before the goods are shipped from origin.",
    mentionsCoffee: false,
    pageDate: null,
  },
  {
    id: "kephis-phytosanitary-services",
    agency: "Kenya Plant Health Inspectorate Service (KEPHIS)",
    publisher: "Kenya Plant Health Inspectorate Service",
    title: "Phytosanitary Services",
    url: "https://kephis.go.ke/phytosanitary-services",
    says: "Plant imports into Kenya come under a KEPHIS permit, pass through quarantine, or are prohibited. Inspectors check plant produce at entry points, and material that fails can be destroyed or refused.",
    mentionsCoffee: false,
    pageDate: null,
  },
  {
    id: "coffee-board-of-kenya",
    agency: "Kenya Export Promotion and Branding Agency (KEPROBA), on the Coffee Board of Kenya",
    publisher: "Kenya Export Promotion and Branding Agency",
    title: "Coffee Board of Kenya Takes Over Regulation of the Coffee Sector",
    url: "https://makeitkenya.go.ke/about-keproba/news-room/latest-news/coffee-board-of-kenya-takes-over-regulation-of-the-coffee-sector",
    says: "Coffee regulation moved from the AFA Coffee Directorate to the Coffee Board of Kenya. Licensing of millers, marketers, warehousemen, exporters and buyers now goes to the Board. It does not mention imports.",
    mentionsCoffee: true,
    pageDate: "25 March 2026",
  },
  {
    id: "kra-simplified-trade-regime",
    agency: "Kenya Revenue Authority (KRA), Customs and Border Control",
    publisher: "Kenya Revenue Authority",
    title: "Simplified Trade Regime for MSMEs: Information Pack",
    url: "https://kratv.kra.go.ke/wp-content/uploads/2023/10/MSME-information-Pack_CBC-2792023.pdf",
    says: "Trades worth USD 2,000 or less can use the Simplified Trade Regime and a Simplified Certificate of Origin, used for one transaction only. It does not exempt VAT or excise duty.",
    mentionsCoffee: false,
    pageDate: "2023",
  },
  {
    id: "eac-rules-of-origin-manual",
    agency: "East African Community Secretariat, published by the Kenya Revenue Authority",
    publisher: "Kenya Revenue Authority",
    title: "Manual on the Application of the EAC Customs Union (Rules of Origin) Rules, 2015",
    url: "https://www.kra.go.ke/images/publications/EAC-MANUAL.pdf",
    says: "Originating goods of a commercial nature worth up to US$2,000 per consignment use the EAC Simplified Certificate of Origin.",
    mentionsCoffee: false,
    pageDate: "2015",
  },
  {
    id: "eac-common-market",
    agency: "East African Community",
    publisher: "East African Community",
    title: "Common Market",
    url: "https://www.eac.int/common-market",
    says: "Once the origin of goods is established, a Certificate of Origin is issued by the partner state's revenue authority or a designated agency.",
    mentionsCoffee: false,
    pageDate: null,
  },
];

const ROASTED_CAVEAT = "The official pages found describe coffee in general. None gives a separate procedure for roasted coffee.";

/**
 * The checklist. A line with `question` asks the visitor whether it is ready; their answer is the only way it
 * becomes "prepared". A line with `fixedStatus` cannot be settled from the sources and stays as it is.
 */
export const ITEMS = [
  {
    id: "export_ban_check",
    stage: "Before anything else",
    title: "Check that this coffee may leave Uganda",
    purpose: "Two official pages disagree. URA lists coffee among unprocessed farm products whose export is banned; the Trade Portal's October 2025 procedure explains how coffee is exported.",
    who: "You, with URA and the MAAIF Coffee Department",
    sources: ["ura-prohibited-exports", "ug-coffee-export-procedure"],
    fixedStatus: "unknown",
    nextStep: "Ask URA and the MAAIF Coffee Department whether your coffee counts as unprocessed, before you commit to a buyer.",
  },
  {
    id: "coffee_export_licence",
    stage: "Before you sell",
    title: "Coffee export licence",
    purpose: "Uganda licenses coffee exporters through the MAAIF Coffee Department.",
    who: "You",
    sources: ["ug-coffee-export-licence"],
    question: "Do you hold a current coffee export licence from the MAAIF Coffee Department?",
    nextStep: "Apply to the MAAIF Coffee Department. The licence starts with a performance bond.",
  },
  {
    id: "uepb_export_licence",
    stage: "Before you sell",
    title: "Export licence (Uganda Export Promotion Board)",
    purpose: `URA's export procedure says exporters get an export licence from the Uganda Export Promotion Board. The Board's own website could not be loaded on ${CHECKED_AT}.`,
    who: "You",
    sources: ["ura-export-procedure"],
    question: "Do you hold an export licence from the Uganda Export Promotion Board?",
    nextStep: "Ask URA or the Uganda Export Promotion Board how to get it today.",
  },
  {
    id: "sales_contract_registration",
    stage: "Before you sell",
    title: "Registered sales contract",
    purpose: "Each coffee sales contract is registered with the MAAIF Coffee Department, and the customs entry lists it.",
    who: "You",
    sources: ["ug-sales-contract", "ug-coffee-export-procedure"],
    question: "Is the sales contract for this lot registered with the MAAIF Coffee Department?",
    nextStep: "Agree a contract with a real buyer, then have it registered. A match on TradeBridge Buyer Exchange is not a buyer.",
  },
  {
    id: "quality_certificate",
    stage: "Before it leaves",
    title: "Coffee quality certificate for this lot",
    purpose: "The whole consignment is inspected for moisture, defects and grade.",
    who: "You or your clearing agent, present at the inspection",
    sources: ["ug-quality-certificate", "ug-coffee-export-procedure"],
    question: "Has this lot been inspected and given its quality certificate?",
    nextStep: "Book the inspection with the MAAIF Coffee Department once the contract is registered.",
  },
  {
    id: "phytosanitary_certificate",
    stage: "Before it leaves",
    title: "Phytosanitary certificate",
    purpose: "The coffee export customs entry asks for the original phytosanitary certificate, issued by MAAIF after inspection.",
    who: "You",
    sources: ["ug-phytosanitary", "ug-coffee-export-procedure"],
    question: "Do you have the phytosanitary certificate for this lot?",
    nextStep: "Apply online to MAAIF and have the consignment inspected.",
  },
  {
    id: "fumigation_and_analysis",
    stage: "Before it leaves",
    title: "Certificates of fumigation and analysis",
    purpose: "The coffee export customs entry lists a certificate of fumigation (original) and a certificate of analysis.",
    who: "You",
    sources: ["ug-coffee-export-procedure"],
    question: "Do you have the fumigation and analysis certificates for this lot?",
    nextStep: "Ask the MAAIF Coffee Department or your clearing agent who issues them for coffee.",
  },
  {
    id: "certificate_of_origin",
    stage: "At customs",
    title: "Proof of EAC origin",
    purpose: "Origin decides EAC tariff treatment. Which certificate depends on the lot's value.",
    who: "You or your customs agent",
    sources: ["ug-eac-certificate-of-origin", "eac-common-market", "ura-export-procedure", "kra-simplified-trade-regime", "eac-rules-of-origin-manual"],
    question: "Do you have the certificate of origin for this lot, or know you will get the simplified one at the border?",
    nextStep: "Apply for an EAC Certificate of Origin in URA's ASYCUDA World, or, for USD 2,000 or less, ask customs for the simplified one at the border.",
  },
  {
    id: "export_customs_entry",
    stage: "At customs",
    title: "Export customs declaration",
    purpose: "URA asks the exporter to appoint a customs agent to declare the export.",
    who: "Your customs agent",
    sources: ["ura-export-procedure", "ug-coffee-export-procedure"],
    question: "Have you appointed a customs agent for this shipment?",
    nextStep: "Appoint a customs agent and give them the documents above.",
  },
  {
    id: "kenya_plant_import_permit",
    stage: "Kenya side",
    title: "Kenyan Plant Import Permit (KEPHIS)",
    purpose: "Plant products brought into Kenya need a KEPHIS Plant Import Permit before they are shipped.",
    who: "Whoever imports it into Kenya, usually your buyer",
    sources: ["kephis-plant-import-permit", "kephis-phytosanitary-services"],
    question: "Has the importer in Kenya got a KEPHIS Plant Import Permit for this lot?",
    nextStep: "Ask your buyer to apply to KEPHIS before the lot leaves Kampala.",
  },
  {
    id: "kenya_coffee_licence",
    stage: "Kenya side",
    title: "Kenyan coffee licence for the buyer",
    purpose: "Kenya's coffee regulator is now the Coffee Board of Kenya, which licenses coffee buyers and dealers. The official page found does not say what applies to imports.",
    who: "Your buyer in Kenya",
    sources: ["coffee-board-of-kenya"],
    fixedStatus: "source_check_needed",
    nextStep: "Ask the Coffee Board of Kenya, or your buyer, what licence applies to coffee imported from Uganda.",
  },
  {
    id: "kenya_standards",
    stage: "Kenya side",
    title: "Kenyan standards checks (KEBS)",
    purpose: `Whether Kenya Bureau of Standards import checks apply to EAC coffee. No official KEBS page could be loaded on ${CHECKED_AT}.`,
    who: "Your buyer in Kenya",
    sources: [],
    fixedStatus: "source_check_needed",
    nextStep: "Ask the Kenya Bureau of Standards or your buyer.",
  },
];

// SELLING ABROAD: DEMO EXAMPLES. The lines below are not from the official catalogue above. They were written for the
// demonstration from general trade knowledge, name schemes the visitor should ask about, and are always
// "source_check_needed" with a demo label. They are never mixed with, or presented as, the sourced lines.
export const SELL_TO = [
  { id: "kenya", country: "Kenya" },
  { id: "germany", country: "Germany", eu: true },
  { id: "italy", country: "Italy", eu: true },
  { id: "japan", country: "Japan" },
  { id: "uae", country: "United Arab Emirates" },
  { id: "usa", country: "United States" },
  { id: "canada", country: "Canada" },
];
export const DEMO_CAVEAT = "Demo example: written for this demonstration, not checked against an official page. Ask the authority before you rely on it.";
// Kenya-import lines a buyer abroad does not need when the coffee only passes through Kenya (a demo assumption).
const KENYA_IMPORT_LINES = ["certificate_of_origin", "kenya_plant_import_permit", "kenya_coffee_licence", "kenya_standards"];

const demo = (line) => ({ ...line, sources: [], fixedStatus: "source_check_needed", demo: true });
export const DEMO_ITEMS = [
  demo({ id: "abroad_transit", for: "abroad", stage: "Through Kenya", title: "Kenya transit entry and cargo seal", who: "Your clearing agent",
    purpose: "Coffee that only passes through Kenya to a ship usually moves under a customs transit entry, with a transit bond and an electronic cargo-tracking seal, so it is not taxed as an import in Kenya.",
    nextStep: "Ask your clearing agent to lodge the transit entry with the Kenya Revenue Authority." }),
  demo({ id: "abroad_sea_freight", for: "abroad", stage: "Through Kenya", title: "Ship booking and bill of lading from Mombasa", who: "Your buyer or their freight forwarder",
    purpose: "The bill of lading is the paper the buyer needs to collect the coffee abroad. Under FOB terms the buyer books the ship and you deliver to the port.",
    nextStep: "Agree with the buyer who books the ship (FOB or CIF) before you sign the contract." }),
  demo({ id: "abroad_origin", for: "abroad", stage: "Before it leaves", title: "Certificate of origin for outside the EAC, and the ICO certificate", who: "You or your customs agent",
    purpose: "Outside the East African Community, the buyer's customs usually wants a general certificate of origin. Coffee exports also often travel with an International Coffee Organization (ICO) certificate of origin.",
    nextStep: "Ask URA and the MAAIF Coffee Department which certificates they issue for a lot going to this country." }),
  demo({ id: "eu_deforestation", for: "eu", stage: "Buyer's country", title: "EU deforestation rules (EUDR): farm locations", who: "Your EU buyer files it; you give the farm locations",
    purpose: "Coffee sold into the EU needs a due diligence statement that it was not grown on land deforested after 2020, with the GPS location of each farm plot.",
    nextStep: "Collect GPS points for the farms this coffee came from, and ask the buyer what format they need." }),
  demo({ id: "eu_lab_tests", for: "eu", stage: "Buyer's country", title: "Lab test for ochratoxin A and pesticide residues", who: "You, with an accredited laboratory",
    purpose: "The EU sets maximum limits for ochratoxin A (a mould toxin) and pesticide residues in coffee. Buyers often want a lab result before the coffee ships.",
    nextStep: "Ask the buyer which tests they need, then send a sample to an accredited lab." }),
  demo({ id: "jp_import_notification", for: "japan", stage: "Buyer's country", title: "Japan food import notification", who: "Your buyer in Japan (the importer)",
    purpose: "Food brought into Japan is notified to a quarantine station under the Food Sanitation Act, and samples may be checked on arrival.",
    nextStep: "Ask the buyer which papers they need from you for the notification." }),
  demo({ id: "jp_residue_limits", for: "japan", stage: "Buyer's country", title: "Japan pesticide residue limits", who: "You, with an accredited laboratory",
    purpose: "Japan checks imported food against its list of allowed pesticide residue limits. Coffee over a limit can be held at the port.",
    nextStep: "Ask the buyer which residues to test for, and test a sample before it ships." }),
  demo({ id: "uae_food_registration", for: "uae", stage: "Buyer's country", title: "UAE food import registration", who: "Your buyer in Dubai",
    purpose: "Food imported into Dubai is registered with Dubai Municipality's food safety department before it is sold.",
    nextStep: "Ask the buyer what product details and labels they need from you." }),
  demo({ id: "uae_attestation", for: "uae", stage: "Buyer's country", title: "Attested invoice and certificate of origin", who: "You, guided by the buyer",
    purpose: "UAE customs often asks for the commercial invoice and the certificate of origin to be attested.",
    nextStep: "Ask the buyer which attestation they need, and where to get it in Uganda." }),
  demo({ id: "us_fda_registration", for: "usa", stage: "Buyer's country", title: "FDA food facility registration", who: "You, for the warehouse that packs the coffee",
    purpose: "Facilities that pack or store food for the United States register with the US Food and Drug Administration (FDA).",
    nextStep: "Ask the buyer whether your warehouse needs to register, and who will do it." }),
  demo({ id: "us_prior_notice", for: "usa", stage: "Buyer's country", title: "FDA prior notice of the shipment", who: "Your US buyer or their customs broker",
    purpose: "The FDA is told about each food shipment before it arrives in the United States.",
    nextStep: "Send the buyer the lot details and sailing date early, so they can file it." }),
  demo({ id: "ca_sfc_licence", for: "canada", stage: "Buyer's country", title: "Safe Food for Canadians licence", who: "Your buyer in Canada",
    purpose: "Food importers in Canada hold a Safe Food for Canadians licence from the Canadian Food Inspection Agency (CFIA).",
    nextStep: "Ask the buyer to confirm their licence covers green coffee." }),
  demo({ id: "ca_traceability", for: "canada", stage: "Buyer's country", title: "Traceability records for the buyer", who: "You and your buyer",
    purpose: "Canadian rules ask importers to trace food one step back, so the buyer will want the lot's details, dates and where it came from.",
    nextStep: "Keep the lot number, farm or washing station, and dates together, and send them with the invoice." }),
];
const demoFor = (to) => DEMO_ITEMS.filter((i) => i.for === "abroad" || i.for === to.id || (i.for === "eu" && to.eu));

/** "Germany", "germany" and " GERMANY " name the same place; no value means a buyer in Kenya. */
function findSellTo(text) {
  if (text === undefined || text === null || text === "") return SELL_TO[0];
  const key = String(text).trim().toLowerCase();
  return SELL_TO.find((t) => t.id === key || t.country.toLowerCase() === key) ?? null;
}

const ORIGIN_SIMPLE = "Worth USD 2,000 or less: a Simplified Certificate of Origin, issued by customs at the border of exit and used for one consignment only. It does not exempt Kenyan VAT or excise.";
const ORIGIN_FULL = "Worth more than USD 2,000: an EAC Certificate of Origin, applied for in URA's ASYCUDA World.";
const ORIGIN_UNKNOWN = "If the lot is worth USD 2,000 or less, a Simplified Certificate of Origin from customs at the border; otherwise an EAC Certificate of Origin from URA. This site does not know the lot's value.";

const DISCLAIMER = [
  "Guidance only: not legal advice, not a complete list of requirements, and not a customs clearance guarantee.",
  `Every line links to the official page it rests on, read on ${CHECKED_AT}, except lines marked as demo examples. Rules change: check each page, and ask the authority, before you rely on it.`,
  '"Prepared" only repeats what you said. This site checks no documents.',
];

const CAPABILITIES = [
  "Build a checklist of documents and checks for moving a coffee lot from Kampala to Nairobi or Mombasa, each line linked to an official source",
  "Show the official sources it uses, with the date each was read",
  "Mark what is unknown or needs checking with the authority",
  "For a buyer abroad (Germany, Italy, Japan, the United Arab Emirates, the United States or Canada), add clearly labelled demo example lines for transit through Kenya and the buyer's country",
];

const CANNOT_DO = [
  "Give legal advice or guarantee customs clearance",
  "Apply for, issue or check any licence, permit or certificate",
  "Contact any authority, buyer or agent",
  "Say a requirement exists when no official source in its catalogue shows it",
];

const refuse = (reason, field) => ({ ok: false, reason, field });
const kgText = (kg) => new Intl.NumberFormat("en-GB").format(kg);
const sourceById = new Map(SOURCES.map((s) => [s.id, s]));
const itemById = new Map(ITEMS.map((i) => [i.id, i]));
/** The yes/no questions the visitor may answer: one per checklist line that has one, plus the lot's value. */
export const QUESTIONS = [
  ...ITEMS.filter((i) => i.question).map((i) => ({ id: i.id, text: i.question })),
  { id: "value_at_most_usd_2000", text: "Is the lot worth USD 2,000 or less?" },
];

/** The calendar date in East Africa Time, as YYYY-MM-DD. */
export function todayIso(now = new Date()) {
  return new Intl.DateTimeFormat("en-CA", { timeZone: TIME_ZONE, year: "numeric", month: "2-digit", day: "2-digit" }).format(now);
}

/** A calendar date some days after another, both YYYY-MM-DD. */
export function addDays(iso, days) {
  const date = new Date(`${iso}T00:00:00Z`);
  date.setUTCDate(date.getUTCDate() + days);
  return date.toISOString().slice(0, 10);
}

const daysBetween = (from, to) => Math.round((Date.parse(`${to}T00:00:00Z`) - Date.parse(`${from}T00:00:00Z`)) / 86400000);

function dated(iso) {
  const date = new Date(`${iso}T00:00:00Z`);
  return { date: iso, weekday: new Intl.DateTimeFormat("en-GB", { weekday: "long", timeZone: "UTC" }).format(date) };
}

function realDate(iso) {
  return typeof iso === "string" && /^\d{4}-\d{2}-\d{2}$/.test(iso) && new Date(`${iso}T00:00:00Z`).toISOString().slice(0, 10) === iso;
}

function findMarket(text) {
  const city = typeof text === "string" ? text.split(",")[0].trim().toLowerCase() : "";
  return MARKETS.find((m) => m.city.toLowerCase() === city || m.id === city) ?? null;
}

/** Each source as the visitor and agents see it, with the date this site read it. */
function sourceView(source) {
  return { ...source, checkedAt: CHECKED_AT };
}

/** One checklist line for a lot and the visitor's answers, in the plan's ReadinessItem shape. */
function itemView(item, { commodity, answers, sellTo }) {
  const answer = item.question ? answers[item.id] ?? null : null;
  let status = item.fixedStatus ?? (answer === "yes" ? "prepared" : "user_input_needed");
  const caveats = [];
  if (item.demo) caveats.push(DEMO_CAVEAT);
  if (sellTo.id !== "kenya" && KENYA_IMPORT_LINES.includes(item.id)) {
    status = "not_applicable";
    caveats.push(`Demo assumption: the coffee only passes through Kenya on its way to ${sellTo.country}, so this Kenya import line is set aside. Check with the Kenya Revenue Authority.`);
  }
  let applicability = item.purpose;
  if (item.id === "certificate_of_origin") {
    const value = answers.value_at_most_usd_2000;
    applicability = `${item.purpose} ${value === "yes" ? ORIGIN_SIMPLE : value === "no" ? ORIGIN_FULL : ORIGIN_UNKNOWN}`;
  }
  if (commodity.id === "roasted_coffee" && item.sources.some((id) => sourceById.get(id).mentionsCoffee)) caveats.push(ROASTED_CAVEAT);
  if (status === "prepared") caveats.push("You said this is ready. This site has not checked it.");
  if (item.sources.length === 0 && !item.demo) caveats.push(`${NEEDS_VERIFICATION}: no official source in this catalogue.`);
  else if (status === "source_check_needed" || status === "unknown") caveats.push(`${NEEDS_VERIFICATION}: the official sources found do not settle it.`);
  return {
    id: item.id,
    stage: item.stage,
    title: item.title,
    purpose: item.purpose,
    applicability,
    status,
    who: item.who,
    question: status === "not_applicable" ? null : item.question ?? null,
    answer,
    nextStep: status === "prepared" || status === "not_applicable" ? null : item.nextStep,
    demo: Boolean(item.demo),
    sources: item.sources.map((id) => sourceView(sourceById.get(id))),
    caveats,
  };
}

function checkAnswers(answers) {
  if (answers === undefined || answers === null) return { ok: true, answers: {} };
  if (typeof answers !== "object" || Array.isArray(answers)) return refuse("Answers must be an object of question id to yes, no or not_sure.", "answers");
  for (const [id, value] of Object.entries(answers)) {
    if (!QUESTIONS.some((q) => q.id === id)) return refuse(`There is no question "${id}". Questions: ${QUESTIONS.map((q) => q.id).join(", ")}.`, "answers");
    if (!ANSWERS.includes(value)) return refuse(`The answer to ${id} must be yes, no or not_sure.`, "answers");
  }
  return { ok: true, answers };
}

/** What this site is and is not, with today's date in East Africa Time. */
export function getTradeReadyProfile(now = new Date()) {
  const today = todayIso(now);
  return {
    ok: true,
    name: "TradeBridge TradeReady",
    notice: NOTICE,
    catalogueVersion: CATALOGUE_VERSION,
    checkedAt: CHECKED_AT,
    route: "Kampala, Uganda to Nairobi or Mombasa, Kenya, by road, inside the East African Community",
    commodities: COMMODITIES.map(({ id, label }) => ({ id, label })),
    markets: MARKETS.map((m) => `${m.city}, ${m.country}`),
    questions: QUESTIONS,
    capabilities: CAPABILITIES,
    cannotDo: CANNOT_DO,
    disclaimer: DISCLAIMER,
    today: dated(today),
    latestShipDate: addDays(today, MAX_DAYS_AHEAD),
  };
}

/**
 * The readiness checklist for one lot. Ship date is optional and only says how many days are left. Answers are the
 * visitor's own, and the only thing that marks a line prepared.
 */
export function assessReadiness(input, now = new Date()) {
  if (!input || typeof input !== "object") return refuse("Give the destination, commodity and quantity.", "destination");
  const market = findMarket(input.destination);
  if (!market) return refuse(`TradeReady covers ${MARKETS.map((m) => m.city).join(" and ")}, Kenya, from Kampala.`, "destination");
  const commodity = COMMODITIES.find((c) => c.id === input.commodity);
  if (!commodity) return refuse(`Commodity must be one of ${COMMODITIES.map((c) => c.id).join(", ")}.`, "commodity");
  const kg = input.quantityKg;
  if (typeof kg !== "number" || !Number.isFinite(kg) || kg <= 0 || kg > MAX_KG) return refuse(`Quantity must be a number of kg above 0 and at most ${kgText(MAX_KG)}.`, "quantityKg");
  const today = todayIso(now);
  let shipDate = null;
  if (input.shipDate !== undefined && input.shipDate !== null && input.shipDate !== "") {
    if (!realDate(input.shipDate)) return refuse("Ship date must be a real date as YYYY-MM-DD.", "shipDate");
    const days = daysBetween(today, input.shipDate);
    if (days < 0 || days > MAX_DAYS_AHEAD) return refuse(`Ship date must be from today (${today}) up to ${MAX_DAYS_AHEAD} days ahead.`, "shipDate");
    shipDate = { ...dated(input.shipDate), daysFromToday: days };
  }
  const sellTo = findSellTo(input.sellingTo);
  if (!sellTo) return refuse(`Selling to must be one of: ${SELL_TO.map((t) => t.country).join(", ")}.`, "sellingTo");
  const checked = checkAnswers(input.answers);
  if (!checked.ok) return checked;

  const lines = sellTo.id === "kenya" ? ITEMS : [...ITEMS, ...demoFor(sellTo)];
  const items = lines.map((item) => itemView(item, { commodity, answers: checked.answers, sellTo }));
  const counts = Object.fromEntries(STATUSES.map((s) => [s, items.filter((i) => i.status === s).length]));
  return {
    ok: true,
    notice: NOTICE,
    catalogueVersion: CATALOGUE_VERSION,
    assessedAt: now.toISOString(),
    request: {
      origin: "Kampala, Uganda",
      destination: `${market.city}, ${market.country}`,
      commodity: commodity.id,
      commodityLabel: commodity.label,
      quantityKg: kg,
      bags: Math.round((kg / BAG_KG) * 10) / 10,
      shipDate,
      sellingTo: sellTo.id === "kenya" ? null : sellTo.country,
    },
    method: `A fixed checklist from a small catalogue of official Ugandan, Kenyan and EAC pages. Lines are not chosen or written by AI, and only your answers mark a line prepared.${sellTo.id === "kenya" ? "" : ` The lines for selling to ${sellTo.country} are demo examples, not from that catalogue.`}`,
    summary: counts,
    items,
    disclaimer: DISCLAIMER,
  };
}

/** The official sources for one checklist line, or the whole catalogue, plus the lines no source settles. */
export function findSources(input = {}) {
  const itemId = input?.itemId;
  if (itemId !== undefined && itemId !== null && itemId !== "" && !itemById.has(itemId)) {
    return refuse(`There is no checklist line "${itemId}". Lines: ${ITEMS.map((i) => i.id).join(", ")}.`, "itemId");
  }
  const item = itemId ? itemById.get(itemId) : null;
  const ids = item ? item.sources : SOURCES.map((s) => s.id);
  const open = (item ? [item] : ITEMS).filter((i) => i.fixedStatus || i.sources.length === 0);
  return {
    ok: true,
    catalogueVersion: CATALOGUE_VERSION,
    checkedAt: CHECKED_AT,
    item: item ? { id: item.id, title: item.title } : null,
    sources: ids.map((id) => sourceView(sourceById.get(id))),
    needsVerification: open.map((i) => ({ id: i.id, title: i.title, status: i.fixedStatus, why: i.purpose, ask: i.nextStep })),
    note: `Only these official pages are used. Anything not in them is "${NEEDS_VERIFICATION}".`,
  };
}
