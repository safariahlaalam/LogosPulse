import { ClinicalOntologyItem, OntologyDomain } from '../types/ecg';

/**
 * Exhaustive clinical ontology of ECG-influencing presentations, cardiovascular diseases,
 * arrhythmias, channelopathies, drugs/toxins, CIEDs, surgeries, electrolytes, systemic states,
 * technical artifacts, and familial conditions.
 */
export const CLINICAL_ONTOLOGY: ClinicalOntologyItem[] = [
  // =========================================================================
  // 1. ACUTE PRESENTATIONS & SYMPTOMS
  // =========================================================================
  {
    id: 'pres-chest-pain',
    label: 'Acute Chest Pain / Angina / Suspected ACS',
    domain: 'presentation',
    category: 'Acute Presentation',
    ecgEffect: 'Screen for hyperacute T, ST elevation/depression, Wellens, de Winter',
    aliases: ['acs', 'angina', 'substernal pain', 'pressure', 'mi', 'ischemia'],
  },
  {
    id: 'pres-syncope',
    label: 'Unexplained Syncope / Drop Attack',
    domain: 'presentation',
    category: 'Acute Presentation',
    ecgEffect: 'Screen for AV block, WPW, Brugada, LQTS, ARVC epsilon wave, HCM',
    aliases: ['fainting', 'loss of consciousness', 'loc', 'arrhythmogenic syncope'],
  },
  {
    id: 'pres-palpitations',
    label: 'Acute Palpitations / Racing Heart',
    domain: 'presentation',
    category: 'Acute Presentation',
    ecgEffect: 'Screen for SVT, AFib/AFlutter, PVCs, PACs, VT, pre-excitation',
    aliases: ['fluttering', 'tachycardia', 'skipped beats', 'racing'],
  },
  {
    id: 'pres-dyspnea',
    label: 'Acute Dyspnea / Orthopnea / Hypoxia',
    domain: 'presentation',
    category: 'Acute Presentation',
    ecgEffect: 'Screen for S1Q3T3 (PE), RV strain, ischemia, AFib with RVR, low voltage',
    aliases: ['shortness of breath', 'sob', 'respiratory distress', 'pe'],
  },
  {
    id: 'pres-cardiac-arrest',
    label: 'Post-Cardiac Arrest / ROSC',
    domain: 'presentation',
    category: 'Acute Presentation',
    ecgEffect: 'Prioritize STEMI equivalents, QTc prolongation, Brugada, hyperkalemia',
    aliases: ['rosc', 'vf arrest', 'vt arrest', 'pea', 'asystole'],
  },
  {
    id: 'pres-overdose',
    label: 'Suspected Drug Overdose / Toxidrome',
    domain: 'presentation',
    category: 'Acute Presentation',
    ecgEffect: 'Terminal R in aVR >3mm (Na+ blockade), QTc >500ms, sinus bradycardia',
    aliases: ['toxicity', 'poisoning', 'ingestion', 'tca overdose', 'beta blocker overdose'],
  },
  {
    id: 'pres-pleuritic',
    label: 'Pleuritic Positional Chest Pain (Relieved Leaning Forward)',
    domain: 'presentation',
    category: 'Acute Presentation',
    ecgEffect: 'Diffuse concave ST elevation + PR depression (Spodick sign)',
    aliases: ['pericardial pain', 'friction rub'],
  },

  // =========================================================================
  // 2. CARDIOVASCULAR, STRUCTURAL, PERICARDIAL & CONGENITAL DISEASES
  // =========================================================================
  {
    id: 'cv-stemi-ant',
    label: 'Anterior STEMI (LAD Territory)',
    domain: 'cardiovascular',
    category: 'Ischemic Heart Disease',
    ecgEffect: 'ST elevation V1–V4 ± aVL/I with reciprocal inferior ST depression',
    aliases: ['lad occlusion', 'anterior wall mi', 'stemi'],
  },
  {
    id: 'cv-stemi-inf',
    label: 'Inferior STEMI (RCA / LCx Territory)',
    domain: 'cardiovascular',
    category: 'Ischemic Heart Disease',
    ecgEffect: 'ST elevation II, III, aVF + reciprocal aVL depression; check V4R for RV MI',
    aliases: ['rca', 'inferior mi', 'rv infarct'],
  },
  {
    id: 'cv-wellens',
    label: 'Wellens Syndrome (Critical Proximal LAD Stenosis)',
    domain: 'cardiovascular',
    category: 'Ischemic Heart Disease',
    ecgEffect: 'Biphasic (Type A) or deeply symmetric inverted (Type B) T-waves in V2–V3',
    aliases: ['lad stenosis', 'biphasic t wave', 'pseudo-normalization'],
  },
  {
    id: 'cv-dewinter',
    label: 'de Winter T-Wave Pattern (Proximal LAD Occlusion Equivalent)',
    domain: 'cardiovascular',
    category: 'Ischemic Heart Disease',
    ecgEffect: '1–3mm upsloping J-point ST depression + tall symmetric T in V1–V6, STE in aVR',
    aliases: ['stemi equivalent', 'upsloping st depression'],
  },
  {
    id: 'cv-prior-mi',
    label: 'Prior Myocardial Infarction / Ischemic Scar / LV Aneurysm',
    domain: 'cardiovascular',
    category: 'Ischemic Heart Disease',
    ecgEffect: 'Pathologic Q-waves (≥40ms or >25% R-wave), persistent STE in aneurysm',
    aliases: ['old mi', 'q waves', 'cad', 'coronary artery disease'],
  },
  {
    id: 'cv-hcm',
    label: 'Hypertrophic Cardiomyopathy (HCM / HOCM / Apical Yamaguchi)',
    domain: 'cardiovascular',
    category: 'Cardiomyopathy',
    ecgEffect: 'High LVH voltage, dagger-like septal Q-waves (I, aVL, V5–V6), giant inverted T',
    aliases: ['hocm', 'ihss', 'yamaguchi', 'dagger q waves', 'lvh'],
  },
  {
    id: 'cv-arvc',
    label: 'Arrhythmogenic Right Ventricular Cardiomyopathy (ARVC)',
    domain: 'cardiovascular',
    category: 'Cardiomyopathy',
    ecgEffect: 'Epsilon waves in V1–V3, localized QRS prolongation >110ms, TWI V1–V3',
    aliases: ['arvd', 'epsilon wave', 'rv dysplasia'],
  },
  {
    id: 'cv-takotsubo',
    label: 'Takotsubo (Stress) Cardiomyopathy',
    domain: 'cardiovascular',
    category: 'Cardiomyopathy',
    ecgEffect: 'Anterior STE transitioning to diffuse deep T-wave inversions & marked QTc prolongation',
    aliases: ['broken heart syndrome', 'apical ballooning'],
  },
  {
    id: 'cv-amyloid',
    label: 'Cardiac Amyloidosis / Infiltrative Cardiomyopathy',
    domain: 'cardiovascular',
    category: 'Cardiomyopathy',
    ecgEffect: 'Low limb QRS voltage despite LV wall thickening (pseudo-infarct Q-waves)',
    aliases: ['attr', 'al amyloid', 'sarcoidosis', 'low voltage'],
  },
  {
    id: 'cv-pericarditis',
    label: 'Acute Pericarditis / Myopericarditis',
    domain: 'cardiovascular',
    category: 'Pericardial / Myocardial',
    ecgEffect: 'Diffuse concave ST elevation (except aVR/V1), PR depression, Spodick downsloping TP',
    aliases: ['pericardial effusion', 'spodick', 'pr depression'],
  },
  {
    id: 'cv-tamponade',
    label: 'Large Pericardial Effusion / Cardiac Tamponade',
    domain: 'cardiovascular',
    category: 'Pericardial / Myocardial',
    ecgEffect: 'Low QRS voltage (<5mm limb, <10mm precordial) + electrical alternans',
    aliases: ['electrical alternans', 'effusion'],
  },
  {
    id: 'cv-pe',
    label: 'Acute Pulmonary Embolism / Cor Pulmonale',
    domain: 'cardiovascular',
    category: 'Pulmonary Vascular',
    ecgEffect: 'Sinus tachycardia, S1Q3T3, TWI in V1–V4 + III/aVF, new incomplete/complete RBBB',
    aliases: ['s1q3t3', 'rv strain', 'pulmonary hypertension', 'dvt'],
  },
  {
    id: 'cv-valvular',
    label: 'Severe Valvular Heart Disease (AS / AR / MS / MR)',
    domain: 'cardiovascular',
    category: 'Valvular Disease',
    ecgEffect: 'LVH with strain (AS), P-mitrale bifid P-waves & AFib (MS), RVH',
    aliases: ['aortic stenosis', 'mitral stenosis', 'p mitrale', 'lafb'],
  },
  {
    id: 'cv-dextrocardia',
    label: 'Dextrocardia / Situs Inversus / Congenital Heart Disease',
    domain: 'cardiovascular',
    category: 'Congenital Heart Disease',
    ecgEffect: 'Global negativity in Lead I (inverted P, QRS, T), positive aVR, reverse R progression',
    aliases: ['situs inversus', 'ebstein', 'asd', 'tof', 'tetralogy'],
  },

  // =========================================================================
  // 3. ARRHYTHMIAS, CONDUCTION DISORDERS & INHERITED CHANNELOPATHIES
  // =========================================================================
  {
    id: 'arr-afib',
    label: 'Atrial Fibrillation (AFib) / Atrial Flutter',
    domain: 'arrhythmia',
    category: 'Supraventricular Arrhythmia',
    ecgEffect: 'Irregularly irregular RR without P-waves (AFib) or sawtooth F-waves at ~300 bpm',
    aliases: ['af', 'aflutter', 'rvr', 'ashman phenomenon'],
  },
  {
    id: 'arr-wpw',
    label: 'Wolff-Parkinson-White (WPW) / Pre-Excitation Syndrome',
    domain: 'arrhythmia',
    category: 'Pre-Excitation',
    ecgEffect: 'Short PR (<120ms), slurred delta wave upstroke, wide QRS, secondary ST-T changes',
    aliases: ['delta wave', 'accessory pathway', 'bundle of kent', 'avrt'],
  },
  {
    id: 'arr-avblock',
    label: 'AV Conduction Block (1st, Mobitz I, Mobitz II, 3rd Degree CHB)',
    domain: 'arrhythmia',
    category: 'Conduction Disorder',
    ecgEffect: 'PR >200ms, progressive PR lengthening, dropped QRS, or complete AV dissociation',
    aliases: ['wenckebach', 'mobitz', 'complete heart block', 'chb', 'av dissociation'],
  },
  {
    id: 'arr-bbb',
    label: 'Bundle Branch / Fascicular Block (LBBB, RBBB, LAFB, LPFB)',
    domain: 'arrhythmia',
    category: 'Conduction Disorder',
    ecgEffect: 'QRS ≥120ms; RSR′ in V1–V3 (RBBB) or broad monophasic R in I, V5–V6 (LBBB)',
    aliases: ['lbbb', 'rbbb', 'lafb', 'lpfb', 'bifascicular', 'trifascicular', 'sgarbossa'],
  },
  {
    id: 'arr-brugada',
    label: 'Brugada Syndrome (Type 1 Coved / Type 2 Saddleback)',
    domain: 'arrhythmia',
    category: 'Inherited Channelopathy',
    ecgEffect: 'Coved ≥2mm ST elevation + symmetric negative T-wave in V1–V2 (SCN5A)',
    aliases: ['scn5a', 'coved st', 'sudden nocturnal death'],
  },
  {
    id: 'arr-lqts',
    label: 'Congenital Long QT Syndrome (LQTS Type 1, 2, 3)',
    domain: 'arrhythmia',
    category: 'Inherited Channelopathy',
    ecgEffect: 'QTc >470–500ms, broad-based (LQT1), notched/bifid (LQT2), or late-onset T (LQT3)',
    aliases: ['long qt', 'torsades', 'tdp', 'romano-ward', 'jervell'],
  },
  {
    id: 'arr-sqts-cpvt',
    label: 'Short QT Syndrome (SQTS) / CPVT / Early Repolarization Syndrome',
    domain: 'arrhythmia',
    category: 'Inherited Channelopathy',
    ecgEffect: 'QTc <340ms with tall peaked T (SQTS) or bidirectional VT on exertion (CPVT)',
    aliases: ['short qt', 'cpvt', 'bidirectional vt', 'j-point elevation'],
  },

  // =========================================================================
  // 4. ACTIVE MEDICATIONS & TOXICOLOGY (ECG-ALTERING AGENTS)
  // =========================================================================
  {
    id: 'med-amiodarone',
    label: 'Amiodarone (Class III Antiarrhythmic)',
    domain: 'medication',
    category: 'Antiarrhythmic (Class III)',
    ecgEffect: 'Sinus bradycardia, PR & QRS prolongation, marked QTc prolongation (low TdP rate)',
    aliases: ['cordarone', 'pacerone', 'class iii'],
    defaultDoseHint: '200 mg PO daily',
  },
  {
    id: 'med-sotalol',
    label: 'Sotalol / Dofetilide / Ibutilide (Class III K+ Blockers)',
    domain: 'medication',
    category: 'Antiarrhythmic (Class III)',
    ecgEffect: 'Dose-dependent QTc prolongation with high Torsades de Pointes risk + bradycardia',
    aliases: ['betapace', 'tikosyn', 'corvert'],
    defaultDoseHint: '80 mg PO BID',
  },
  {
    id: 'med-flecainide',
    label: 'Flecainide / Propafenone (Class IC Na+ Channel Blockers)',
    domain: 'medication',
    category: 'Antiarrhythmic (Class IC)',
    ecgEffect: 'Use-dependent QRS widening (>25% = toxicity), PR prolongation, Brugada unmasking',
    aliases: ['tambocor', 'rythmol', 'class ic', 'pill in pocket'],
    defaultDoseHint: '100 mg PO BID',
  },
  {
    id: 'med-procainamide',
    label: 'Procainamide / Quinidine / Disopyramide (Class IA)',
    domain: 'medication',
    category: 'Antiarrhythmic (Class IA)',
    ecgEffect: 'QRS widening AND QTc prolongation (blocks both INa and IKr)',
    aliases: ['pronestyl', 'class ia'],
    defaultDoseHint: '20–50 mg/min IV load',
  },
  {
    id: 'med-betablocker',
    label: 'Beta-Blocker (Metoprolol, Carvedilol, Bisoprolol, Propranolol, Atenolol)',
    domain: 'medication',
    category: 'Rate / AV Nodal Agent',
    ecgEffect: 'Sinus bradycardia, PR interval prolongation, AV block in overdose',
    aliases: ['metoprolol', 'lopressor', 'toprol', 'carvedilol', 'coreg', 'bisoprolol', 'propranolol', 'esmolol'],
    defaultDoseHint: '50 mg PO BID',
  },
  {
    id: 'med-ccb',
    label: 'Non-DHP Calcium Channel Blocker (Diltiazem, Verapamil)',
    domain: 'medication',
    category: 'Rate / AV Nodal Agent',
    ecgEffect: 'Sinus node suppression, PR prolongation, high-grade AV block in toxicity',
    aliases: ['diltiazem', 'cardizem', 'verapamil', 'calan'],
    defaultDoseHint: '120 mg ER PO daily',
  },
  {
    id: 'med-digoxin',
    label: 'Digoxin (Cardiac Glycoside)',
    domain: 'medication',
    category: 'Rate / Inotrope Agent',
    ecgEffect: 'Scooped/sagging ST depression ("Salvador Dali"), short QT, T inversion; PAT w/ block in toxicity',
    aliases: ['lanoxin', 'digitalis', 'salvador dali', 'bidirectional vt'],
    defaultDoseHint: '0.125 mg PO daily',
  },
  {
    id: 'med-ivabradine',
    label: 'Ivabradine (If Funny-Channel Inhibitor)',
    domain: 'medication',
    category: 'Rate Control Agent',
    ecgEffect: 'Selective sinus rate reduction without PR or QRS widening',
    aliases: ['corlanor'],
    defaultDoseHint: '5 mg PO BID',
  },
  {
    id: 'med-macrolide-fq',
    label: 'QT-Prolonging Antibiotic (Azithromycin, Erythromycin, Levofloxacin, Moxifloxacin)',
    domain: 'medication',
    category: 'QT-Prolonging Antimicrobial',
    ecgEffect: 'IKr hERG blockade → QTc prolongation and Torsades de Pointes risk',
    aliases: ['azithromycin', 'zithromax', 'levofloxacin', 'levaquin', 'moxifloxacin', 'ciprofloxacin', 'fluoroquinolone', 'macrolide'],
    defaultDoseHint: '500 mg daily',
  },
  {
    id: 'med-azole',
    label: 'Azole Antifungal (Fluconazole, Voriconazole, Posaconazole)',
    domain: 'medication',
    category: 'QT-Prolonging Antimicrobial',
    ecgEffect: 'Direct IKr inhibition + CYP3A4 elevation of co-administered QT drugs',
    aliases: ['fluconazole', 'diflucan', 'voriconazole'],
    defaultDoseHint: '200 mg daily',
  },
  {
    id: 'med-antipsychotic',
    label: 'Antipsychotic (Haloperidol, Quetiapine, Ziprasidone, Olanzapine, Clozapine)',
    domain: 'medication',
    category: 'QT-Prolonging Psychotropic',
    ecgEffect: 'Dose-dependent QTc prolongation (especially IV haloperidol & ziprasidone)',
    aliases: ['haloperidol', 'haldol', 'quetiapine', 'seroquel', 'ziprasidone', 'geodon', 'risperidone', 'clozapine'],
    defaultDoseHint: '5 mg IV/PO',
  },
  {
    id: 'med-tca',
    label: 'Tricyclic Antidepressant (Amitriptyline, Nortriptyline, Doxepin)',
    domain: 'medication',
    category: 'Na+-Blocking / QT Psychotropic',
    ecgEffect: 'Sinus tachycardia, QRS >100ms, QTc prolongation, deep S in I/aVL & R >3mm in aVR',
    aliases: ['amitriptyline', 'elavil', 'nortriptyline', 'tca'],
    defaultDoseHint: '50 mg PO QHS',
  },
  {
    id: 'med-ssri-methadone',
    label: 'SSRI / Methadone / Ondansetron / Hydroxychloroquine',
    domain: 'medication',
    category: 'QT-Prolonging Agent',
    ecgEffect: 'QTc prolongation (Citalopram/Escitalopram, Methadone, IV Ondansetron, HCQ)',
    aliases: ['citalopram', 'celexa', 'escitalopram', 'lexapro', 'methadone', 'ondansetron', 'zofran', 'hydroxychloroquine', 'plaquenil'],
    defaultDoseHint: 'Standard dose',
  },
  {
    id: 'med-diuretics',
    label: 'Loop / Thiazide Diuretic (Furosemide, Torsemide, HCTZ, Chlorthalidone)',
    domain: 'medication',
    category: 'Electrolyte-Altering Drug',
    ecgEffect: 'Predisposes to hypokalemia & hypomagnesemia → U-waves, T flattening, long QTc',
    aliases: ['furosemide', 'lasix', 'bumetanide', 'torsemide', 'hctz', 'hydrochlorothiazide', 'chlorthalidone'],
    defaultDoseHint: '40 mg PO daily',
  },
  {
    id: 'med-raas-mra',
    label: 'ACEi / ARB / ARNI / Spironolactone / Eplerenone',
    domain: 'medication',
    category: 'Electrolyte-Altering Drug',
    ecgEffect: 'Predisposes to hyperkalemia → peaked T-waves, PR lengthening, QRS widening',
    aliases: ['lisinopril', 'losartan', 'entresto', 'sacubitril', 'spironolactone', 'aldactone', 'eplerenone'],
    defaultDoseHint: 'Daily regimen',
  },
  {
    id: 'med-lithium',
    label: 'Lithium Carbonate',
    domain: 'medication',
    category: 'Psychotropic / Ion Modulator',
    ecgEffect: 'Benign T-wave flattening/inversion, sinus node dysfunction / bradycardia, Brugada pattern',
    aliases: ['lithobid'],
    defaultDoseHint: '300 mg PO BID',
  },
  {
    id: 'med-chemo',
    label: 'Cardiotoxic Oncology Agent (Doxorubicin, 5-FU, Osimertinib, Arsenic Trioxide)',
    domain: 'medication',
    category: 'Oncology / Cardiotoxin',
    ecgEffect: 'Low voltage & ST-T changes (anthracyclines), coronary vasospasm (5-FU), QTc (arsenic/TKI)',
    aliases: ['doxorubicin', 'adriamycin', 'fluorouracil', '5-fu', 'osimertinib', 'arsenic', 'trastuzumab'],
    defaultDoseHint: 'Cycle active',
  },
  {
    id: 'med-sympathomimetic',
    label: 'Sympathomimetic / Vasopressor / Stimulant (Epinephrine, Norepinephrine, Cocaine)',
    domain: 'medication',
    category: 'Vasoactive / Stimulant',
    ecgEffect: 'Sinus tachycardia, PACs/PVCs, coronary vasospasm STE, tachyarrhythmias',
    aliases: ['epinephrine', 'norepinephrine', 'levophed', 'dopamine', 'dobutamine', 'cocaine', 'amphetamine', 'albuterol'],
    defaultDoseHint: 'Active infusion/exposure',
  },

  // =========================================================================
  // 5. CARDIAC IMPLANTABLE ELECTRONIC DEVICES (CIEDs)
  // =========================================================================
  {
    id: 'cied-ddd',
    label: 'Dual-Chamber Pacemaker (DDD / DDDR)',
    domain: 'cied',
    category: 'Pacemaker',
    ecgEffect: 'Atrial and/or RV pacing spikes; LBBB-like paced QRS; apply modified Sgarbossa criteria',
    aliases: ['pacemaker', 'ppm', 'ddd', 'dddr'],
  },
  {
    id: 'cied-vvi-leadless',
    label: 'Single-Chamber / Leadless Pacemaker (VVI / Micra / Aveir)',
    domain: 'cied',
    category: 'Pacemaker',
    ecgEffect: 'Ventricular pacing spikes (tiny in leadless devices) preceding wide RV-paced QRS',
    aliases: ['vvi', 'aai', 'micra', 'aveir', 'leadless'],
  },
  {
    id: 'cied-crt',
    label: 'Cardiac Resynchronization Therapy (CRT-P / CRT-D Biventricular Pacing)',
    domain: 'cied',
    category: 'Biventricular / Conduction Pacing',
    ecgEffect: 'Narrower biventricularly paced QRS with positive R-wave in V1 and negative QRS in I/aVL',
    aliases: ['crt-d', 'crt-p', 'biv pacemaker', 'biventricular', 'lbbap', 'his bundle pacing'],
  },
  {
    id: 'cied-icd',
    label: 'Implantable Cardioverter-Defibrillator (Transvenous / Subcutaneous ICD)',
    domain: 'cied',
    category: 'Defibrillator',
    ecgEffect: 'Baseline intrinsic or backup paced rhythm; evaluate post-shock ST shifts',
    aliases: ['icd', 's-icd', 'defibrillator', 'aicd'],
  },

  // =========================================================================
  // 6. CARDIAC SURGICAL & INTERVENTIONAL HISTORY
  // =========================================================================
  {
    id: 'surg-cabg',
    label: 'Coronary Artery Bypass Grafting (CABG)',
    domain: 'surgical',
    category: 'Cardiac Surgery',
    ecgEffect: 'Post-pericardiotomy diffuse T-wave inversions, new RBBB/LAFB, post-op AFib risk',
    aliases: ['bypass', 'lima', 'svg', 'sternotomy'],
  },
  {
    id: 'surg-pci',
    label: 'Percutaneous Coronary Intervention (PCI / Drug-Eluting Stent)',
    domain: 'surgical',
    category: 'Interventional Cardiology',
    ecgEffect: 'Reperfusion T-wave inversion, accelerated idioventricular rhythm (AIVR), or stent thrombosis STE',
    aliases: ['stent', 'des', 'angioplasty', 'ptca'],
  },
  {
    id: 'surg-tavr-savr',
    label: 'Aortic / Mitral Valve Replacement or Repair (TAVR / SAVR / Mechanical)',
    domain: 'surgical',
    category: 'Valvular Intervention',
    ecgEffect: 'High incidence of new-onset LBBB and high-degree AV block post-TAVR',
    aliases: ['tavr', 'tavi', 'savr', 'mvr', 'avr', 'mechanical valve', 'bioprosthetic'],
  },
  {
    id: 'surg-ablation',
    label: 'Catheter Ablation / MAZE Procedure',
    domain: 'surgical',
    category: 'Electrophysiology Procedure',
    ecgEffect: 'Atypical atrial flutter circuits, loss of delta wave, or post-ablation repolarization memory',
    aliases: ['pvi', 'maze', 'cryoablation', 'rfa', 't-wave memory'],
  },
  {
    id: 'surg-transplant',
    label: 'Orthotopic Heart Transplant',
    domain: 'surgical',
    category: 'Transplant',
    ecgEffect: 'Elevated resting HR (90–110 bpm denervated), RBBB, dual P-waves (biatrial anastomosis)',
    aliases: ['oht', 'cardiac transplant', 'dual p waves'],
  },

  // =========================================================================
  // 7. ELECTROLYTE & ACID-BASE ABNORMALITIES
  // =========================================================================
  {
    id: 'elec-hyperk',
    label: 'Hyperkalemia (Elevated Serum K+)',
    domain: 'electrolyte',
    category: 'Electrolyte Disorder',
    ecgEffect: 'Tall tented symmetric T-waves → PR prolongation → flattened P → wide QRS → sine wave',
    aliases: ['high potassium', 'k+', 'peaked t', 'sine wave'],
  },
  {
    id: 'elec-hypok',
    label: 'Hypokalemia (Low Serum K+)',
    domain: 'electrolyte',
    category: 'Electrolyte Disorder',
    ecgEffect: 'ST depression, T-wave flattening/inversion, prominent U-waves, pseudo-prolonged QU',
    aliases: ['low potassium', 'u wave'],
  },
  {
    id: 'elec-hyperca',
    label: 'Hypercalcemia (Elevated Serum Ca2+)',
    domain: 'electrolyte',
    category: 'Electrolyte Disorder',
    ecgEffect: 'Shortened QTc interval via absent/short ST segment; Osborn J-waves in severe cases',
    aliases: ['high calcium', 'short qt'],
  },
  {
    id: 'elec-hypoca',
    label: 'Hypocalcemia (Low Serum Ca2+)',
    domain: 'electrolyte',
    category: 'Electrolyte Disorder',
    ecgEffect: 'Markedly prolonged QTc via lengthening of the isoelectric ST segment (unchanged T width)',
    aliases: ['low calcium', 'long st'],
  },
  {
    id: 'elec-hypomg',
    label: 'Hypomagnesemia (Low Serum Mg2+)',
    domain: 'electrolyte',
    category: 'Electrolyte Disorder',
    ecgEffect: 'QTc prolongation, ventricular ectopy, and heightened Torsades de Pointes susceptibility',
    aliases: ['low magnesium', 'mg2+'],
  },

  // =========================================================================
  // 8. SYSTEMIC, ENDOCRINE, NEUROLOGIC & PHYSIOLOGICAL MODULATORS
  // =========================================================================
  {
    id: 'sys-hypothermia',
    label: 'Hypothermia (Core Temp <35°C)',
    domain: 'systemic',
    category: 'Environmental / Metabolic',
    ecgEffect: 'Sinus bradycardia, prolonged PR/QRS/QT, pathognomonic Osborn (J) waves, shivering artifact',
    aliases: ['osborn wave', 'j wave', 'cold exposure'],
  },
  {
    id: 'sys-cns',
    label: 'Subarachnoid Hemorrhage / Intracranial Hemorrhage / Acute Stroke',
    domain: 'systemic',
    category: 'Neurogenic Cardiac Effect',
    ecgEffect: 'Deep wide giant inverted "cerebral T-waves", marked QTc prolongation, prominent U-waves',
    aliases: ['sah', 'ich', 'cva', 'cerebral t waves', 'neurogenic stunned myocardium'],
  },
  {
    id: 'sys-thyroid-hyper',
    label: 'Hyperthyroidism / Thyrotoxicosis',
    domain: 'systemic',
    category: 'Endocrine',
    ecgEffect: 'Resting sinus tachycardia, atrial fibrillation, high QRS voltage, nonspecific ST-T shifts',
    aliases: ['graves', 'thyroid storm', 'tsh low'],
  },
  {
    id: 'sys-thyroid-hypo',
    label: 'Hypothyroidism / Myxedema',
    domain: 'systemic',
    category: 'Endocrine',
    ecgEffect: 'Sinus bradycardia, low QRS voltage (pericardial effusion), flattened T-waves, long QTc',
    aliases: ['myxedema', 'hashimoto', 'tsh high'],
  },
  {
    id: 'sys-ckd',
    label: 'Chronic Kidney Disease (Stage 4–5 / End-Stage Renal Disease / Dialysis)',
    domain: 'systemic',
    category: 'Renal / Metabolic',
    ecgEffect: 'Combined hyperkalemia + hypocalcemia (prolonged ST + tall tented T-waves), LVH',
    aliases: ['esrd', 'hemodialysis', 'renal failure', 'uremia'],
  },
  {
    id: 'sys-copd',
    label: 'Severe COPD / Emphysema',
    domain: 'systemic',
    category: 'Pulmonary',
    ecgEffect: 'Right axis deviation, P-pulmonale (tall peaked P in II/III/aVF), low voltage, lead-II sign, MAT',
    aliases: ['emphysema', 'p pulmonale', 'mat', 'multifocal atrial tachycardia'],
  },
  {
    id: 'sys-athlete',
    label: 'Trained Endurance Athlete / High Vagal Tone',
    domain: 'systemic',
    category: 'Physiological Variant',
    ecgEffect: 'Sinus bradycardia (35–55 bpm), 1st-degree/Mobitz I AV block, early repolarization, voltage LVH',
    aliases: ['athlete heart', 'vagal tone', 'early repolarization', 'benign early repol'],
  },
  {
    id: 'sys-lead-reversal',
    label: 'Suspected Limb Lead Reversal (LA/RA) or Tremor / 60Hz Artifact',
    domain: 'systemic',
    category: 'Technical / Artifact',
    ecgEffect: 'Inverted P-QRS-T in Lead I with positive aVR (LA-RA swap) or pseudo-flutter tremor baseline',
    aliases: ['lead swap', 'parkinson tremor', 'artifact', '60hz'],
  },

  // =========================================================================
  // 9. FAMILY HISTORY & GENETIC RISK
  // =========================================================================
  {
    id: 'fam-scd',
    label: 'Family History of Sudden Unexplained Cardiac Death (<50 Years)',
    domain: 'family',
    category: 'Familial Arrhythmic Risk',
    ecgEffect: 'Mandates meticulous screen for Brugada, LQTS, SQTS, HCM, ARVC, and WPW',
    aliases: ['scd', 'sudden death', 'sads', 'family arrest'],
  },
  {
    id: 'fam-channelopathy',
    label: 'Family History of Inherited Channelopathy (LQTS / Brugada / CPVT)',
    domain: 'family',
    category: 'Genetic Risk',
    ecgEffect: 'Evaluate borderline QTc or high-intercostal-space (2nd/3rd ICS) V1–V2 Brugada sign',
    aliases: ['inherited lqts', 'inherited brugada', 'scn5a', 'kcnq1', 'kcnh2'],
  },
  {
    id: 'fam-cardiomyopathy',
    label: 'Family History of Hereditary Cardiomyopathy (HCM / ARVC / DCM)',
    domain: 'family',
    category: 'Genetic Risk',
    ecgEffect: 'Screen for pathologic septal Q-waves, T-wave inversions V1–V3, or epsilon waves',
    aliases: ['familial hcm', 'familial arvc', 'pkp2', 'mybpc3', 'myh7'],
  },
];

