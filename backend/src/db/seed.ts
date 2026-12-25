import { eq, sql } from 'drizzle-orm';
import '../config/env.js';
import type { ProductSpec } from '../contracts/catalog.js';
import { closeDatabase, requireDb } from './index.js';
import {
  buyerRequirements,
  companies,
  companyDocuments,
  supplierProducts,
  users,
} from './schema.js';
import { hashPassword } from '../shared/crypto.js';

interface SeedAccount {
  userId: string;
  companyId: string;
  fullName: string;
  email: string;
  phone: string;
  role: 'MEMBER' | 'ADMIN';
  companyName: string;
  city: string;
  country: string;
  bio: string;
  tradeRole: string;
  legalEntityType: string;
  yearEstablished: string;
  website: string;
  gstVatNumber: string;
  cinRegistrationNo: string;
  iecCode: string;
  dunsNumber: string;
  drugLicenseNo: string;
  cdscoReachNumber: string;
  plantAddress: string;
  businessSegments: Array<'Chemical' | 'APIs' | 'Pharma'>;
  certifications: string[];
  pharmacopeiaGrades: string[];
  incoterms: string[];
  annualCapacity: string;
  cleanroomStandard: string;
  packagingColdChain: string;
  primaryCasNumbers: string;
  verified: boolean;
  kycStatus: 'VERIFIED' | 'PENDING_REVIEW';
  subscriptionUnlockCredits: number;
  documents: Array<{
    id: string;
    docType: string;
    fileName: string;
    mimeType: string;
    sizeBytes: number;
    certificateNumber: string;
    expiryDate: string;
    verificationStatus: 'VERIFIED' | 'PENDING';
  }>;
}

interface SeedProduct {
  id: string;
  companyId: string;
  title: string;
  sku: string;
  category: 'Chemical' | 'APIs' | 'Pharma';
  description: string;
  moq: number;
  unit: 'kg' | 'tons' | 'liters' | 'drums' | 'units' | 'boxes';
  minUnitPrice: number;
  maxUnitPrice: number;
  currency: 'USD' | 'EUR' | 'INR';
  leadTimeDays: number;
  originCountry: string;
  hsCode: string;
  specs: ProductSpec[];
  status: 'PUBLISHED';
}

interface SeedRequirement {
  id: string;
  companyId: string;
  title: string;
  referenceCode: string;
  category: 'Chemical' | 'APIs' | 'Pharma';
  description: string;
  requiredQty: number;
  unit: 'kg' | 'tons' | 'liters' | 'drums' | 'units' | 'boxes';
  targetUnitPrice: number;
  currency: 'USD' | 'EUR' | 'INR';
  neededBy: string;
  deliveryCountry: string;
  incoterms: 'FOB' | 'CIF' | 'EXW' | 'DDP' | 'DAP';
  urgency: 'STANDARD' | 'PRIORITY' | 'URGENT';
  requiredSpecs: ProductSpec[];
  status: 'OPEN';
}

const SAMPLE_PASSWORD = 'Password123';

