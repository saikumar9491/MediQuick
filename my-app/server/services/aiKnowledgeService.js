import axios from 'axios';
import Medicine from '../models/Medicine.js';
import LabTest from '../models/LabTest.js';
import Doctor from '../models/Doctor.js';
import CarePlan from '../models/CarePlan.js';
import Coupon from '../models/Coupon.js';
import Category from '../models/Category.js';
import Brand from '../models/Brand.js';
import PageContent from '../models/PageContent.js';
import Setting from '../models/Setting.js';
import Order from '../models/Order.js';
import AiKnowledge from '../models/AiKnowledge.js';
import AiConfig from '../models/AiConfig.js';

const STOPWORDS = new Set([
  'a', 'an', 'the', 'is', 'are', 'was', 'were', 'am', 'be', 'been', 'being',
  'have', 'has', 'had', 'do', 'does', 'did', 'will', 'would', 'should', 'could',
  'can', 'may', 'might', 'must', 'i', 'me', 'my', 'we', 'our', 'you', 'your',
  'he', 'she', 'it', 'they', 'them', 'this', 'that', 'these', 'those', 'what',
  'which', 'who', 'whom', 'whose', 'where', 'when', 'why', 'how', 'all', 'any',
  'both', 'each', 'few', 'more', 'most', 'other', 'some', 'such', 'no', 'nor',
  'not', 'only', 'own', 'same', 'so', 'than', 'too', 'very', 'just', 'for',
  'with', 'about', 'against', 'between', 'into', 'through', 'during', 'before',
  'after', 'above', 'below', 'to', 'from', 'up', 'down', 'in', 'out', 'on',
  'off', 'over', 'under', 'again', 'further', 'then', 'once', 'here', 'there',
  'and', 'but', 'if', 'or', 'because', 'as', 'until', 'while', 'of', 'at', 'by',
  'please', 'tell', 'show', 'give', 'find', 'need', 'want', 'looking', 'help',
  'mediquick', 'website', 'hi', 'hello', 'hey', 'order', 'orders', 'buy', 'book',
  'medicine', 'medicines', 'tablet', 'tablets', 'product', 'products', 'explain',
  'explained', 'main', 'purpose', 'type', 'types', 'kind', 'available', 'category',
  'categories', 'brand', 'brands',
]);

const CACHE_TTL_MS = 5 * 60 * 1000; // 5 minutes
let cachedSnapshot = null;
let cacheTimestamp = 0;

export function invalidateKnowledgeCache() {
  cachedSnapshot = null;
  cacheTimestamp = 0;
}

export function resolveGeminiApiKey(config) {
  return (process.env.GEMINI_API_KEY || config?.geminiApiKey || '').trim();
}

export function maskGeminiApiKey(key) {
  const k = String(key || '').trim();
  if (!k) return '';
  if (k.length <= 8) return '••••••••';
  return `${k.slice(0, 4)}••••••••${k.slice(-4)}`;
}

export async function getOrCreateAiConfig() {
  let config = await AiConfig.findOne({ key: 'default' });
  if (!config) {
    config = await AiConfig.create({ key: 'default' });
  }
  return config;
}

export async function seedDefaultKnowledgeIfEmpty() {
  const count = await AiKnowledge.countDocuments();
  const config = await getOrCreateAiConfig();
  if (count > 0 || config.lastSyncedAt) return;

  const defaults = [
    {
      title: 'MediQuick Platform Overview',
      category: 'service',
      question: 'What services does MediQuick offer?',
      content:
        'MediQuick is an online pharmacy and healthcare platform offering genuine medicines, wellness & Ayurveda products, diagnostic lab test bookings with home sample collection, online doctor consultations (chat, video, audio), and Care Plan memberships for extra savings and free delivery.',
      keywords: ['mediquick', 'services', 'about', 'pharmacy', 'doctor', 'lab test', 'care plan'],
      updatedBy: 'System',
    },
    {
      title: 'Prescription Medicine Policy',
      category: 'policy',
      question: 'How do I order prescription (Rx) medicines?',
      content:
        'Medicines marked as prescription-required (needsRx) require a valid doctor prescription. You can upload your prescription image or PDF during checkout or via the prescription upload flow before order confirmation.',
      keywords: ['prescription', 'rx', 'upload', 'doctor', 'needsrx'],
      updatedBy: 'System',
    },
    {
      title: 'Delivery, Shipping & Support',
      category: 'policy',
      question: 'How does delivery and customer support work?',
      content:
        'MediQuick delivers orders with live order tracking in My Orders. Care Plan members enjoy free delivery benefits, while standard shipping charges and GST follow store settings. For order issues or refunds, users can visit My Orders or Raise Complaint.',
      keywords: ['delivery', 'shipping', 'track', 'refund', 'return', 'complaint', 'support'],
      updatedBy: 'System',
    },
  ];

  await AiKnowledge.insertMany(defaults);
}