/**
 * Instant clinical search across labels, categories, ECG effects, and medical aliases.
 */
export function searchClinicalOntology(
  query: string,
  domain?: OntologyDomain,
  limit = 12
): ClinicalOntologyItem[] {
  const pool = domain
    ? CLINICAL_ONTOLOGY.filter((item) => item.domain === domain)
    : CLINICAL_ONTOLOGY;

  const q = query.trim().toLowerCase();
  if (!q) {
    return pool.slice(0, limit);
  }

  const tokens = q.split(/\s+/).filter(Boolean);

  const scored = pool
    .map((item) => {
      const labelLower = item.label.toLowerCase();
      const catLower = item.category.toLowerCase();
      const effectLower = item.ecgEffect.toLowerCase();
      const aliasStr = item.aliases.join(' ').toLowerCase();
      const haystack = `${labelLower} ${catLower} ${effectLower} ${aliasStr}`;

      const allTokensMatch = tokens.every((tok) => haystack.includes(tok));
      if (!allTokensMatch) return { item, score: 0 };

      let score = 10;
      if (labelLower.startsWith(q)) score += 40;
      else if (labelLower.includes(q)) score += 25;
      if (item.aliases.some((a) => a.toLowerCase().startsWith(q))) score += 35;
      else if (aliasStr.includes(q)) score += 20;
      if (effectLower.includes(q)) score += 12;

      return { item, score };
    })
    .filter((entry) => entry.score > 0)
    .sort((a, b) => b.score - a.score);

  return scored.slice(0, limit).map((s) => s.item);
}