const SEED_ACCOUNTS: SeedAccount[] = [
  {
    userId: 'usr_seed_aurosynth_01',
    companyId: 'cmp_seed_aurosynth_01',
    fullName: 'Aarav Mehta',
    email: 'aarav.mehta@aurosynth.sofons.tech',
    phone: '+91 9845011201',
    role: 'MEMBER',
    companyName: 'AuroSynth Chemicals & APIs Pvt Ltd',
    city: 'Bengaluru',
    country: 'India',
    bio: 'WHO-GMP, EDQM CEP, and ISO 9001 certified API & fine chemical manufacturer supplying export-grade cardiovascular and anti-diabetic active ingredients worldwide.',
    tradeRole: 'Manufacturer & Exporter',
    legalEntityType: 'Private Limited',
    yearEstablished: '2014',
    website: 'https://aurosynth.sofons.tech',
    gstVatNumber: '29AABCA4812F1Z9',
    cinRegistrationNo: 'U24230KA2014PTC074812',
    iecCode: 'AAACA4812F',
    dunsNumber: '65-042-8190',
    drugLicenseNo: 'Form 25 / KA-BLR-1048',
    cdscoReachNumber: 'CDSCO-API-2026-0881',
    plantAddress: 'Plot 42, Peenya Industrial Area Phase II, Bengaluru 560058, India',
    businessSegments: ['Chemical', 'APIs', 'Pharma'],
    certifications: ['WHO-GMP', 'EDQM / CEP', 'ISO 9001:2015', 'USDMF'],
    pharmacopeiaGrades: ['USP', 'EP', 'BP', 'IP'],
    incoterms: ['FOB', 'CIF', 'DDP'],
    annualCapacity: '180 MT/year',
    cleanroomStandard: 'ISO Class 8 Cleanroom',
    packagingColdChain: '25 kg HDPE fiber drums, 2-8 C Cold-Chain available',
    primaryCasNumbers: '1115-70-4, 67-68-5, 344423-98-9',
    verified: true,
    kycStatus: 'VERIFIED',
    subscriptionUnlockCredits: 25,
    documents: [
      {
        id: 'doc_seed_aurosynth_gmp',
        docType: 'GMP_CERTIFICATE',
        fileName: 'AuroSynth_WHO_GMP_2026.pdf',
        mimeType: 'application/pdf',
        sizeBytes: 248320,
        certificateNumber: 'WHO-GMP-KA-2026-0419',
        expiryDate: '2029-03-31',
        verificationStatus: 'VERIFIED',
      },
      {
        id: 'doc_seed_aurosynth_dl',
        docType: 'DRUG_LICENSE',
        fileName: 'AuroSynth_Form25_Drug_License.pdf',
        mimeType: 'application/pdf',
        sizeBytes: 184900,
        certificateNumber: 'KA-BLR-25-1048',
        expiryDate: '2028-12-31',
        verificationStatus: 'VERIFIED',
      },
    ],
  },
  {
    userId: 'usr_seed_rheinpharm_02',
    companyId: 'cmp_seed_rheinpharm_02',
    fullName: 'Dr. Lukas Weber',
    email: 'lukas.weber@rheinpharm.sofons.tech',
    phone: '+49 7621 884120',
    role: 'MEMBER',
    companyName: 'RheinPharm Synthesis GmbH',
    city: 'Basel / Lörrach',
    country: 'Germany',
    bio: 'EU-GMP licensed European API manufacturer and finished-dosage procurement hub specializing in statins, sterile intermediates, and EU regulatory dossiers.',
    tradeRole: 'Manufacturer & Exporter',
    legalEntityType: 'Private Limited',
    yearEstablished: '2009',
    website: 'https://rheinpharm.sofons.tech',
    gstVatNumber: 'DE298441920',
    cinRegistrationNo: 'HRB-710492-FR',
    iecCode: 'DE-EORI-8841209',
    dunsNumber: '31-629-4410',
    drugLicenseNo: 'EU-GMP-BW-2026-712',
    cdscoReachNumber: 'REACH-01-21194899-EU',
    plantAddress: 'Chemiepark Rheinfelden Str. 18, 79540 Lörrach, Germany',
    businessSegments: ['APIs', 'Pharma'],
    certifications: ['EU-GMP', 'USFDA', 'EDQM / CEP', 'ISO 9001:2015'],
    pharmacopeiaGrades: ['EP', 'USP', 'BP'],
    incoterms: ['EXW', 'CIF', 'DDP'],
    annualCapacity: '95 MT/year',
    cleanroomStandard: 'EU Grade C / ISO Class 7',
    packagingColdChain: 'Double-PE lined fiber drums, validated 15-25 C EU lane',
    primaryCasNumbers: '344423-98-9, 147098-20-2, 1115-70-4',
    verified: true,
    kycStatus: 'VERIFIED',
    subscriptionUnlockCredits: 25,
    documents: [
      {
        id: 'doc_seed_rhein_eugmp',
        docType: 'GMP_CERTIFICATE',
        fileName: 'RheinPharm_EU_GMP_Certificate.pdf',
        mimeType: 'application/pdf',
        sizeBytes: 312400,
        certificateNumber: 'DE-BW-EUGMP-712',
        expiryDate: '2029-06-30',
        verificationStatus: 'VERIFIED',
      },
      {
        id: 'doc_seed_rhein_usdmf',
        docType: 'USDMF_CEP',
        fileName: 'RheinPharm_Atorvastatin_CEP_LoA.pdf',
        mimeType: 'application/pdf',
        sizeBytes: 156200,
        certificateNumber: 'R1-CEP-2021-314',
        expiryDate: '2030-01-15',
        verificationStatus: 'VERIFIED',
      },
    ],
  },
  {
    userId: 'usr_seed_gujarat_03',
    companyId: 'cmp_seed_gujarat_03',
    fullName: 'Meera Shah',
    email: 'meera.shah@gujaratsolvents.sofons.tech',
    phone: '+91 9825144780',
    role: 'MEMBER',
    companyName: 'Gujarat Solvents & Intermediates Pvt Ltd',
    city: 'Ankleshwar',
    country: 'India',
    bio: 'ISO 9001 & ISO 14001 high-purity HPLC gradient solvents, anhydrous reagents, and ICH Q3C compliant chemical feedstock supplier for API plants.',
    tradeRole: 'API & Chemical Manufacturer',
    legalEntityType: 'Private Limited',
    yearEstablished: '2011',
    website: 'https://gujaratsolvents.sofons.tech',
    gstVatNumber: '24AAACG7821K1Z4',
    cinRegistrationNo: 'U24110GJ2011PTC064219',
    iecCode: 'AAACG7821K',
    dunsNumber: '67-318-9920',
    drugLicenseNo: 'GPCB-ANK-CHEM-882',
    cdscoReachNumber: 'REACH-ONLYREP-GJ-442',
    plantAddress: 'GIDC Industrial Estate Plot 314, Ankleshwar, Gujarat 393002, India',
    businessSegments: ['Chemical', 'APIs'],
    certifications: ['ISO 9001:2015', 'ISO 14001', 'REACH Registered', 'GLP / ISO 17025'],
    pharmacopeiaGrades: ['ACS / Analytical', 'USP', 'IP'],
    incoterms: ['EXW', 'FOB', 'CIF'],
    annualCapacity: '4,500 KL/year',
    cleanroomStandard: 'Dedicated Nitrogen-Blanketed Distillation Lines',
    packagingColdChain: '200 L UN Class 3 MS/HDPE drums & ISO tank containers',
    primaryCasNumbers: '75-05-8, 67-56-1, 67-63-0',
    verified: true,
    kycStatus: 'VERIFIED',
    subscriptionUnlockCredits: 20,
    documents: [
      {
        id: 'doc_seed_gujarat_iso',
        docType: 'ISO_CERTIFICATE',
        fileName: 'GujaratSolvents_ISO9001_14001.pdf',
        mimeType: 'application/pdf',
        sizeBytes: 210500,
        certificateNumber: 'ISO-IN-2026-9914',
        expiryDate: '2028-11-20',
        verificationStatus: 'VERIFIED',
      },
      {
        id: 'doc_seed_gujarat_msds',
        docType: 'MSDS',
        fileName: 'Acetonitrile_HPLC_UN1648_SDS.pdf',
        mimeType: 'application/pdf',
        sizeBytes: 172400,
        certificateNumber: 'SDS-ACN-75058',
        expiryDate: '2029-12-31',
        verificationStatus: 'VERIFIED',
      },
    ],
  },
  {
    userId: 'usr_seed_lombardia_04',
    companyId: 'cmp_seed_lombardia_04',
    fullName: 'Marco Rossi',
    email: 'marco.rossi@lombardiapharma.sofons.tech',
    phone: '+39 02 99418200',
    role: 'MEMBER',
    companyName: 'Lombardia PharmaForm S.r.l.',
    city: 'Milan',
    country: 'Italy',
    bio: 'Italian CDMO and EXCiPACT/IPEC-GMP certified pharmaceutical excipient specialist producing tablet binders, film-coating polymers, and sourcing statin APIs.',
    tradeRole: 'Contract Manufacturer (CDMO)',
    legalEntityType: 'Private Limited',
    yearEstablished: '2006',
    website: 'https://lombardiapharma.sofons.tech',
    gstVatNumber: 'IT08412990156',
    cinRegistrationNo: 'MI-1948201',
    iecCode: 'IT-EORI-0841299',
    dunsNumber: '43-882-1190',
    drugLicenseNo: 'AIFA-GMP-MI-2026-19',
    cdscoReachNumber: 'EXCIPACT-IT-2026-044',
    plantAddress: 'Via dell Industria 24, 20010 Cornaredo (MI), Italy',
    businessSegments: ['APIs', 'Pharma'],
    certifications: ['EU-GMP', 'ISO 9001:2015', 'HALAL / KOSHER'],
    pharmacopeiaGrades: ['EP', 'USP', 'JP'],
    incoterms: ['EXW', 'FOB', 'CIF', 'DDP'],
    annualCapacity: '650 MT/year',
    cleanroomStandard: 'ISO Class 8 Excipient Micronization Suite',
    packagingColdChain: '25 kg multi-wall moisture-barrier kraft bags & fiber drums',
    primaryCasNumbers: '9004-34-6, 9004-65-3, 147098-20-2',
    verified: true,
    kycStatus: 'VERIFIED',
    subscriptionUnlockCredits: 20,
    documents: [
      {
        id: 'doc_seed_lombardia_gmp',
        docType: 'GMP_CERTIFICATE',
        fileName: 'Lombardia_AIFA_EUGMP_2026.pdf',
        mimeType: 'application/pdf',
        sizeBytes: 265100,
        certificateNumber: 'AIFA-GMP-2026-19',
        expiryDate: '2029-05-15',
        verificationStatus: 'VERIFIED',
      },
      {
        id: 'doc_seed_lombardia_coa',
        docType: 'COA',
        fileName: 'MCC_PH102_Batch_COA_USP_EP.pdf',
        mimeType: 'application/pdf',
        sizeBytes: 141800,
        certificateNumber: 'COA-MCC-2609',
        expiryDate: '2028-09-30',
        verificationStatus: 'VERIFIED',
      },
    ],
  },
  {
    userId: 'usr_seed_emirates_05',
    companyId: 'cmp_seed_emirates_05',
    fullName: 'Omar Al-Rashid',
    email: 'omar.rashid@emiratesfinechem.sofons.tech',
    phone: '+971 4 8819200',
    role: 'MEMBER',
    companyName: 'Emirates FineChem FZE',
    city: 'Dubai',
    country: 'UAE',
    bio: 'MENA regional chemical & pharma hub in Jebel Ali Free Zone handling chiral KSM intermediates, USP isopropyl alcohol, and bonded cold-chain API distribution.',
    tradeRole: 'Authorized Distributor',
    legalEntityType: 'LLP / Partnership',
    yearEstablished: '2018',
    website: 'https://emiratesfinechem.sofons.tech',
    gstVatNumber: 'TRN100492817200003',
    cinRegistrationNo: 'JAFZA-FZCO-98412',
    iecCode: 'AE-DXB-984120',
    dunsNumber: '55-710-3348',
    drugLicenseNo: 'MOHAP-WH-DXB-412',
    cdscoReachNumber: 'REACH-GCC-2026-310',
    plantAddress: 'Plot S-418, Jebel Ali Free Zone (JAFZA South), Dubai, UAE',
    businessSegments: ['Chemical', 'Pharma'],
    certifications: ['WHO-GMP', 'ISO 9001:2015', 'HALAL / KOSHER'],
    pharmacopeiaGrades: ['USP', 'BP', 'ACS / Analytical'],
    incoterms: ['FOB', 'CIF', 'DDP'],
    annualCapacity: '1,200 MT/year throughput',
    cleanroomStandard: 'GDP Temperature-Controlled Pharma Warehouse (15-25 C)',
    packagingColdChain: 'UN HDPE drums, GDP thermal air pallets',
    primaryCasNumbers: '67-63-0, 486460-32-6, 67-68-5, 67-56-1',
    verified: true,
    kycStatus: 'VERIFIED',
    subscriptionUnlockCredits: 15,
    documents: [
      {
        id: 'doc_seed_emirates_iso',
        docType: 'ISO_CERTIFICATE',
        fileName: 'EmiratesFineChem_ISO9001_JAFZA.pdf',
        mimeType: 'application/pdf',
        sizeBytes: 194500,
        certificateNumber: 'UAE-ISO-2026-5501',
        expiryDate: '2028-08-31',
        verificationStatus: 'PENDING',
      },
      {
        id: 'doc_seed_emirates_iec',
        docType: 'IEC_GST_TAX',
        fileName: 'EmiratesFineChem_JAFZA_Trade_License.pdf',
        mimeType: 'application/pdf',
        sizeBytes: 162300,
        certificateNumber: 'JAFZA-98412',
        expiryDate: '2028-04-30',
        verificationStatus: 'PENDING',
      },
    ],
  },
];