export async function loadWebsiteSnapshot(forceRefresh = false) {
  const now = Date.now();
  if (!forceRefresh && cachedSnapshot && now - cacheTimestamp < CACHE_TTL_MS) {
    return cachedSnapshot;
  }

  await seedDefaultKnowledgeIfEmpty();

  const [
    medicines,
    labTests,
    doctors,
    carePlans,
    coupons,
    categories,
    brands,
    pageContents,
    setting,
    customKnowledge,
  ] = await Promise.all([
    Medicine.find({ isActive: { $ne: false } })
      .select(
        'name brand category subCategory description price discountPrice countInStock needsRx dosageForm strength salt unit tags usesAndBenefits howToUse safetyInformation keyFeatures image isTrending isFeatured isFlashDeal isBestseller'
      )
      .lean(),
    LabTest.find({ isActive: { $ne: false } })
      .select('name description parameters sampleType prepInstructions price discountedPrice turnaroundHours category')
      .lean(),
    Doctor.find({ isActive: { $ne: false } })
      .select('name qualifications specialization experienceYears bio languagesSpoken consultationFee consultationModes rating photo')
      .lean(),
    CarePlan.find({ isActive: { $ne: false } })
      .select('name tier price discountPercentage freeDeliveryThreshold benefitsList')
      .lean(),
    Coupon.find({ isActive: true, validTo: { $gte: new Date() } })
      .select('code discountType discountValue minOrderValue maxDiscountCap applicableTo newCustomersOnly validTo')
      .lean(),
    Category.find().select('name path').lean(),
    Brand.find().select('name isFeatured').lean(),
    PageContent.find({ status: 'Live' })
      .select('pageKey title heroHeadline heroSubtext faqs aboutBlock trustClaims')
      .lean(),
    Setting.findOne().select('storeName shippingCharges tax paymentGateway').lean(),
    AiKnowledge.find({ isActive: true }).sort({ updatedAt: -1 }).lean(),
  ]);

  cachedSnapshot = {
    medicines,
    labTests,
    doctors,
    carePlans,
    coupons,
    categories,
    brands,
    pageContents,
    setting,
    customKnowledge,
  };
  cacheTimestamp = now;
  return cachedSnapshot;
}

export async function syncWebsiteKnowledge() {
  invalidateKnowledgeCache();
  const snapshot = await loadWebsiteSnapshot(true);
  const config = await getOrCreateAiConfig();

  config.lastSyncedAt = new Date();
  config.syncStats = {
    medicines: snapshot.medicines.length,
    labTests: snapshot.labTests.length,
    doctors: snapshot.doctors.length,
    carePlans: snapshot.carePlans.length,
    coupons: snapshot.coupons.length,
    pages: snapshot.pageContents.length,
    customEntries: snapshot.customKnowledge.length,
  };
  await config.save();

  return {
    config,
    stats: config.syncStats,
    lastSyncedAt: config.lastSyncedAt,
  };
}

function tokenize(text) {
  if (!text) return [];
  return text
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, ' ')
    .split(/\s+/)
    .filter((w) => w.length >= 2 && !STOPWORDS.has(w));
}

function scoreTextMatch(tokens, fullQueryLower, fieldsWithWeights) {
  let score = 0;
  for (const [text, weight] of fieldsWithWeights) {
    if (!text) continue;
    const lower = String(text).toLowerCase();
    if (fullQueryLower.length >= 3 && lower.includes(fullQueryLower)) {
      score += weight * 3;
    }
    for (const token of tokens) {
      if (lower.includes(token)) {
        score += weight;
      }
    }
  }
  return score;
}

