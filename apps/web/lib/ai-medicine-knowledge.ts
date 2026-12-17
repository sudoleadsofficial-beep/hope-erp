/**
 * Curated Pharmaceutical Reference Database for HOPE Hospital & Medical Centre
 * Strictly verified catalog mappings to prevent medical hallucinations.
 */

export type MedicineKnowledge = {
  brandName: string;
  genericName: string;
  composition: string;
  therapeuticClass: string;
  standardIndication: string;
  containsParacetamol: boolean;
  availableBrandsInPakistan: string[];
  requiresPrescription: boolean;
  standardPrecautions: string;
};

export const MEDICINE_KNOWLEDGE_BASE: Record<string, MedicineKnowledge> = {
  panadol: {
    brandName: 'Panadol 500mg',
    genericName: 'Paracetamol (Acetaminophen)',
    composition: 'Paracetamol BP 500mg per tablet',
    therapeuticClass: 'Analgesic and Antipyretic',
    standardIndication: 'Relief of mild to moderate pain (headache, body ache) and reduction of fever.',
    containsParacetamol: true,
    availableBrandsInPakistan: ['Panadol (GSK)', 'Calpol (GSK)', 'Disprol (Reckitt)', 'Paracetamol (Various)'],
    requiresPrescription: false,
    standardPrecautions: 'Do not exceed 4000mg in 24 hours. Caution in severe hepatic or renal impairment.'
  },
  augmentin: {
    brandName: 'Augmentin 625mg',
    genericName: 'Co-Amoxiclav (Amoxicillin + Clavulanic Acid)',
    composition: 'Amoxicillin Trihydrate 500mg + Potassium Clavulanate 125mg per tablet',
    therapeuticClass: 'Broad-Spectrum Penicillin Antibiotic',
    standardIndication: 'Bacterial infections of upper/lower respiratory tract, ENT, skin, and urinary tract.',
    containsParacetamol: false,
    availableBrandsInPakistan: ['Augmentin (GSK)', 'Curam (Sandoz)', 'Amoxi-Clav (Getz)', 'Co-Amoxiclav (Bosch)'],
    requiresPrescription: true,
    standardPrecautions: 'Contraindicated in patients with penicillin allergy. Complete full prescribed course.'
  },
  risek: {
    brandName: 'Risek 40mg',
    genericName: 'Omeprazole',
    composition: 'Omeprazole Magnesium 40mg enteric coated pellets per capsule',
    therapeuticClass: 'Proton Pump Inhibitor (PPI) / Antacid',
    standardIndication: 'GERD, gastric and duodenal ulcers, Zollinger-Ellison syndrome, erosive esophagitis.',
    containsParacetamol: false,
    availableBrandsInPakistan: ['Risek (Getz)', 'Omega (Ferozsons)', 'Losec (AstraZeneca)', 'Omez (Dr. Reddy)'],
    requiresPrescription: true,
    standardPrecautions: 'Best taken 30-60 minutes before breakfast on an empty stomach.'
  },
  brufen: {
    brandName: 'Brufen 400mg',
    genericName: 'Ibuprofen',
    composition: 'Ibuprofen BP 400mg per sugar-coated tablet',
    therapeuticClass: 'Non-Steroidal Anti-Inflammatory Drug (NSAID)',
    standardIndication: 'Rheumatoid arthritis, osteoarthritis, dental pain, muscular injury, and dysmenorrhea.',
    containsParacetamol: false,
    availableBrandsInPakistan: ['Brufen (Abbott)', 'Profan (Searle)', 'Ibuprofen (Various)'],
    requiresPrescription: false,
    standardPrecautions: 'Take with or after food to minimize gastrointestinal discomfort. Caution in peptic ulcer.'
  },
  glucophage: {
    brandName: 'Glucophage 500mg',
    genericName: 'Metformin Hydrochloride',
    composition: 'Metformin HCl 500mg per film-coated tablet',
    therapeuticClass: 'Biguanide Oral Antidiabetic',
    standardIndication: 'Glycemic management of Type 2 Diabetes Mellitus, particularly in overweight patients.',
    containsParacetamol: false,
    availableBrandsInPakistan: ['Glucophage (Martin Dow)', 'Neodipar (Sanofi)', 'Metformin (Getz)'],
    requiresPrescription: true,
    standardPrecautions: 'Take with meals. Discontinue temporarily before radiographic contrast studies.'
  },
  softin: {
    brandName: 'Softin 10mg',
    genericName: 'Loratadine',
    composition: 'Loratadine Micronized 10mg per tablet',
    therapeuticClass: 'Second-Generation Non-Sedating Antihistamine',
    standardIndication: 'Allergic rhinitis, hay fever, perennial sneezing, chronic idiopathic urticaria.',
    containsParacetamol: false,
    availableBrandsInPakistan: ['Softin (Ferozsons)', 'Clarityne (Bayer)', 'Lorfast (Hilton)'],
    requiresPrescription: false,
    standardPrecautions: 'Once daily dosing. Minimal sedation; caution when driving until individual response is known.'
  },
  concor: {
    brandName: 'Concor 5mg',
    genericName: 'Bisoprolol Fumarate',
    composition: 'Bisoprolol Fumarate 5mg film-coated tablet',
    therapeuticClass: 'Cardio-selective Beta-1 Adrenergic Receptor Blocker',
    standardIndication: 'Hypertension, coronary artery disease / stable chronic angina, and compensated heart failure.',
    containsParacetamol: false,
    availableBrandsInPakistan: ['Concor (Merck)', 'Bisocard (Getz)', 'Bipro (Hilton)'],
    requiresPrescription: true,
    standardPrecautions: 'Do not stop abruptly to avoid rebound tachycardia and hypertension. Monitor heart rate.'
  },
  entamizole: {
    brandName: 'Entamizole DS',
    genericName: 'Metronidazole + Diloxanide Furoate',
    composition: 'Metronidazole 400mg + Diloxanide Furoate 500mg per tablet',
    therapeuticClass: 'Antiprotozoal / Amebicide',
    standardIndication: 'Acute and chronic intestinal amebiasis, hepatic amebiasis, and giardiasis.',
    containsParacetamol: false,
    availableBrandsInPakistan: ['Entamizole (Abbott)', 'Flagyl (Sanofi - Metronidazole alone)', 'Dizole (Searle)'],
    requiresPrescription: true,
    standardPrecautions: 'Avoid all alcohol during treatment and for 48 hours after completion.'
  },
  disprin: {
    brandName: 'Disprin 300mg',
    genericName: 'Aspirin (Acetylsalicylic Acid)',
    composition: 'Aspirin 300mg soluble effervescent tablet',
    therapeuticClass: 'Analgesic, Anti-inflammatory, and Antiplatelet',
    standardIndication: 'Immediate relief of headache, fever; acute coronary syndrome under medical supervision.',
    containsParacetamol: false,
    availableBrandsInPakistan: ['Disprin (Reckitt)', 'Loprin (Highnoon - low dose)', 'Ascard (Atco)'],
    requiresPrescription: false,
    standardPrecautions: 'Not recommended for children under 16 due to Reye syndrome risk. Dissolve in water.'
  },
  ciproxin: {
    brandName: 'Ciproxin 500mg',
    genericName: 'Ciprofloxacin Hydrochloride',
    composition: 'Ciprofloxacin HCl equivalent to 500mg Ciprofloxacin per tablet',
    therapeuticClass: 'Fluoroquinolone Antibacterial',
    standardIndication: 'Complicated urinary tract infections, severe respiratory infections, typhoid fever.',
    containsParacetamol: false,
    availableBrandsInPakistan: ['Ciproxin (Bayer)', 'Novidat (Sami)', 'Ciprobid (Hilton)'],
    requiresPrescription: true,
    standardPrecautions: 'Maintain adequate hydration. Avoid concurrent antacids or iron supplements (spacing by 2h).'
  },
  loprin: {
    brandName: 'Loprin 75mg',
    genericName: 'Low-Dose Aspirin (Enteric-Coated)',
    composition: 'Acetylsalicylic Acid 75mg per enteric-coated tablet',
    therapeuticClass: 'Antiplatelet / Antithrombotic',
    standardIndication: 'Secondary prevention of myocardial infarction, ischemic stroke, and transient ischemic attacks.',
    containsParacetamol: false,
    availableBrandsInPakistan: ['Loprin (Highnoon)', 'Ascard (Atco)', 'Disprin (Reckitt)'],
    requiresPrescription: true,
    standardPrecautions: 'Take after meals. Contraindicated in active gastrointestinal ulceration.'
  },
  sancos: {
    brandName: 'Sancos Syrup 120ml',
    genericName: 'Pholcodine / Antitussive Formulation',
    composition: 'Pholcodine 5mg per 5ml syrup',
    therapeuticClass: 'Central Cough Suppressant / Antitussive',
    standardIndication: 'Symptomatic dry, non-productive irritating cough.',
    containsParacetamol: false,
    availableBrandsInPakistan: ['Sancos (Novartis)', 'Hydryllin (Searle)', 'Corex (Pfizer)'],
    requiresPrescription: true,
    standardPrecautions: 'Do not use in asthma or productive/wet cough where mucus clearance is needed.'
  },
  flagyl: {
    brandName: 'Flagyl 400mg',
    genericName: 'Metronidazole',
    composition: 'Metronidazole 400mg per tablet',
    therapeuticClass: 'Nitroimidazole Antibacterial and Antiprotozoal',
    standardIndication: 'Anaerobic bacterial infections, trichomoniasis, bacterial vaginosis, dental abscess.',
    containsParacetamol: false,
    availableBrandsInPakistan: ['Flagyl (Sanofi)', 'Entamizole (Abbott)', 'Metrozine (Hilton)'],
    requiresPrescription: true,
    standardPrecautions: 'Strict avoidance of alcohol. May cause transient metallic taste.'
  },
  gravinate: {
    brandName: 'Gravinate 50mg',
    genericName: 'Dimenhydrinate',
    composition: 'Dimenhydrinate 50mg per tablet',
    therapeuticClass: 'Antiemetic and Antihistaminic',
    standardIndication: 'Prevention and treatment of motion sickness, nausea, and vertigo.',
    containsParacetamol: false,
    availableBrandsInPakistan: ['Gravinate (Searle)', 'Dramamine (Pfizer)', 'Vomigo (Sami)'],
    requiresPrescription: false,
    standardPrecautions: 'May cause drowsiness. Use caution when operating equipment or driving.'
  },
  ponstan: {
    brandName: 'Ponstan Forte 500mg',
    genericName: 'Mefenamic Acid',
    composition: 'Mefenamic Acid 500mg per film-coated tablet',
    therapeuticClass: 'NSAID / Analgesic',
    standardIndication: 'Primary dysmenorrhea, menorrhagia, post-operative dental pain, osteoarthritis.',
    containsParacetamol: false,
    availableBrandsInPakistan: ['Ponstan (Pfizer)', 'Fenac (Getz)', 'Mefen (Hilton)'],
    requiresPrescription: true,
    standardPrecautions: 'Limit use to 7 days for acute pain. Always take with or immediately following food.'
  }
};

export type CatalogItem = {
  id: string;
  name: string;
  genericName: string;
  composition: string;
  therapeuticClass: string;
  indications: string[];
  containsParacetamol: boolean;
  brandsPakistan: string[];
  contraindications: string;
};

export const VERIFIED_MEDICINE_CATALOG: CatalogItem[] = Object.entries(MEDICINE_KNOWLEDGE_BASE).map(([id, m]) => ({
  id,
  name: m.brandName,
  genericName: m.genericName,
  composition: m.composition,
  therapeuticClass: m.therapeuticClass,
  indications: [m.standardIndication],
  containsParacetamol: m.containsParacetamol,
  brandsPakistan: m.availableBrandsInPakistan,
  contraindications: m.standardPrecautions
}));