// 10 Supplier Products (2 per seeded company)
const SEED_PRODUCTS: SeedProduct[] = [
  {
    id: 'prd_seed_01',
    companyId: 'cmp_seed_aurosynth_01',
    title: 'Metformin Hydrochloride API (USP / EP Grade)',
    sku: 'AURO-MET-1115',
    category: 'APIs',
    description:
      'WHO-GMP and EDQM CEP certified Metformin HCl white crystalline API powder with LC-MS/MS verified NDMA < 0.03 ppm and full batch COA.',
    moq: 500,
    unit: 'kg',
    minUnitPrice: 6.5,
    maxUnitPrice: 8.2,
    currency: 'USD',
    leadTimeDays: 14,
    originCountry: 'India',
    hsCode: '2925.29',
    specs: [
      { key: 'CAS Number', value: '1115-70-4' },
      { key: 'Pharmacopeia', value: 'USP / Ph. Eur. (CEP)' },
      { key: 'Assay (Dried)', value: '99.5% - 100.5%' },
    ],
    status: 'PUBLISHED',
  },
  {
    id: 'prd_seed_02',
    companyId: 'cmp_seed_aurosynth_01',
    title: 'Dimethyl Sulfoxide (DMSO) Pharma Synthesis Grade',
    sku: 'AURO-DMSO-6768',
    category: 'Chemical',
    description:
      'Low-odor pharmaceutical synthesis grade Dimethyl Sulfoxide supplied in nitrogen-purged 225 kg HDPE drums with residual solvent COA.',
    moq: 1000,
    unit: 'kg',
    minUnitPrice: 3.1,
    maxUnitPrice: 4.0,
    currency: 'USD',
    leadTimeDays: 10,
    originCountry: 'India',
    hsCode: '2930.90',
    specs: [
      { key: 'CAS Number', value: '67-68-5' },
      { key: 'Purity (GC)', value: '>= 99.9%' },
      { key: 'Moisture (KF)', value: '<= 0.05%' },
    ],
    status: 'PUBLISHED',
  },
  {
    id: 'prd_seed_03',
    companyId: 'cmp_seed_rheinpharm_02',
    title: 'Atorvastatin Calcium Trihydrate API (EP / USDMF)',
    sku: 'RHEIN-ATV-3444',
    category: 'APIs',
    description:
      'EU-GMP manufactured micronized Atorvastatin Calcium Trihydrate API with active EDQM CEP Letter of Access and particle size d90 <= 20 microns.',
    moq: 250,
    unit: 'kg',
    minUnitPrice: 105,
    maxUnitPrice: 122,
    currency: 'USD',
    leadTimeDays: 14,
    originCountry: 'Germany',
    hsCode: '2933.99',
    specs: [
      { key: 'CAS Number', value: '344423-98-9' },
      { key: 'Filing', value: 'EDQM CEP / USDMF' },
      { key: 'Particle Size', value: 'd90 <= 20 microns' },
    ],
    status: 'PUBLISHED',
  },
  {
    id: 'prd_seed_04',
    companyId: 'cmp_seed_rheinpharm_02',
    title: 'Rosuvastatin Calcium API (CEP / Ph. Eur.)',
    sku: 'RHEIN-RSV-1470',
    category: 'APIs',
    description:
      'High-purity amorphous Rosuvastatin Calcium API synthesized under EU-GMP with full ICH Q3D elemental impurity dossier.',
    moq: 100,
    unit: 'kg',
    minUnitPrice: 240,
    maxUnitPrice: 275,
    currency: 'EUR',
    leadTimeDays: 18,
    originCountry: 'Germany',
    hsCode: '2935.90',
    specs: [
      { key: 'CAS Number', value: '147098-20-2' },
      { key: 'Grade', value: 'Ph. Eur. / USP' },
      { key: 'Single Impurity', value: '< 0.10%' },
    ],
    status: 'PUBLISHED',
  },
  {
    id: 'prd_seed_05',
    companyId: 'cmp_seed_gujarat_03',
    title: 'HPLC-Grade Acetonitrile (99.9% Ultra-Low UV)',
    sku: 'GUJ-ACN-7505',
    category: 'Chemical',
    description:
      'Analytical HPLC gradient Acetonitrile with UV transmittance > 98% at 200 nm, packed in UN Class 3 certified 200 L drums for global export.',
    moq: 2000,
    unit: 'liters',
    minUnitPrice: 2.4,
    maxUnitPrice: 3.1,
    currency: 'USD',
    leadTimeDays: 7,
    originCountry: 'India',
    hsCode: '2926.90',
    specs: [
      { key: 'CAS Number', value: '75-05-8' },
      { key: 'Purity (GC)', value: '>= 99.9%' },
      { key: 'Water (KF)', value: '< 0.02%' },
    ],
    status: 'PUBLISHED',
  },
  {
    id: 'prd_seed_06',
    companyId: 'cmp_seed_gujarat_03',
    title: 'Methanol Anhydrous GC / API Reaction Grade',
    sku: 'GUJ-MEOH-6756',
    category: 'Chemical',
    description:
      'Ultra-dry anhydrous Methanol (< 0.015% water) tailored for moisture-sensitive Grignard and API crystallization steps.',
    moq: 4000,
    unit: 'liters',
    minUnitPrice: 1.05,
    maxUnitPrice: 1.45,
    currency: 'USD',
    leadTimeDays: 9,
    originCountry: 'India',
    hsCode: '2905.11',
    specs: [
      { key: 'CAS Number', value: '67-56-1' },
      { key: 'Assay', value: '>= 99.9%' },
      { key: 'Moisture', value: '<= 0.015%' },
    ],
    status: 'PUBLISHED',
  },
  {
    id: 'prd_seed_07',
    companyId: 'cmp_seed_lombardia_04',
    title: 'Microcrystalline Cellulose (MCC PH-102 Excipient)',
    sku: 'LOMB-MCC-9004',
    category: 'Pharma',
    description:
      'IPEC-GMP and EXCiPACT certified directly compressible Microcrystalline Cellulose PH-102 with low nitrosamine nitrite certification.',
    moq: 5,
    unit: 'tons',
    minUnitPrice: 2850,
    maxUnitPrice: 3250,
    currency: 'EUR',
    leadTimeDays: 12,
    originCountry: 'Italy',
    hsCode: '3912.90',
    specs: [
      { key: 'CAS Number', value: '9004-34-6' },
      { key: 'Standard', value: 'USP-NF / Ph. Eur.' },
      { key: 'Bulk Density', value: '0.28 - 0.33 g/cm3' },
    ],
    status: 'PUBLISHED',
  },
  {
    id: 'prd_seed_08',
    companyId: 'cmp_seed_lombardia_04',
    title: 'Hydroxypropyl Methylcellulose (HPMC E15 Coating Grade)',
    sku: 'LOMB-HPMC-9004',
    category: 'Pharma',
    description:
      'Pharmaceutical tablet film-coating polymer HPMC E15 (15 mPa.s viscosity) compliant with USP, Ph. Eur., and JP.',
    moq: 1000,
    unit: 'kg',
    minUnitPrice: 9.2,
    maxUnitPrice: 11.5,
    currency: 'EUR',
    leadTimeDays: 14,
    originCountry: 'Italy',
    hsCode: '3912.39',
    specs: [
      { key: 'CAS Number', value: '9004-65-3' },
      { key: 'Viscosity', value: '12 - 18 mPa.s' },
      { key: 'Grade', value: 'USP / EP / JP' },
    ],
    status: 'PUBLISHED',
  },
  {
    id: 'prd_seed_09',
    companyId: 'cmp_seed_emirates_05',
    title: 'Isopropyl Alcohol (IPA) 99.9% USP / Cleanroom Grade',
    sku: 'EFC-IPA-6763',
    category: 'Chemical',
    description:
      'USP-grade 99.9% Isopropyl Alcohol stocked in JAFZA Dubai for immediate sea/air dispatch with full COA and MSDS.',
    moq: 2000,
    unit: 'liters',
    minUnitPrice: 1.6,
    maxUnitPrice: 2.1,
    currency: 'USD',
    leadTimeDays: 7,
    originCountry: 'UAE',
    hsCode: '2905.12',
    specs: [
      { key: 'CAS Number', value: '67-63-0' },
      { key: 'Purity', value: '>= 99.9%' },
      { key: 'Non-volatile', value: '<= 0.001%' },
    ],
    status: 'PUBLISHED',
  },
  {
    id: 'prd_seed_10',
    companyId: 'cmp_seed_emirates_05',
    title: 'Sitagliptin Phosphate Chiral Intermediate (KSM)',
    sku: 'EFC-SITA-4864',
    category: 'Pharma',
    description:
      'High chiral-purity (>= 99.6% ee) Key Starting Material for Sitagliptin synthesis with ICH Q3C residual solvent compliance.',
    moq: 150,
    unit: 'kg',
    minUnitPrice: 88,
    maxUnitPrice: 105,
    currency: 'USD',
    leadTimeDays: 14,
    originCountry: 'UAE',
    hsCode: '2933.59',
    specs: [
      { key: 'CAS Number', value: '486460-32-6' },
      { key: 'Chiral Purity', value: '>= 99.6% ee' },
      { key: 'Documentation', value: 'DMF Technical Package' },
    ],
    status: 'PUBLISHED',
  },
];