export async function retrieveWebsiteContext(query, userId = null) {
  const snapshot = await loadWebsiteSnapshot(false);
  const queryLower = (query || '').toLowerCase().trim();
  const tokens = tokenize(query);

  // 1. Score Custom Trained Knowledge
  const scoredKnowledge = snapshot.customKnowledge
    .map((entry) => ({
      entry,
      score: scoreTextMatch(tokens, queryLower, [
        [entry.title, 4],
        [entry.question, 4],
        [(entry.keywords || []).join(' '), 5],
        [entry.content, 2],
        [entry.category, 1],
      ]),
    }))
    .filter((x) => x.score >= 3)
    .sort((a, b) => b.score - a.score)
    .slice(0, 6)
    .map((x) => x.entry);

  // 2. Score Medicines
  const scoredMedicines = snapshot.medicines
    .map((med) => ({
      med,
      score: scoreTextMatch(tokens, queryLower, [
        [med.name, 6],
        [med.salt, 5],
        [med.brand, 3],
        [med.category, 3],
        [med.subCategory, 2],
        [(med.tags || []).join(' '), 4],
        [med.usesAndBenefits, 3],
        [(med.keyFeatures || []).join(' '), 2],
        [med.description, 1.5],
      ]),
    }))
    .filter((x) => x.score >= 3)
    .sort((a, b) => b.score - a.score)
    .slice(0, 6)
    .map((x) => x.med);

  // 3. Score Lab Tests
  const scoredLabTests = snapshot.labTests
    .map((test) => ({
      test,
      score: scoreTextMatch(tokens, queryLower, [
        [test.name, 6],
        [test.category, 3],
        [(test.parameters || []).join(' '), 4],
        [test.description, 2],
        [test.sampleType, 1.5],
      ]),
    }))
    .filter((x) => x.score >= 3)
    .sort((a, b) => b.score - a.score)
    .slice(0, 4)
    .map((x) => x.test);

  // 4. Score Doctors
  const scoredDoctors = snapshot.doctors
    .map((doc) => ({
      doc,
      score: scoreTextMatch(tokens, queryLower, [
        [doc.name, 5],
        [doc.specialization, 6],
        [doc.qualifications, 3],
        [doc.bio, 2],
        [(doc.languagesSpoken || []).join(' '), 1.5],
      ]),
    }))
    .filter((x) => x.score >= 3)
    .sort((a, b) => b.score - a.score)
    .slice(0, 4)
    .map((x) => x.doc);

  // 5. Score PageContent FAQs
  const matchedFaqs = [];
  for (const page of snapshot.pageContents) {
    for (const faq of page.faqs || []) {
      const s = scoreTextMatch(tokens, queryLower, [
        [faq.question, 4],
        [faq.answer, 2],
        [page.pageKey, 1],
      ]);
      if (s >= 3) {
        matchedFaqs.push({ pageKey: page.pageKey, question: faq.question, answer: faq.answer, score: s });
      }
    }
  }
  matchedFaqs.sort((a, b) => b.score - a.score);

  // 6. Optional User Orders lookup ONLY when asking about their own order status/tracking
  let userOrders = [];
  const asksHowToOrder =
    /(\bhow\s+(to|can\s+i|do\s+i)\s+(order|buy|place\s+an?\s+order|get)\b|\bsteps\s+to\s+order\b)/i.test(queryLower);
  const asksProductTypes =
    /\b(type\s+of\s+products?|types\s+of\s+products?|kind\s+of\s+products?|categories|category|what\s+do\s+you\s+sell|what\s+products|which\s+products|range\s+of\s+products|what\s+types?)\b/i.test(
      queryLower
    );
  const asksBrands = /\b(brand|brands|company|companies|manufacturers?)\b/i.test(queryLower);
  const asksShipping =
    /\b(shipping|delivery\s+charge|delivery\s+fee|how\s+fast|delivery\s+time|cod|cash\s+on\s+delivery|payment|razorpay)\b/i.test(
      queryLower
    );
  const asksReturns = /\b(return|returns|refund|refunds|cancel|cancellation|complaint|support)\b/i.test(queryLower);
  const asksPrescription = /\b(prescription|rx|upload\s+prescription)\b/i.test(queryLower);
  const asksOrder =
    !asksHowToOrder &&
    /\b(my\s+order|my\s+orders|track|tracking|order\s+status|where\s+is\s+my|delivery\s+status|shipped|dispatched|recent\s+orders?)\b/i.test(
      queryLower
    );
  if (userId && asksOrder) {
    userOrders = await Order.find({ userId })
      .sort({ createdAt: -1 })
      .limit(3)
      .select('_id totalAmount status paymentMethod paymentStatus createdAt items deliveryDateString')
      .lean();
  }

  // Fallback general catalog highlights if query is broad (e.g. "what do you sell", "lab tests", "doctors")
  const asksOverview =
    !asksHowToOrder &&
    !asksProductTypes &&
    !asksBrands &&
    !asksShipping &&
    !asksReturns &&
    !asksPrescription &&
    /\b(about|purpose|explain|explained|overview|website|site|platform|what\s+is\s+this|what\s+do\s+you|who\s+are\s+you|features|services|how\s+it\s+works)\b/i.test(
      queryLower
    );
  const asksCatalog =
    !asksHowToOrder &&
    !asksProductTypes &&
    !asksOverview &&
    /\b(medicine|medicines|product|products|catalog|sell|available|popular|trending)\b/i.test(queryLower);
  const asksLab = /\b(lab|test|tests|blood|diagnostic|checkup|pathology)\b/i.test(queryLower);
  const asksDoc = /\b(doctor|doctors|consult|consultation|physician|specialist|appointment)\b/i.test(queryLower);

  const medicinesContext =
    scoredMedicines.length > 0 && !asksOverview && !asksProductTypes
      ? scoredMedicines
      : asksCatalog
      ? snapshot.medicines.filter((m) => m.isFeatured || m.isTrending || m.isBestseller).slice(0, 6)
      : [];

  const categoryCountMap = {};
  snapshot.categories.forEach((c) => {
    if (c.name) categoryCountMap[c.name] = categoryCountMap[c.name] || 0;
  });
  snapshot.medicines.forEach((m) => {
    if (m.category) {
      categoryCountMap[m.category] = (categoryCountMap[m.category] || 0) + 1;
    }
  });
  const categoryBreakdown = Object.entries(categoryCountMap).map(([name, count]) => ({ name, count }));

  const brandNamesSet = new Set([
    ...snapshot.brands.map((b) => b.name).filter(Boolean),
    ...snapshot.medicines.map((m) => m.brand).filter(Boolean),
  ]);

  const labTestsContext =
    scoredLabTests.length > 0 ? scoredLabTests : asksLab ? snapshot.labTests.slice(0, 5) : [];

  const doctorsContext =
    scoredDoctors.length > 0 ? scoredDoctors : asksDoc ? snapshot.doctors.slice(0, 5) : [];

  // Build formatted text context for LLM
  const lines = [];

  // Store & Catalog Overview
  const rawStoreName = (snapshot.setting?.storeName || 'MediQuick').trim();
  const storeName = /mediquick\+\s*amritsar/i.test(rawStoreName)
    ? 'MediQuick'
    : rawStoreName.replace(/mediquick\+/gi, 'MediQuick');
  lines.push(`=== STORE OVERVIEW ===`);
  lines.push(
    `Store: ${storeName} | Standard Shipping: Rs.${snapshot.setting?.shippingCharges ?? 40} | Tax/GST: ${
      snapshot.setting?.tax ?? 12
    }% | Payment: ${snapshot.setting?.paymentGateway || 'Razorpay'} & Cash on Delivery`
  );
  lines.push(
    `Live Website Catalog Size: ${snapshot.medicines.length} medicines/products, ${snapshot.labTests.length} lab tests, ${snapshot.doctors.length} doctors, ${snapshot.carePlans.length} Care Plans.`
  );
  if (snapshot.categories.length > 0) {
    lines.push(`Categories: ${snapshot.categories.map((c) => c.name).join(', ')}`);
  }
  if (snapshot.brands.length > 0) {
    lines.push(`Featured Brands: ${snapshot.brands.slice(0, 15).map((b) => b.name).join(', ')}`);
  }

  // Active Coupons
  if (snapshot.coupons.length > 0) {
    lines.push(`\n=== ACTIVE COUPONS ===`);
    snapshot.coupons.forEach((c) => {
      const disc = c.discountType === 'Percentage' ? `${c.discountValue}% OFF` : `Rs.${c.discountValue} OFF`;
      lines.push(
        `- Code: ${c.code} | ${disc} | Min Order: Rs.${c.minOrderValue || 0}${
          c.maxDiscountCap ? ` | Max Cap: Rs.${c.maxDiscountCap}` : ''
        }${c.newCustomersOnly ? ' | New customers only' : ''}`
      );
    });
  }

  // Care Plans
  if (snapshot.carePlans.length > 0) {
    lines.push(`\n=== CARE PLANS ===`);
    snapshot.carePlans.forEach((cp) => {
      lines.push(
        `- ${cp.name} (${cp.tier}): Rs.${cp.price} | ${cp.discountPercentage}% extra discount | Free delivery threshold: Rs.${
          cp.freeDeliveryThreshold
        } | Benefits: ${(cp.benefitsList || []).join('; ')}`
      );
    });
  }

  // Custom Trained Knowledge
  const knowledgeToInclude =
    scoredKnowledge.length > 0 ? scoredKnowledge : snapshot.customKnowledge.slice(0, 4);
  if (knowledgeToInclude.length > 0) {
    lines.push(`\n=== TRAINED WEBSITE KNOWLEDGE & POLICIES ===`);
    knowledgeToInclude.forEach((k) => {
      lines.push(
        `- [${k.category.toUpperCase()}] ${k.title}${k.question ? ` (Q: ${k.question})` : ''}: ${k.content}`
      );
    });
  }

  // Matched Medicines
  if (medicinesContext.length > 0) {
    lines.push(`\n=== MATCHING MEDICINES & PRODUCTS ===`);
    medicinesContext.forEach((m) => {
      const effectivePrice = m.discountPrice && m.discountPrice < m.price ? m.discountPrice : m.price;
      lines.push(
        `- ${m.name} by ${m.brand} | Category: ${m.category}${m.subCategory ? `/${m.subCategory}` : ''} | Price: Rs.${effectivePrice}${
          m.discountPrice && m.discountPrice < m.price ? ` (MRP Rs.${m.price})` : ''
        } | Stock: ${m.countInStock > 0 ? `${m.countInStock} available` : 'Out of stock'} | Prescription Required: ${
          m.needsRx ? 'YES' : 'No'
        }${m.salt ? ` | Salt: ${m.salt}` : ''}${m.dosageForm ? ` | Form: ${m.dosageForm}` : ''}${
          m.strength ? ` | Strength: ${m.strength}` : ''
        }${m.usesAndBenefits ? ` | Uses: ${m.usesAndBenefits.slice(0, 180)}` : ''}${
          m.howToUse ? ` | How to use: ${m.howToUse.slice(0, 140)}` : ''
        }${m.safetyInformation ? ` | Safety: ${m.safetyInformation.slice(0, 140)}` : ''}`
      );
    });
  }

  // Matched Lab Tests
  if (labTestsContext.length > 0) {
    lines.push(`\n=== MATCHING LAB TESTS ===`);
    labTestsContext.forEach((t) => {
      const effectivePrice =
        t.discountedPrice && t.discountedPrice < t.price ? t.discountedPrice : t.price;
      lines.push(
        `- ${t.name} (${t.category}) | Price: Rs.${effectivePrice}${
          t.discountedPrice && t.discountedPrice < t.price ? ` (MRP Rs.${t.price})` : ''
        } | Sample: ${t.sampleType} | Report in ${t.turnaroundHours}h${
          t.parameters?.length ? ` | Parameters: ${t.parameters.slice(0, 8).join(', ')}` : ''
        }${t.prepInstructions ? ` | Prep: ${t.prepInstructions}` : ''}`
      );
    });
  }

  // Matched Doctors
  if (doctorsContext.length > 0) {
    lines.push(`\n=== MATCHING DOCTORS ===`);
    doctorsContext.forEach((d) => {
      lines.push(
        `- Dr. ${d.name} (${d.specialization}) | ${d.qualifications} | ${d.experienceYears} yrs exp | Fee: Rs.${
          d.consultationFee
        } | Modes: ${(d.consultationModes || []).join(', ')} | Languages: ${(
          d.languagesSpoken || []
        ).join(', ')} | Rating: ${d.rating}/5`
      );
    });
  }

  // Page FAQs
  if (matchedFaqs.length > 0) {
    lines.push(`\n=== WEBSITE FAQS ===`);
    matchedFaqs.slice(0, 4).forEach((f) => {
      lines.push(`- [${f.pageKey}] Q: ${f.question} A: ${f.answer}`);
    });
  }

  // User Orders (if authenticated)
  if (userOrders.length > 0) {
    lines.push(`\n=== LOGGED-IN USER RECENT ORDERS ===`);
    userOrders.forEach((o) => {
      lines.push(
        `- Order #${String(o._id).slice(-6).toUpperCase()} | Status: ${o.status || 'Placed'} | Total: Rs.${
          o.totalAmount
        } | Payment: ${o.paymentMethod} (${o.paymentStatus}) | Items: ${(o.items || [])
          .map((i) => `${i.name} x${i.quantity}`)
          .join(', ')}${o.deliveryDateString ? ` | Delivery: ${o.deliveryDateString}` : ''}`
      );
    });
  }

  // Structured clickable cards for the UI
  const references = {
    medicines: medicinesContext.slice(0, 4).map((m) => ({
      _id: m._id,
      name: m.name,
      brand: m.brand,
      price: m.discountPrice && m.discountPrice < m.price ? m.discountPrice : m.price,
      mrp: m.price,
      needsRx: !!m.needsRx,
      inStock: m.countInStock > 0,
      image: m.image,
      url: `/product/${m._id}`,
    })),
    labTests: labTestsContext.slice(0, 3).map((t) => ({
      _id: t._id,
      name: t.name,
      category: t.category,
      price: t.discountedPrice && t.discountedPrice < t.price ? t.discountedPrice : t.price,
      turnaroundHours: t.turnaroundHours,
      url: `/lab-tests/${t._id}`,
    })),
    doctors: doctorsContext.slice(0, 3).map((d) => ({
      _id: d._id,
      name: d.name,
      specialization: d.specialization,
      fee: d.consultationFee,
      experienceYears: d.experienceYears,
      url: `/consult-doctor/${d._id}`,
    })),
  };

  return {
    contextText: lines.join('\n'),
    references,
    matchedSources: {
      customKnowledge: scoredKnowledge.map((k) => k.title),
      medicines: medicinesContext.map((m) => m.name),
      labTests: labTestsContext.map((t) => t.name),
      doctors: doctorsContext.map((d) => d.name),
      faqs: matchedFaqs.slice(0, 4).map((f) => f.question),
      userOrdersCount: userOrders.length,
    },
    details: {
      storeName,
      shippingCharges: snapshot.setting?.shippingCharges ?? 40,
      tax: snapshot.setting?.tax ?? 12,
      counts: {
        medicines: snapshot.medicines.length,
        labTests: snapshot.labTests.length,
        doctors: snapshot.doctors.length,
        carePlans: snapshot.carePlans.length,
        coupons: snapshot.coupons.length,
      },
      categories: snapshot.categories.map((c) => c.name),
      categoryBreakdown,
      brands: Array.from(brandNamesSet).slice(0, 20),
      paymentGateway: snapshot.setting?.paymentGateway || 'Razorpay',
      matchedEntries: scoredKnowledge.slice(0, 3),
      allCustomKnowledge: snapshot.customKnowledge.slice(0, 4),
      matchedFaqs: matchedFaqs.slice(0, 3),
      coupons: snapshot.coupons.slice(0, 5),
      carePlans: snapshot.carePlans.slice(0, 4),
      userOrders,
    },
  };
}

