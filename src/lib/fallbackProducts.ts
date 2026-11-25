export interface FallbackProduct {
  id: string;
  slug: string;
  sku: string;
  name: string;
  shortBenefit: string;
  category: string;
  categoryId: string;
  dosageForm: string;
  brand: string;
  manufacturer: string;
  packSize: string;
  mrp: number;
  price: number;
  discountPercent: number;
  rating: number;
  reviewCount: number;
  stock: number;
  isRxRequired: boolean;
  isReturnable: boolean;
  returnDays: number;
  status: string;
  primaryImage: string;
  secondaryImage: string;
  galleryImages: string[];
  description: string;
  uses: string[];
  directions: string;
  composition: string;
  sideEffects: string;
  warnings: string;
  storage: string;
  attachedCouponIds?: string[];
  substitutes?: any[];
}

export const FALLBACK_PRODUCTS: FallbackProduct[] = [
  {
    id: 'prod_1',
    slug: 'glucocare-forte-diabetes-care',
    sku: 'MED-GLU-001',
    name: 'Glucocare Forte',
    shortBenefit: 'Supports healthy blood sugar & glucose metabolism',
    category: 'Diabetes care',
    categoryId: 'cat_tablets',
    dosageForm: 'Tablets',
    brand: 'AyuLife Labs',
    manufacturer: 'AyuLife Pharmaceuticals Ltd. Plot 45, Biotech Park, Hyderabad',
    packSize: '60 tablets',
    mrp: 600,
    price: 528,
    discountPercent: 12,
    rating: 4.5,
    reviewCount: 120,
    stock: 120,
    isRxRequired: false,
    isReturnable: true,
    returnDays: 7,
    status: 'Published',
    primaryImage: '/dummy-product.jpg',
    secondaryImage: '/dummy-product.jpg',
    galleryImages: ['/dummy-product.jpg', '/dummy-product.jpg'],
    description: 'Glucocare Forte is an advanced herbal formulation designed to support healthy glycemic balance. Rich in standardized extracts of Gymnema Sylvestre, Karela, and Jamun seed, it aids natural pancreatic function and glucose utilization.',
    uses: [
      'Helps maintain healthy blood sugar levels within normal range',
      'Promotes glucose uptake in peripheral tissues',
      'Supports pancreatic beta cell health and insulin sensitivity',
      'Provides antioxidant protection against advanced glycation end-products'
    ],
    directions: 'Take 1 tablet twice daily 30 minutes before meals with warm water, or as advised by your healthcare physician.',
    composition: 'Gymnema Sylvestre Extract (75% Gymnemic Acids) 250mg, Momordica Charantia (Karela) 150mg, Eugenia Jambolana (Jamun) 100mg, Cinnamomum Zeylanicum 50mg.',
    sideEffects: 'Generally well tolerated. Mild hypoglycemia may occur if taken concurrently with prescription oral antidiabetic agents without dose adjustment.',
    warnings: 'Consult your physician if you are pregnant, nursing, or taking prescription anti-diabetic medications.',
    storage: 'Store in a cool, dry place away from direct sunlight and moisture. Keep bottle tightly closed.',
    substitutes: [
      { id: 'prod_sub_1', name: 'DiaBalance Herbal Tabs', brand: 'HerbMed', price: 499, image: '/dummy-product.jpg', slug: 'glucocare-forte-diabetes-care' },
      { id: 'prod_sub_2', name: 'SugarRegulate Max', brand: 'CarePlus', price: 540, image: '/dummy-product.jpg', slug: 'glucocare-forte-diabetes-care' },
      { id: 'prod_sub_3', name: 'GlucoShield Pure', brand: 'Vedanta Health', price: 515, image: '/dummy-product.jpg', slug: 'glucocare-forte-diabetes-care' }
    ]
  },
  {
    id: 'prod_2',
    slug: 'cardiopure-omega-heart-health',
    sku: 'MED-CRD-002',
    name: 'Cardiopure Omega',
    shortBenefit: 'Promotes cardiovascular & arterial health',
    category: 'Heart health',
    categoryId: 'cat_tablets',
    dosageForm: 'Tablets',
    brand: 'CardioLife',
    manufacturer: 'Zenith BioPharm Inc., GIDC Industrial Estate, Ahmedabad',
    packSize: '60 capsules',
    mrp: 640,
    price: 560,
    discountPercent: 13,
    rating: 4.5,
    reviewCount: 120,
    stock: 8,
    isRxRequired: false,
    isReturnable: true,
    returnDays: 7,
    status: 'Published',
    primaryImage: '/dummy-product.jpg',
    secondaryImage: '/dummy-product.jpg',
    galleryImages: ['/dummy-product.jpg', '/dummy-product.jpg'],
    description: 'Triple strength pure molecularly distilled fish oil capsules delivering optimal EPA and DHA ratios for maintaining healthy lipid profiles and cardiac wellness.',
    uses: [
      'Supports healthy cardiovascular function and circulation',
      'Aids in maintaining normal triglyceride and cholesterol levels',
      'Promotes vascular flexibility and endothelial integrity'
    ],
    directions: '1 softgel twice daily after meals with a glass of water.',
    composition: 'Total Omega-3 Fatty Acids 1000mg (EPA 500mg, DHA 400mg, Other Omegas 100mg), CoQ10 50mg.',
    sideEffects: 'Occasionally fishy burps. Taking with meals minimizes gastrointestinal discomfort.',
    warnings: 'Individuals on anti-coagulant therapies should consult their physician before use.',
    storage: 'Keep refrigerated after opening or store in a dark, cool spot below 25°C.'
  },
  {
    id: 'prod_3',
    slug: 'gastroease-probiotics-digestive-health',
    sku: 'MED-GST-003',
    name: 'GastroEase Probiotics',
    shortBenefit: 'Relieves acidity, bloating and aids gut flora',
    category: 'Digestive health',
    categoryId: 'cat_tablets',
    dosageForm: 'Tablets',
    brand: 'GutHealth Co',
    manufacturer: 'BioFlora Formulations, Sector 5, Manesar, Gurugram',
    packSize: '60 capsules',
    mrp: 520,
    price: 478,
    discountPercent: 8,
    rating: 4.5,
    reviewCount: 120,
    stock: 64,
    isRxRequired: false,
    isReturnable: true,
    returnDays: 7,
    status: 'Published',
    primaryImage: '/dummy-product.jpg',
    secondaryImage: '/dummy-product.jpg',
    galleryImages: ['/dummy-product.jpg', '/dummy-product.jpg'],
    description: 'Broad-spectrum 50 Billion CFU multi-strain probiotic blend with prebiotic fiber (FOS) to restore natural gut microbiome balance, soothe bloating, and enhance nutrient absorption.',
    uses: [
      'Relieves occasional gas, acidity, indigestion and abdominal bloating',
      'Supports healthy intestinal flora following antibiotic treatments',
      'Enhances immune defense by nourishing gut-associated lymphoid tissue'
    ],
    directions: '1 capsule daily morning on an empty stomach or before bed.',
    composition: 'Lactobacillus acidophilus, Bifidobacterium lactis, Lactobacillus rhamnosus, FOS 100mg.',
    sideEffects: 'Mild transient flatulence during the first 2-3 days of probiotic colonization.',
    warnings: 'Do not exceed suggested dose. Safe for long term digestive wellness.',
    storage: 'Store in a dry location below 20°C. Reseal tightly after each use.'
  },
  {
    id: 'prod_4',
    slug: 'femina-vital-calcium-womens-health',
    sku: 'MED-WMN-004',
    name: 'Femina Vital Calcium + D3',
    shortBenefit: 'Bone density and hormonal balance support',
    category: "Women's health",
    categoryId: 'cat_tablets',
    dosageForm: 'Tablets',
    brand: 'HerWellness',
    manufacturer: 'Athena Pharma Labs, Solan Industrial Area, Himachal Pradesh',
    packSize: '60 tablets',
    mrp: 650,
    price: 578,
    discountPercent: 11,
    rating: 4.5,
    reviewCount: 120,
    stock: 0,
    isRxRequired: false,
    isReturnable: true,
    returnDays: 7,
    status: 'Published',
    primaryImage: '/dummy-product.jpg',
    secondaryImage: '/dummy-product.jpg',
    galleryImages: ['/dummy-product.jpg', '/dummy-product.jpg'],
    description: 'Comprehensive bone mineral complex featuring bioavailable Calcium Citrate Malate, Vitamin D3, Vitamin K2-7, and Magnesium to safeguard bone density and combat age-related osteopenia.',
    uses: [
      'Helps build and maintain strong bones and teeth',
      'Enhances dietary calcium absorption and prevents arterial calcification',
      'Supports daily energy metabolism and neuromuscular function'
    ],
    directions: '1 tablet twice daily after meals, preferably with breakfast and dinner.',
    composition: 'Calcium Citrate Malate 1250mg eq. to elemental Calcium 250mg, Vitamin D3 400 IU, Vitamin K2-7 55mcg, Magnesium Oxide 100mg.',
    sideEffects: 'None reported at recommended dietary intake dosages.',
    warnings: 'Patients with history of kidney stones should consult physician.',
    storage: 'Store in a dry place. Protect from moisture and excessive heat.'
  },
  {
    id: 'prod_5',
    slug: 'fleximove-joint-care-pain-relief',
    sku: 'MED-PAIN-005',
    name: 'FlexiMove Joint Care',
    shortBenefit: 'Relief from joint stiffness and inflammation',
    category: 'Pain relief',
    categoryId: 'cat_tablets',
    dosageForm: 'Tablets',
    brand: 'OrthoLife',
    manufacturer: 'Apex Remedies, Peenya Industrial Stage 3, Bengaluru',
    packSize: '60 tablets',
    mrp: 610,
    price: 547,
    discountPercent: 10,
    rating: 4.5,
    reviewCount: 120,
    stock: 300,
    isRxRequired: false,
    isReturnable: true,
    returnDays: 7,
    status: 'Published',
    primaryImage: '/dummy-product.jpg',
    secondaryImage: '/dummy-product.jpg',
    galleryImages: ['/dummy-product.jpg', '/dummy-product.jpg'],
    description: 'Synergistic botanical joint comfort complex blending Boswellia Serrata, Glucosamine Sulfate, MSM, and Curcumin extract to cushion cartilage and ease joint stiffness.',
    uses: [
      'Relieves joint pain, morning stiffness and knee soreness',
      'Promotes synovial fluid lubrication and cartilage regeneration',
      'Supports athletic mobility and joint flexibility'
    ],
    directions: 'Take 1 tablet twice daily with meals.',
    composition: 'Glucosamine Sulfate 750mg, MSM 250mg, Boswellia Serrata (65% Boswellic Acid) 100mg, Curcumin 95% 50mg.',
    sideEffects: 'Mild digestive upset may occur if taken on an empty stomach.',
    warnings: 'Contains shell-fish derived ingredients; not suitable for shellfish allergic individuals.',
    storage: 'Keep bottle sealed and store below 25°C.'
  },
  {
    id: 'prod_6',
    slug: 'immunoshield-vitamin-c-immunity',
    sku: 'MED-IMM-006',
    name: 'ImmunoShield Vitamin C + Zinc',
    shortBenefit: 'Daily antioxidant defense against infections',
    category: 'Immunity',
    categoryId: 'cat_tablets',
    dosageForm: 'Tablets',
    brand: 'Vigour Labs',
    manufacturer: 'Vigour BioSciences, Phase 2 Okhla Industrial Area, New Delhi',
    packSize: '60 effervescent tablets',
    mrp: 500,
    price: 457,
    discountPercent: 9,
    rating: 4.5,
    reviewCount: 120,
    stock: 45,
    isRxRequired: false,
    isReturnable: true,
    returnDays: 7,
    status: 'Published',
    primaryImage: '/dummy-product.jpg',
    secondaryImage: '/dummy-product.jpg',
    galleryImages: ['/dummy-product.jpg', '/dummy-product.jpg'],
    description: 'Zesty orange flavored effervescent immune booster packed with 1000mg natural Amla-derived Vitamin C, Zinc, and Vitamin D3 for rapid absorption and daily defense.',
    uses: [
      'Provides cellular defense against viral pathogens and oxidative stress',
      'Accelerates recovery during seasonal cough, cold, and flu',
      'Maintains collagen production and skin barrier vitality'
    ],
    directions: 'Drop 1 tablet into 200ml water, wait until completely dissolved, and drink immediately.',
    composition: 'Phyllanthus Emblica (Amla) Extract 1000mg providing Ascorbic Acid 500mg, Elemental Zinc 12mg, Vitamin D3 400 IU.',
    sideEffects: 'None known. Excellent digestive tolerance.',
    warnings: 'Do not swallow tablet directly. Always dissolve in water.',
    storage: 'Keep tube securely capped to prevent air moisture exposure.'
  },
  {
    id: 'prod_7',
    slug: 'dermaglow-herbal-serum-skin-care',
    sku: 'MED-SKN-007',
    name: 'DermaGlow Herbal Serum',
    shortBenefit: 'Clears blemishes and nourishes skin barrier',
    category: 'Skin care',
    categoryId: 'cat_syrups',
    dosageForm: 'Syrups and juices',
    brand: 'DermaPure',
    manufacturer: 'Kaya Herbs Pvt Ltd, Haridwar Industrial Estate, Uttarakhand',
    packSize: '200 ml',
    mrp: 590,
    price: 528,
    discountPercent: 10,
    rating: 4.5,
    reviewCount: 120,
    stock: 12,
    isRxRequired: false,
    isReturnable: true,
    returnDays: 7,
    status: 'Published',
    primaryImage: '/dummy-product.jpg',
    secondaryImage: '/dummy-product.jpg',
    galleryImages: ['/dummy-product.jpg', '/dummy-product.jpg'],
    description: 'Purifying Ayurvedic oral syrup formulated with Neem, Manjistha, and Khadir to detoxify blood from within, target hormonal acne, and restore natural skin radiance.',
    uses: [
      'Internal blood cleanser for stubborn acne, pimples, and boils',
      'Soothes skin inflammation, eczema flare-ups and redness',
      'Enhances skin tone clarity and natural collagen health'
    ],
    directions: '10ml (2 teaspoons) twice daily after meals with equal quantity of water.',
    composition: 'Rubia Cordifolia (Manjistha) 300mg, Azadirachta Indica (Neem) 250mg, Acacia Catechu (Khadir) 200mg, Hemidesmus Indicus (Sariva) 150mg.',
    sideEffects: 'None known when consumed within prescribed therapeutic dose.',
    warnings: 'Shake well before use. Not recommended for pregnant women without medical advice.',
    storage: 'Store in cool place. Avoid direct sunlight. Keep out of reach of children.'
  },
  {
    id: 'prod_8',
    slug: 'sinusrelief-fever-and-cold',
    sku: 'MED-CLD-008',
    name: 'SinusRelief Paracetamol + Phenylephrine',
    shortBenefit: 'Fast multi-symptom fever & congestion relief',
    category: 'Fever and cold',
    categoryId: 'cat_tablets',
    dosageForm: 'Tablets',
    brand: 'PharmaCure',
    manufacturer: 'CureAll Pharmaceuticals, Baddi, Himachal Pradesh',
    packSize: '20 tablets',
    mrp: 240,
    price: 212,
    discountPercent: 12,
    rating: 4.5,
    reviewCount: 120,
    stock: 77,
    isRxRequired: false,
    isReturnable: false,
    returnDays: 0,
    status: 'Published',
    primaryImage: '/dummy-product.jpg',
    secondaryImage: '/dummy-product.jpg',
    galleryImages: ['/dummy-product.jpg', '/dummy-product.jpg'],
    description: 'Rapid-acting dual relief medication targeting fever, throbbing headache, sinus pressure, body aches, and nasal blockage with daytime non-drowsy formulation.',
    uses: [
      'Fast reduction of elevated body temperature and chills',
      'Relieves stuffy nose, sinus congestion and runny nose',
      'Alleviates muscular aches and body fatigue'
    ],
    directions: '1 tablet every 6 to 8 hours as needed. Do not exceed 4 tablets in 24 hours.',
    composition: 'Paracetamol IP 500mg, Phenylephrine Hydrochloride IP 5mg, Caffeine Anhydrous IP 30mg.',
    sideEffects: 'Mild restlessness or mild nausea in rare cases.',
    warnings: 'Do not take with other Paracetamol containing preparations. Contraindicated in severe hypertension.',
    storage: 'Store protected from light and moisture at a temperature not exceeding 30°C.'
  }
];