// 10 Buyer Requirements / RFQs (2 per seeded company, CAS-aligned for cross-company Smart Matches)
const SEED_REQUIREMENTS: SeedRequirement[] = [
  {
    id: 'req_seed_01',
    companyId: 'cmp_seed_aurosynth_01',
    title: 'Atorvastatin Calcium Trihydrate API (EP / USDMF)',
    referenceCode: 'RFQ-AURO-2026-01',
    category: 'APIs',
    description:
      'Quarterly sourcing contract for micronized Atorvastatin Calcium Trihydrate with valid EDQM CEP Letter of Access and stability summary.',
    requiredQty: 600,
    unit: 'kg',
    targetUnitPrice: 118,
    currency: 'USD',
    neededBy: '2027-02-15',
    deliveryCountry: 'India',
    incoterms: 'CIF',
    urgency: 'PRIORITY',
    requiredSpecs: [
      { key: 'CAS Number', value: '344423-98-9' },
      { key: 'Filing', value: 'CEP / USDMF' },
    ],
    status: 'OPEN',
  },
  {
    id: 'req_seed_02',
    companyId: 'cmp_seed_aurosynth_01',
    title: 'HPLC-Grade Acetonitrile (99.9% Ultra-Low UV)',
    referenceCode: 'RFQ-AURO-2026-02',
    category: 'Chemical',
    description:
      'Monthly QC lab and hydrogenation plant requirement for HPLC gradient Acetonitrile in 200 L drums.',
    requiredQty: 4000,
    unit: 'liters',
    targetUnitPrice: 2.9,
    currency: 'USD',
    neededBy: '2027-01-20',
    deliveryCountry: 'India',
    incoterms: 'FOB',
    urgency: 'URGENT',
    requiredSpecs: [
      { key: 'CAS Number', value: '75-05-8' },
      { key: 'Purity (GC)', value: '>= 99.9%' },
    ],
    status: 'OPEN',
  },
  {
    id: 'req_seed_03',
    companyId: 'cmp_seed_rheinpharm_02',
    title: 'Metformin Hydrochloride API (USP / EP Grade)',
    referenceCode: 'RFQ-RHEIN-2026-01',
    category: 'APIs',
    description:
      'Seeking WHO-GMP & CEP certified Metformin HCl crystalline API with verified nitrosamine NDMA < 0.03 ppm report for Hamburg import.',
    requiredQty: 1500,
    unit: 'kg',
    targetUnitPrice: 7.8,
    currency: 'USD',
    neededBy: '2027-02-01',
    deliveryCountry: 'Germany',
    incoterms: 'CIF',
    urgency: 'PRIORITY',
    requiredSpecs: [
      { key: 'CAS Number', value: '1115-70-4' },
      { key: 'NDMA Limit', value: '< 0.03 ppm' },
    ],
    status: 'OPEN',
  },
  {
    id: 'req_seed_04',
    companyId: 'cmp_seed_rheinpharm_02',
    title: 'Microcrystalline Cellulose (MCC PH-102 Excipient)',
    referenceCode: 'RFQ-RHEIN-2026-02',
    category: 'Pharma',
    description:
      'Annual oral solid dosage excipient tender for EXCiPACT/IPEC-GMP MCC PH-102 delivered DDP Lörrach.',
    requiredQty: 10,
    unit: 'tons',
    targetUnitPrice: 3100,
    currency: 'EUR',
    neededBy: '2027-02-28',
    deliveryCountry: 'Germany',
    incoterms: 'DDP',
    urgency: 'STANDARD',
    requiredSpecs: [
      { key: 'CAS Number', value: '9004-34-6' },
      { key: 'Audit Standard', value: 'EXCiPACT / IPEC-GMP' },
    ],
    status: 'OPEN',
  },
  {
    id: 'req_seed_05',
    companyId: 'cmp_seed_gujarat_03',
    title: 'Isopropyl Alcohol (IPA) 99.9% USP Grade',
    referenceCode: 'RFQ-GUJ-2026-01',
    category: 'Chemical',
    description:
      'Bulk drummed USP-grade Isopropyl Alcohol for cleanroom sanitization and recrystallization blending.',
    requiredQty: 5000,
    unit: 'liters',
    targetUnitPrice: 1.95,
    currency: 'USD',
    neededBy: '2027-01-30',
    deliveryCountry: 'India',
    incoterms: 'CIF',
    urgency: 'PRIORITY',
    requiredSpecs: [
      { key: 'CAS Number', value: '67-63-0' },
      { key: 'Grade', value: 'USP 99.9%' },
    ],
    status: 'OPEN',
  },
  {
    id: 'req_seed_06',
    companyId: 'cmp_seed_gujarat_03',
    title: 'Hydroxypropyl Methylcellulose (HPMC E15 Polymer)',
    referenceCode: 'RFQ-GUJ-2026-02',
    category: 'Pharma',
    description:
      'Export-ready HPMC E15 coating polymer for domestic formulation clients requiring USP/EP documentation.',
    requiredQty: 2000,
    unit: 'kg',
    targetUnitPrice: 10.8,
    currency: 'EUR',
    neededBy: '2027-03-10',
    deliveryCountry: 'India',
    incoterms: 'CIF',
    urgency: 'STANDARD',
    requiredSpecs: [
      { key: 'CAS Number', value: '9004-65-3' },
      { key: 'Grade', value: 'USP / EP' },
    ],
    status: 'OPEN',
  },
  {
    id: 'req_seed_07',
    companyId: 'cmp_seed_lombardia_04',
    title: 'Rosuvastatin Calcium API (CEP / Ph. Eur.)',
    referenceCode: 'RFQ-LOMB-2026-01',
    category: 'APIs',
    description:
      'EU-GMP Rosuvastatin Calcium API for European film-coated tablet CDMO line with full stability & CEP dossier.',
    requiredQty: 200,
    unit: 'kg',
    targetUnitPrice: 265,
    currency: 'EUR',
    neededBy: '2027-02-20',
    deliveryCountry: 'Italy',
    incoterms: 'DDP',
    urgency: 'URGENT',
    requiredSpecs: [
      { key: 'CAS Number', value: '147098-20-2' },
      { key: 'Grade', value: 'Ph. Eur.' },
    ],
    status: 'OPEN',
  },
  {
    id: 'req_seed_08',
    companyId: 'cmp_seed_lombardia_04',
    title: 'Sitagliptin Phosphate Chiral Intermediate (KSM)',
    referenceCode: 'RFQ-LOMB-2026-02',
    category: 'Pharma',
    description:
      'Seeking >= 99.6% ee chiral KSM intermediate with 100 g sample COA qualification ahead of Q2 commercial batch.',
    requiredQty: 300,
    unit: 'kg',
    targetUnitPrice: 98,
    currency: 'USD',
    neededBy: '2027-03-05',
    deliveryCountry: 'Italy',
    incoterms: 'CIF',
    urgency: 'PRIORITY',
    requiredSpecs: [
      { key: 'CAS Number', value: '486460-32-6' },
      { key: 'Chiral Purity', value: '>= 99.6% ee' },
    ],
    status: 'OPEN',
  },
  {
    id: 'req_seed_09',
    companyId: 'cmp_seed_emirates_05',
    title: 'Dimethyl Sulfoxide (DMSO) Pharma Solvent',
    referenceCode: 'RFQ-EFC-2026-01',
    category: 'Chemical',
    description:
      'Seeking 2,000 kg drummed DMSO >= 99.9% purity CIF Jebel Ali with full batch COA and MSDS.',
    requiredQty: 2000,
    unit: 'kg',
    targetUnitPrice: 3.6,
    currency: 'USD',
    neededBy: '2027-02-10',
    deliveryCountry: 'UAE',
    incoterms: 'CIF',
    urgency: 'PRIORITY',
    requiredSpecs: [
      { key: 'CAS Number', value: '67-68-5' },
      { key: 'Purity', value: '>= 99.9%' },
    ],
    status: 'OPEN',
  },
  {
    id: 'req_seed_10',
    companyId: 'cmp_seed_emirates_05',
    title: 'Methanol Anhydrous GC / Synthesis Grade',
    referenceCode: 'RFQ-EFC-2026-02',
    category: 'Chemical',
    description:
      'GCC regional procurement for anhydrous Methanol (< 0.015% water) in 200 L UN-approved export drums.',
    requiredQty: 6000,
    unit: 'liters',
    targetUnitPrice: 1.35,
    currency: 'USD',
    neededBy: '2027-02-18',
    deliveryCountry: 'UAE',
    incoterms: 'CIF',
    urgency: 'STANDARD',
    requiredSpecs: [
      { key: 'CAS Number', value: '67-56-1' },
      { key: 'Assay', value: '>= 99.9%' },
    ],
    status: 'OPEN',
  },
];