function buildLocalFallbackReply(query, retrieval, config) {
  const { references, details } = retrieval;
  const qLower = (query || '').toLowerCase();
  const parts = [];

  const asksHowToOrder =
    /(\bhow\s+(to|can\s+i|do\s+i)\s+(order|buy|place\s+an?\s+order|get)\b|\bsteps\s+to\s+order\b)/i.test(qLower);
  const asksProductTypes =
    /\b(type\s+of\s+products?|types\s+of\s+products?|kind\s+of\s+products?|categories|category|what\s+do\s+you\s+sell|what\s+products|which\s+products|range\s+of\s+products|what\s+types?)\b/i.test(
      qLower
    );
  const asksBrands = /\b(brand|brands|company|companies|manufacturers?)\b/i.test(qLower);
  const asksShipping =
    /\b(shipping|delivery\s+charge|delivery\s+fee|how\s+fast|delivery\s+time|cod|cash\s+on\s+delivery|payment|razorpay)\b/i.test(
      qLower
    );
  const asksReturns = /\b(return|returns|refund|refunds|cancel|cancellation|complaint|support)\b/i.test(qLower);
  const asksPrescription = /\b(prescription|rx|upload\s+prescription)\b/i.test(qLower);
  const asksOverview =
    !asksHowToOrder &&
    !asksProductTypes &&
    !asksBrands &&
    !asksShipping &&
    !asksReturns &&
    !asksPrescription &&
    /\b(about|purpose|explain|explained|overview|website|site|platform|what\s+is\s+this|what\s+do\s+you|who\s+are\s+you|features|services|how\s+it\s+works)\b/i.test(
      qLower
    );
  const asksCoupons = /\b(coupon|coupons|discount|promo|offer|offers|code|codes)\b/i.test(qLower);
  const asksCarePlan = /\b(care\s*plan|membership|subscription|free\s*delivery|benefits)\b/i.test(qLower);

  if (asksProductTypes) {
    const breakdown = (details?.categoryBreakdown || [])
      .filter((c) => c.count > 0 || (details?.categories || []).includes(c.name))
      .map((c) => (c.count > 0 ? `• **${c.name}** (${c.count} items)` : `• **${c.name}**`));
    const counts = details?.counts || {};
    parts.push(
      `On **${details?.storeName || 'MediQuick'}**, we offer **${counts.medicines || 0} medicines and healthcare products** across these categories:\n` +
        (breakdown.length > 0 ? breakdown.join('\n') : '• Medicines, Wellness, Ayurveda, and Personal Care') +
        `\n\nIn addition to products, you can also book **${counts.labTests || 0} diagnostic lab tests** and **online consultations with ${counts.doctors || 0} doctors**. Which category would you like to explore?`
    );
  }

  if (asksBrands && details?.brands?.length > 0) {
    parts.push(
      `We carry trusted healthcare brands on ${details?.storeName || 'MediQuick'}, including **${details.brands
        .slice(0, 12)
        .join(', ')}** and more.`
    );
  }

  if (asksHowToOrder) {
    parts.push(
      `Sure! Ordering medicines on **${details?.storeName || 'MediQuick'}** is quick and easy:\n` +
        `1. **Find your medicine:** Search by name or browse categories in **Medicines**.\n` +
        `2. **Add to Cart:** Choose your pack size or quantity and tap **Add to Cart**.\n` +
        `3. **Upload Prescription (if needed):** If a medicine requires a prescription, upload a photo or PDF of your doctor's prescription during checkout.\n` +
        `4. **Checkout & Pay:** Enter your delivery address, apply any coupon code, and pay via **${details?.paymentGateway || 'Razorpay'}** or **Cash on Delivery**.\n` +
        `5. **Track Live Delivery:** Check your real-time order progress anytime in **My Orders**.`
    );
  }

  if (asksShipping) {
    parts.push(
      `Standard shipping on **${details?.storeName || 'MediQuick'}** is **Rs.${details?.shippingCharges ?? 50}** (with **${details?.tax ?? 12}% GST** included as applicable). You can pay online via **${details?.paymentGateway || 'Razorpay'}** or choose **Cash on Delivery**, and Care Plan members enjoy free delivery benefits.`
    );
  }

  if (asksReturns) {
    parts.push(
      `You can cancel an order before dispatch from **My Orders**, or request a return, refund, or support ticket anytime from **Raise Complaint** in your account.`
    );
  }

  if (asksPrescription && !asksHowToOrder) {
    parts.push(
      `For medicines marked as prescription-required (**Rx**), simply upload a clear image or PDF of your valid doctor's prescription during checkout before confirming your order.`
    );
  }

  if (details?.matchedEntries?.length > 0) {
    parts.push(
      details.matchedEntries
        .slice(0, 2)
        .map((k) => `**${k.title}**\n${k.content}`)
        .join('\n\n')
    );
  }

  if (details?.matchedFaqs?.length > 0) {
    parts.push(
      details.matchedFaqs
        .slice(0, 2)
        .map((f) => `**${f.question}**\n${f.answer}`)
        .join('\n\n')
    );
  }

  if (details?.userOrders?.length > 0) {
    parts.push(
      `Here are your recent orders:\n` +
        details.userOrders
          .map(
            (o) =>
              `• Order #${String(o._id).slice(-6).toUpperCase()} — ${o.status || 'Placed'} | Rs.${
                o.totalAmount
              } (${o.paymentStatus})`
          )
          .join('\n')
    );
  }

  if (asksCoupons && details?.coupons?.length > 0) {
    parts.push(
      `Active coupon codes on ${details.storeName}:\n` +
        details.coupons
          .map((c) => {
            const disc = c.discountType === 'Percentage' ? `${c.discountValue}% OFF` : `Rs.${c.discountValue} OFF`;
            return `• **${c.code}** — ${disc}${c.minOrderValue ? ` (Min order Rs.${c.minOrderValue})` : ''}`;
          })
          .join('\n')
    );
  }

  if (asksCarePlan && details?.carePlans?.length > 0) {
    parts.push(
      `${details.storeName} Care Plans:\n` +
        details.carePlans
          .map(
            (cp) =>
              `• **${cp.name}** (${cp.tier}) — Rs.${cp.price} | ${cp.discountPercentage}% extra discount`
          )
          .join('\n')
    );
  }

  if (references.medicines.length > 0 && !asksProductTypes) {
    parts.push(
      `Here are matching products on MediQuick:\n` +
        references.medicines
          .map(
            (m) =>
              `• **${m.name}** (${m.brand}) — Rs.${m.price}${m.needsRx ? ' [Rx Required]' : ''}${
                m.inStock ? '' : ' [Out of stock]'
              }`
          )
          .join('\n')
    );
  }

  if (references.labTests.length > 0) {
    parts.push(
      `Here are our available diagnostic lab tests:\n` +
        references.labTests
          .map((t) => `• **${t.name}** — Rs.${t.price} (Report in ${t.turnaroundHours}h)`)
          .join('\n')
    );
  }

  if (references.doctors.length > 0) {
    parts.push(
      `You can consult these verified doctors online:\n` +
        references.doctors
          .map((d) => `• **Dr. ${d.name}** (${d.specialization}, ${d.experienceYears} yrs exp) — Rs.${d.fee}`)
          .join('\n')
    );
  }

  if (asksOverview || parts.length === 0) {
    const counts = details?.counts || {};
    const catPreview = (details?.categories || []).slice(0, 6).join(', ');
    parts.unshift(
      `Hi! **${details?.storeName || 'MediQuick'}** is an online pharmacy and digital healthcare platform built to make getting medicines and medical care fast and easy. On our website you can:\n` +
        `• **Order Medicines & Wellness Products** (${counts.medicines || 0} active items${catPreview ? ` across ${catPreview}` : ''})\n` +
        `• **Book Diagnostic Lab Tests** (${counts.labTests || 0} tests with home sample collection)\n` +
        `• **Consult Verified Doctors Online** (${counts.doctors || 0} specialists via chat, video, or audio)\n` +
        `• **Save with Care Plans & Coupons** (${counts.carePlans || 0} Care Plans, ${counts.coupons || 0} active offers)`
    );
  }

  return parts.join('\n\n');
}