const OWNER_EMAIL = 'madhukeshavsharma@gmail.com';
const OWNER_FALLBACK_COMPANY_ID = 'cmp_seed_madhu_06';
const OWNER_FALLBACK_USER_ID = 'usr_seed_madhu_06';

const OWNER_PRODUCTS: SeedProduct[] = [
  {
    id: 'prd_seed_madhu_01',
    companyId: OWNER_FALLBACK_COMPANY_ID,
    title: 'Metformin Hydrochloride API (USP / EP Export Grade)',
    sku: 'MKS-MET-1115',
    category: 'APIs',
    description:
      'WHO-GMP crystalline Metformin HCl API with validated LC-MS/MS nitrosamine < 0.03 ppm report and 25 kg fiber drum packaging.',
    moq: 500,
    unit: 'kg',
    minUnitPrice: 6.4,
    maxUnitPrice: 7.9,
    currency: 'USD',
    leadTimeDays: 12,
    originCountry: 'India',
    hsCode: '2925.29',
    specs: [
      { key: 'CAS Number', value: '1115-70-4' },
      { key: 'Pharmacopeia', value: 'USP / EP' },
      { key: 'Assay', value: '99.5% - 100.5%' },
    ],
    status: 'PUBLISHED',
  },
  {
    id: 'prd_seed_madhu_02',
    companyId: OWNER_FALLBACK_COMPANY_ID,
    title: 'HPLC-Grade Acetonitrile (99.9% Ultra-Low UV)',
    sku: 'MKS-ACN-7505',
    category: 'Chemical',
    description:
      'Ultra-low UV absorbance HPLC gradient Acetonitrile packaged in UN Class 3 certified 200 L drums for analytical and API plants.',
    moq: 2000,
    unit: 'liters',
    minUnitPrice: 2.35,
    maxUnitPrice: 2.95,
    currency: 'USD',
    leadTimeDays: 7,
    originCountry: 'India',
    hsCode: '2926.90',
    specs: [
      { key: 'CAS Number', value: '75-05-8' },
      { key: 'Purity (GC)', value: '>= 99.9%' },
      { key: 'Water (KF)', value: '< 0.02%' },
    ],
    status: 'PUBLISHED',
  },
  {
    id: 'prd_seed_madhu_03',
    companyId: OWNER_FALLBACK_COMPANY_ID,
    title: 'Microcrystalline Cellulose (MCC PH-102 Excipient)',
    sku: 'MKS-MCC-9004',
    category: 'Pharma',
    description:
      'Directly compressible IPEC-GMP / EXCiPACT certified pharmaceutical MCC PH-102 binder with ICH Q3D elemental impurity COA.',
    moq: 5,
    unit: 'tons',
    minUnitPrice: 2800,
    maxUnitPrice: 3150,
    currency: 'EUR',
    leadTimeDays: 14,
    originCountry: 'India',
    hsCode: '3912.90',
    specs: [
      { key: 'CAS Number', value: '9004-34-6' },
      { key: 'Grade', value: 'USP-NF / Ph. Eur.' },
      { key: 'Bulk Density', value: '0.28 - 0.33 g/cm3' },
    ],
    status: 'PUBLISHED',
  },
];

const OWNER_REQUIREMENTS: SeedRequirement[] = [
  {
    id: 'req_seed_madhu_01',
    companyId: OWNER_FALLBACK_COMPANY_ID,
    title: 'Atorvastatin Calcium Trihydrate API (EP / USDMF)',
    referenceCode: 'RFQ-MKS-2026-01',
    category: 'APIs',
    description:
      'Quarterly procurement for micronized Atorvastatin Calcium Trihydrate API with CEP / USDMF Letter of Access.',
    requiredQty: 500,
    unit: 'kg',
    targetUnitPrice: 115,
    currency: 'USD',
    neededBy: '2027-02-20',
    deliveryCountry: 'India',
    incoterms: 'CIF',
    urgency: 'PRIORITY',
    requiredSpecs: [
      { key: 'CAS Number', value: '344423-98-9' },
      { key: 'Filing', value: 'EDQM CEP / USDMF' },
    ],
    status: 'OPEN',
  },
  {
    id: 'req_seed_madhu_02',
    companyId: OWNER_FALLBACK_COMPANY_ID,
    title: 'Methanol Anhydrous GC / Synthesis Grade',
    referenceCode: 'RFQ-MKS-2026-02',
    category: 'Chemical',
    description:
      'Bulk drummed anhydrous Methanol (moisture <= 0.015%) for active pharmaceutical intermediate synthesis.',
    requiredQty: 5000,
    unit: 'liters',
    targetUnitPrice: 1.35,
    currency: 'USD',
    neededBy: '2027-01-28',
    deliveryCountry: 'India',
    incoterms: 'CIF',
    urgency: 'URGENT',
    requiredSpecs: [
      { key: 'CAS Number', value: '67-56-1' },
      { key: 'Moisture', value: '<= 0.015%' },
    ],
    status: 'OPEN',
  },
  {
    id: 'req_seed_madhu_03',
    companyId: OWNER_FALLBACK_COMPANY_ID,
    title: 'Sitagliptin Phosphate Chiral Intermediate (KSM)',
    referenceCode: 'RFQ-MKS-2026-03',
    category: 'Pharma',
    description:
      'Seeking >= 99.6% ee chiral KSM intermediate with ICH Q3C residual solvent declaration and 100 g evaluation sample.',
    requiredQty: 250,
    unit: 'kg',
    targetUnitPrice: 96,
    currency: 'USD',
    neededBy: '2027-03-01',
    deliveryCountry: 'India',
    incoterms: 'CIF',
    urgency: 'PRIORITY',
    requiredSpecs: [
      { key: 'CAS Number', value: '486460-32-6' },
      { key: 'Chiral Purity', value: '>= 99.6% ee' },
    ],
    status: 'OPEN',
  },
];