async function callGeminiApi({ model, apiKey, systemInstruction, contents, temperature }) {
  const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(
    model
  )}:generateContent?key=${encodeURIComponent(apiKey)}`;

  const payload = {
    systemInstruction: {
      parts: [{ text: systemInstruction }],
    },
    contents,
    generationConfig: {
      temperature: typeof temperature === 'number' ? temperature : 0.3,
      maxOutputTokens: 750,
    },
  };

  const response = await axios.post(endpoint, payload, {
    headers: { 'Content-Type': 'application/json' },
    timeout: 25000,
  });

  const text =
    response.data?.candidates?.[0]?.content?.parts
      ?.map((p) => p.text || '')
      .join('')
      .trim() || '';

  return text;
}

export async function generateAiChatResponse({ message, history = [], userId = null }) {
  const config = await getOrCreateAiConfig();
  const retrieval = await retrieveWebsiteContext(message, userId);

  const apiKey = resolveGeminiApiKey(config);
  if (!apiKey) {
    return {
      reply: buildLocalFallbackReply(message, retrieval, config),
      references: retrieval.references,
      matchedSources: retrieval.matchedSources,
      aiMode: 'website-rag-fallback',
      modelUsed: 'local-rag',
    };
  }

  const systemInstruction = [
    `You are "${config.botName}", the official AI assistant for the MediQuick healthcare & pharmacy website.`,
    config.systemInstructions || '',
    `RULES:`,
    `1. Always refer to the website strictly as "MediQuick" (never add "+" or city names like "MediQuick+ Amritsar").`,
    `2. Ground your answers strictly in the WEBSITE LIVE DATA & TRAINED KNOWLEDGE provided below.`,
    `3. Never invent product prices, fake coupon codes, or doctors that are not in the provided context.`,
    `4. If a medicine has "Prescription Required: YES", explicitly mention that a valid prescription is required.`,
    `5. If the user asks about medical symptoms or dosages, provide helpful general product info from the catalog and add a brief reminder to consult a doctor (they can use MediQuick Doctor Consultation at /consult).`,
    `6. Keep responses natural, conversational like ChatGPT, concise, and easy to read in a chat bubble (use short bullet points only when listing items, with prices in ₹ / Rs.).`,
    `7. If the answer isn't in the provided website data, politely say so and suggest browsing Medicines (/medicines), Lab Tests (/lab-tests), Doctors (/consult), or raising a support ticket (/raise-complaint).`,
  ]
    .filter(Boolean)
    .join('\n');

  const safeHistory = Array.isArray(history)
    ? history
        .slice(-8)
        .filter((h) => h && typeof h.text === 'string' && h.text.trim())
        .map((h) => ({
          role: h.role === 'assistant' || h.role === 'model' ? 'model' : 'user',
          parts: [{ text: h.text.slice(0, 1500) }],
        }))
    : [];

  const currentTurnPrompt = `WEBSITE LIVE DATA & TRAINED KNOWLEDGE:\n${retrieval.contextText}\n\nUSER QUESTION:\n${message}`;

  const contents = [
    ...safeHistory,
    {
      role: 'user',
      parts: [{ text: currentTurnPrompt }],
    },
  ];

  const primaryModel = config.geminiModel || 'gemini-3-flash-preview';
  try {
    let replyText = await callGeminiApi({
      model: primaryModel,
      apiKey,
      systemInstruction,
      contents,
      temperature: config.temperature,
    });

    if (!replyText) {
      replyText = buildLocalFallbackReply(message, retrieval, config);
    }

    return {
      reply: replyText,
      references: retrieval.references,
      matchedSources: retrieval.matchedSources,
      aiMode: 'gemini',
      modelUsed: primaryModel,
    };
  } catch (primaryErr) {
    const status = primaryErr?.response?.status;
    if ((status === 404 || status === 400) && primaryModel !== 'gemini-3-flash-preview') {
      try {
        const fallbackText = await callGeminiApi({
          model: 'gemini-3-flash-preview',
          apiKey,
          systemInstruction,
          contents,
          temperature: config.temperature,
        });
        if (fallbackText) {
          return {
            reply: fallbackText,
            references: retrieval.references,
            matchedSources: retrieval.matchedSources,
            aiMode: 'gemini',
            modelUsed: 'gemini-3-flash-preview',
          };
        }
      } catch (fallbackErr) {
        console.error('Gemini fallback model failed:', fallbackErr?.response?.data || fallbackErr.message);
      }
    }

    console.error('Gemini API Error:', primaryErr?.response?.data || primaryErr.message);
    return {
      reply: buildLocalFallbackReply(message, retrieval, config),
      references: retrieval.references,
      matchedSources: retrieval.matchedSources,
      aiMode: 'website-rag-fallback',
      modelUsed: 'local-rag',
      geminiError: primaryErr?.response?.data?.error?.message || primaryErr.message,
    };
  }
}