async function runSeed(): Promise<void> {
  const db = requireDb();
  const now = new Date();
  const passwordHash = await hashPassword(SAMPLE_PASSWORD);

  const resolvedAccounts: Array<{
    companyId: string;
    companyName: string;
    email: string;
    role: 'MEMBER' | 'ADMIN';
    kycStatus: 'VERIFIED' | 'PENDING_REVIEW';
  }> = [];

  await db.transaction(async (tx) => {
    const companyIdMap = new Map<string, string>();

    for (const acc of SEED_ACCOUNTS) {
      const [existingUser] = await tx
        .select({ id: users.id, companyId: users.companyId })
        .from(users)
        .where(eq(users.email, acc.email))
        .limit(1);

      const effectiveCompanyId = existingUser?.companyId ?? acc.companyId;
      const effectiveUserId = existingUser?.id ?? acc.userId;
      companyIdMap.set(acc.companyId, effectiveCompanyId);

      await tx
        .insert(companies)
        .values({
          id: effectiveCompanyId,
          name: acc.companyName,
          city: acc.city,
          country: acc.country,
          bio: acc.bio,
          tradeRole: acc.tradeRole,
          legalEntityType: acc.legalEntityType,
          yearEstablished: acc.yearEstablished,
          website: acc.website,
          gstVatNumber: acc.gstVatNumber,
          cinRegistrationNo: acc.cinRegistrationNo,
          iecCode: acc.iecCode,
          dunsNumber: acc.dunsNumber,
          drugLicenseNo: acc.drugLicenseNo,
          cdscoReachNumber: acc.cdscoReachNumber,
          plantAddress: acc.plantAddress,
          businessSegments: acc.businessSegments,
          certifications: acc.certifications,
          pharmacopeiaGrades: acc.pharmacopeiaGrades,
          incoterms: acc.incoterms,
          annualCapacity: acc.annualCapacity,
          cleanroomStandard: acc.cleanroomStandard,
          packagingColdChain: acc.packagingColdChain,
          primaryCasNumbers: acc.primaryCasNumbers,
          verified: acc.verified,
          accountStatus: acc.verified ? 'ACTIVE' : 'PENDING_VERIFICATION',
          kycStatus: acc.kycStatus,
          subscriptionTier: acc.verified ? 'ENTERPRISE' : 'PENDING',
          buyerLeadLimit: acc.verified ? 25 : 0,
          buyerLeadRemaining: acc.verified ? 25 : 0,
          supplierLeadLimit: acc.verified ? 25 : 0,
          supplierLeadRemaining: acc.verified ? 25 : 0,
          companyContactLimit: acc.verified ? 25 : 0,
          companyContactRemaining: acc.verified ? 25 : 0,
          companyViewLimit: acc.verified ? acc.subscriptionUnlockCredits : 0,
          subscriptionUnlockCredits: acc.verified ? acc.subscriptionUnlockCredits : 0,
          subscriptionUpdatedAt: now,
          createdAt: now,
          updatedAt: now,
        })
        .onConflictDoUpdate({
          target: companies.id,
          set: {
            name: sql`excluded.name`,
            city: sql`excluded.city`,
            country: sql`excluded.country`,
            bio: sql`excluded.bio`,
            tradeRole: sql`excluded.trade_role`,
            legalEntityType: sql`excluded.legal_entity_type`,
            yearEstablished: sql`excluded.year_established`,
            website: sql`excluded.website`,
            gstVatNumber: sql`excluded.gst_vat_number`,
            cinRegistrationNo: sql`excluded.cin_registration_no`,
            iecCode: sql`excluded.iec_code`,
            dunsNumber: sql`excluded.duns_number`,
            drugLicenseNo: sql`excluded.drug_license_no`,
            cdscoReachNumber: sql`excluded.cdsco_reach_number`,
            plantAddress: sql`excluded.plant_address`,
            businessSegments: sql`excluded.business_segments`,
            certifications: sql`excluded.certifications`,
            pharmacopeiaGrades: sql`excluded.pharmacopeia_grades`,
            incoterms: sql`excluded.incoterms`,
            annualCapacity: sql`excluded.annual_capacity`,
            cleanroomStandard: sql`excluded.cleanroom_standard`,
            packagingColdChain: sql`excluded.packaging_cold_chain`,
            primaryCasNumbers: sql`excluded.primary_cas_numbers`,
            verified: sql`excluded.verified`,
            accountStatus: sql`excluded.account_status`,
            kycStatus: sql`excluded.kyc_status`,
            subscriptionTier: sql`excluded.subscription_tier`,
            buyerLeadLimit: sql`excluded.buyer_lead_limit`,
            buyerLeadRemaining: sql`excluded.buyer_lead_remaining`,
            supplierLeadLimit: sql`excluded.supplier_lead_limit`,
            supplierLeadRemaining: sql`excluded.supplier_lead_remaining`,
            companyContactLimit: sql`excluded.company_contact_limit`,
            companyContactRemaining: sql`excluded.company_contact_remaining`,
            companyViewLimit: sql`excluded.company_view_limit`,
            subscriptionUnlockCredits: sql`excluded.subscription_unlock_credits`,
            updatedAt: now,
          },
        });

      await tx
        .insert(users)
        .values({
          id: effectiveUserId,
          companyId: effectiveCompanyId,
          fullName: acc.fullName,
          email: acc.email,
          passwordHash,
          phone: acc.phone,
          role: acc.role,
          emailVerified: true,
          createdAt: now,
          updatedAt: now,
        })
        .onConflictDoUpdate({
          target: users.id,
          set: {
            fullName: sql`excluded.full_name`,
            phone: sql`excluded.phone`,
            role: sql`excluded.role`,
            passwordHash: sql`excluded.password_hash`,
            emailVerified: true,
            updatedAt: now,
          },
        });

      for (const doc of acc.documents) {
        await tx
          .insert(companyDocuments)
          .values({
            id: doc.id,
            companyId: effectiveCompanyId,
            uploadedByUserId: effectiveUserId,
            docType: doc.docType,
            fileName: doc.fileName,
            mimeType: doc.mimeType,
            sizeBytes: doc.sizeBytes,
            certificateNumber: doc.certificateNumber,
            expiryDate: doc.expiryDate,
            verificationStatus: doc.verificationStatus,
            reviewNotes:
              doc.verificationStatus === 'VERIFIED'
                ? 'Verified during seed compliance check.'
                : '',
            reviewedAt: doc.verificationStatus === 'VERIFIED' ? now : null,
            uploadedAt: now,
          })
          .onConflictDoNothing();
      }

      resolvedAccounts.push({
        companyId: effectiveCompanyId,
        companyName: acc.companyName,
        email: acc.email,
        role: acc.role,
        kycStatus: acc.kycStatus,
      });
    }

    for (const product of SEED_PRODUCTS) {
      const targetCompanyId = companyIdMap.get(product.companyId) ?? product.companyId;
      await tx
        .insert(supplierProducts)
        .values({
          ...product,
          companyId: targetCompanyId,
          createdAt: now,
          updatedAt: now,
        })
        .onConflictDoUpdate({
          target: [supplierProducts.companyId, supplierProducts.sku],
          set: {
            title: sql`excluded.title`,
            category: sql`excluded.category`,
            description: sql`excluded.description`,
            moq: sql`excluded.moq`,
            unit: sql`excluded.unit`,
            minUnitPrice: sql`excluded.min_unit_price`,
            maxUnitPrice: sql`excluded.max_unit_price`,
            currency: sql`excluded.currency`,
            leadTimeDays: sql`excluded.lead_time_days`,
            originCountry: sql`excluded.origin_country`,
            hsCode: sql`excluded.hs_code`,
            specs: sql`excluded.specs`,
            status: sql`excluded.status`,
            updatedAt: now,
          },
        });
    }

    for (const req of SEED_REQUIREMENTS) {
      const targetCompanyId = companyIdMap.get(req.companyId) ?? req.companyId;
      await tx
        .insert(buyerRequirements)
        .values({
          ...req,
          companyId: targetCompanyId,
          createdAt: now,
          updatedAt: now,
        })
        .onConflictDoUpdate({
          target: [buyerRequirements.companyId, buyerRequirements.referenceCode],
          set: {
            title: sql`excluded.title`,
            category: sql`excluded.category`,
            description: sql`excluded.description`,
            requiredQty: sql`excluded.required_qty`,
            unit: sql`excluded.unit`,
            targetUnitPrice: sql`excluded.target_unit_price`,
            currency: sql`excluded.currency`,
            neededBy: sql`excluded.needed_by`,
            deliveryCountry: sql`excluded.delivery_country`,
            incoterms: sql`excluded.incoterms`,
            urgency: sql`excluded.urgency`,
            requiredSpecs: sql`excluded.required_specs`,
            status: sql`excluded.status`,
            updatedAt: now,
          },
        });
    }

    // Seed catalogs for madhukeshavsharma@gmail.com (preserving existing password/profile if already signed up)
    const [existingOwner] = await tx
      .select({ id: users.id, companyId: users.companyId })
      .from(users)
      .where(eq(sql`lower(${users.email})`, OWNER_EMAIL.toLowerCase()))
      .limit(1);

    const ownerCompanyId = existingOwner?.companyId ?? OWNER_FALLBACK_COMPANY_ID;
    const ownerUserId = existingOwner?.id ?? OWNER_FALLBACK_USER_ID;

    if (!existingOwner) {
      await tx
        .insert(companies)
        .values({
          id: ownerCompanyId,
          name: 'Sofons ChemBio Exports Pvt Ltd',
          city: 'Bengaluru',
          country: 'India',
          bio: 'Integrated Chemical, API & Pharma sourcing and export enterprise operated via Sofons.',
          tradeRole: 'Manufacturer & Exporter',
          legalEntityType: 'Private Limited',
          yearEstablished: '2020',
          website: 'https://sofons.com',
          gstVatNumber: '29AABCS9012M1Z5',
          cinRegistrationNo: 'U24299KA2020PTC139012',
          iecCode: 'AABCS9012M',
          dunsNumber: '65-890-4120',
          drugLicenseNo: 'Form 25 / KA-BLR-2091',
          cdscoReachNumber: 'CDSCO-API-2026-2091',
          plantAddress: 'HSR Layout Sector 2, Bengaluru 560102, India',
          businessSegments: ['Chemical', 'APIs', 'Pharma'],
          certifications: ['WHO-GMP', 'ISO 9001:2015', 'EDQM / CEP'],
          pharmacopeiaGrades: ['USP', 'EP', 'BP', 'IP'],
          incoterms: ['FOB', 'CIF', 'DDP'],
          annualCapacity: '150 MT/year',
          cleanroomStandard: 'ISO Class 8 Cleanroom',
          packagingColdChain: '25 kg HDPE drums & UN Class 3 solvent drums',
          primaryCasNumbers: '1115-70-4, 75-05-8, 9004-34-6',
          verified: true,
          accountStatus: 'ACTIVE',
          kycStatus: 'VERIFIED',
          subscriptionTier: 'ENTERPRISE',
          buyerLeadLimit: 25,
          buyerLeadRemaining: 25,
          supplierLeadLimit: 25,
          supplierLeadRemaining: 25,
          companyContactLimit: 25,
          companyContactRemaining: 25,
          companyViewLimit: 30,
          subscriptionUnlockCredits: 30,
          subscriptionUpdatedAt: now,
          createdAt: now,
          updatedAt: now,
        })
        .onConflictDoNothing();

      await tx
        .insert(users)
        .values({
          id: ownerUserId,
          companyId: ownerCompanyId,
          fullName: 'Madhu Keshav Sharma',
          email: OWNER_EMAIL,
          passwordHash,
          phone: '+91 9522990120',
          role: 'MEMBER',
          emailVerified: true,
          createdAt: now,
          updatedAt: now,
        })
        .onConflictDoNothing();
    }

    for (const product of OWNER_PRODUCTS) {
      await tx
        .insert(supplierProducts)
        .values({
          ...product,
          companyId: ownerCompanyId,
          createdAt: now,
          updatedAt: now,
        })
        .onConflictDoUpdate({
          target: [supplierProducts.companyId, supplierProducts.sku],
          set: {
            title: sql`excluded.title`,
            category: sql`excluded.category`,
            description: sql`excluded.description`,
            moq: sql`excluded.moq`,
            unit: sql`excluded.unit`,
            minUnitPrice: sql`excluded.min_unit_price`,
            maxUnitPrice: sql`excluded.max_unit_price`,
            currency: sql`excluded.currency`,
            leadTimeDays: sql`excluded.lead_time_days`,
            originCountry: sql`excluded.origin_country`,
            hsCode: sql`excluded.hs_code`,
            specs: sql`excluded.specs`,
            status: sql`excluded.status`,
            updatedAt: now,
          },
        });
    }

    for (const req of OWNER_REQUIREMENTS) {
      await tx
        .insert(buyerRequirements)
        .values({
          ...req,
          companyId: ownerCompanyId,
          createdAt: now,
          updatedAt: now,
        })
        .onConflictDoUpdate({
          target: [buyerRequirements.companyId, buyerRequirements.referenceCode],
          set: {
            title: sql`excluded.title`,
            category: sql`excluded.category`,
            description: sql`excluded.description`,
            requiredQty: sql`excluded.required_qty`,
            unit: sql`excluded.unit`,
            targetUnitPrice: sql`excluded.target_unit_price`,
            currency: sql`excluded.currency`,
            neededBy: sql`excluded.needed_by`,
            deliveryCountry: sql`excluded.delivery_country`,
            incoterms: sql`excluded.incoterms`,
            urgency: sql`excluded.urgency`,
            requiredSpecs: sql`excluded.required_specs`,
            status: sql`excluded.status`,
            updatedAt: now,
          },
        });
    }

    resolvedAccounts.push({
      companyId: ownerCompanyId,
      companyName: existingOwner ? 'Existing Account (Preserved)' : 'Sofons ChemBio Exports Pvt Ltd',
      email: OWNER_EMAIL,
      role: 'MEMBER',
      kycStatus: 'VERIFIED',
    });

    // Ensure dedicated Operations Admin Console account (admin@sofons.com / Password123)
    const PORTAL_ADMIN_EMAIL = 'admin@sofons.com';
    const [existingAdmin] = await tx
      .select({ id: users.id, companyId: users.companyId })
      .from(users)
      .where(eq(sql`lower(${users.email})`, PORTAL_ADMIN_EMAIL))
      .limit(1);

    const adminCompanyId = existingAdmin?.companyId ?? 'cmp_sofons_admin_01';
    const adminUserId = existingAdmin?.id ?? 'usr_sofons_admin_01';

    await tx
      .insert(companies)
      .values({
        id: adminCompanyId,
        name: 'Sofons Operations Console (zcel India LLP)',
        city: 'Bengaluru',
        country: 'India',
        bio: 'Internal Sofons Operations, Compliance & Subscription Administration Organization.',
        tradeRole: 'Platform Operations',
        legalEntityType: 'LLP',
        yearEstablished: '2024',
        website: 'https://admin.sofons.com',
        verified: true,
        accountStatus: 'ACTIVE',
        kycStatus: 'VERIFIED',
        subscriptionTier: 'ENTERPRISE',
        buyerLeadLimit: 100,
        buyerLeadRemaining: 100,
        supplierLeadLimit: 100,
        supplierLeadRemaining: 100,
        companyContactLimit: 100,
        companyContactRemaining: 100,
        companyViewLimit: 100,
        subscriptionUnlockCredits: 100,
        subscriptionUpdatedAt: now,
        createdAt: now,
        updatedAt: now,
      })
      .onConflictDoUpdate({
        target: companies.id,
        set: {
          verified: true,
          accountStatus: 'ACTIVE',
          kycStatus: 'VERIFIED',
          updatedAt: now,
        },
      });

    await tx
      .insert(users)
      .values({
        id: adminUserId,
        companyId: adminCompanyId,
        fullName: 'Sofons Super Admin',
        email: PORTAL_ADMIN_EMAIL,
        passwordHash,
        phone: '+91 9522990120',
        role: 'ADMIN',
        emailVerified: true,
        createdAt: now,
        updatedAt: now,
      })
      .onConflictDoUpdate({
        target: users.id,
        set: {
          passwordHash,
          role: 'ADMIN',
          emailVerified: true,
          updatedAt: now,
        },
      });

    resolvedAccounts.push({
      companyId: adminCompanyId,
      companyName: 'Sofons Operations Console (zcel India LLP)',
      email: PORTAL_ADMIN_EMAIL,
      role: 'ADMIN',
      kycStatus: 'VERIFIED',
    });
  });

  console.log(
    JSON.stringify(
      {
        seededAccounts: resolvedAccounts,
        supplierProductsCount: SEED_PRODUCTS.length + OWNER_PRODUCTS.length,
        buyerRequirementsCount: SEED_REQUIREMENTS.length + OWNER_REQUIREMENTS.length,
      },
      null,
      2,
    ),
  );
}

runSeed()
  .catch((err: unknown) => {
    console.error('Seed failed:', err);
    process.exitCode = 1;
  })
  .finally(async () => {
    await closeDatabase();
  });