export async function transcribeAndAnswerVoice({ audioBase64, mimeType = 'audio/webm', history = [], userId = null }) {
  const config = await getOrCreateAiConfig();
  const apiKey = resolveGeminiApiKey(config);
  if (!apiKey) {
    return {
      error: 'Browser speech service was unavailable. Add your Gemini API key in /admin/ai-training Settings (or server/.env) to enable voice recognition.',
      requiresGeminiKey: true,
    };
  }

  const model = config.geminiModel || 'gemini-3-flash-preview';

  const transcribeContents = [
    {
      role: 'user',
      parts: [
        {
          text: 'Transcribe the spoken audio accurately into plain text only (no quotes, no commentary). If no clear speech is audible, respond with EMPTY.',
        },
        {
          inlineData: {
            mimeType: mimeType || 'audio/webm',
            data: audioBase64,
          },
        },
      ],
    },
  ];

  let transcript = '';
  try {
    transcript = await callGeminiApi({
      model,
      apiKey,
      systemInstruction: 'You are an accurate speech-to-text transcriber. Output only the spoken words.',
      contents: transcribeContents,
      temperature: 0,
    });
  } catch (err) {
    if (model !== 'gemini-3-flash-preview') {
      transcript = await callGeminiApi({
        model: 'gemini-3-flash-preview',
        apiKey,
        systemInstruction: 'You are an accurate speech-to-text transcriber. Output only the spoken words.',
        contents: transcribeContents,
        temperature: 0,
      });
    } else {
      throw err;
    }
  }

  const cleanTranscript = (transcript || '').trim();
  if (!cleanTranscript || cleanTranscript.toUpperCase() === 'EMPTY') {
    return {
      error: 'Could not hear clear speech in the recording. Please try speaking again.',
    };
  }

  const chatResult = await generateAiChatResponse({
    message: cleanTranscript,
    history,
    userId,
  });

  return {
    transcript: cleanTranscript,
    ...chatResult,
  };
}
