import { createClient } from "@supabase/supabase-js";

const supabaseUrl = process.env.SUPABASE_URL || process.env.VITE_SUPABASE_URL;
const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
const openAiKey = process.env.OPENAI_API_KEY;
const model = process.env.OPENAI_TRANSLATION_MODEL || "gpt-6.3-astra";
const batchSize = Math.min(8, Math.max(1, Number(process.env.TRANSLATION_BATCH_SIZE || 4)));
const limit = Number(process.env.TRANSLATION_LIMIT || 0);

if (!supabaseUrl || !serviceRoleKey || !openAiKey) {
  throw new Error("Set SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY, and OPENAI_API_KEY before running product translation.");
}

const supabase = createClient(supabaseUrl, serviceRoleKey, {
  auth: { persistSession: false, autoRefreshToken: false },
});

const outputSchema = {
  type: "object",
  additionalProperties: false,
  required: ["translations"],
  properties: {
    translations: {
      type: "array",
      items: {
        type: "object",
        additionalProperties: false,
        required: [
          "id", "name_ar", "description_ar", "meta_title_ar", "meta_description_ar",
          "quick_summary_en", "quick_summary_ar", "specification_labels", "faq_en", "faq_ar"
        ],
        properties: {
          id: { type: "string" },
          name_ar: { type: "string" },
          description_ar: { type: "string" },
          meta_title_ar: { type: "string" },
          meta_description_ar: { type: "string" },
          quick_summary_en: { type: "string" },
          quick_summary_ar: { type: "string" },
          specification_labels: {
            type: "array",
            items: {
              type: "object",
              additionalProperties: false,
              required: ["source_key", "label_ar"],
              properties: {
                source_key: { type: "string" },
                label_ar: { type: "string" }
              }
            }
          },
          faq_en: {
            type: "array",
            items: {
              type: "object",
              additionalProperties: false,
              required: ["question", "answer"],
              properties: { question: { type: "string" }, answer: { type: "string" } }
            }
          },
          faq_ar: {
            type: "array",
            items: {
              type: "object",
              additionalProperties: false,
              required: ["question", "answer"],
              properties: { question: { type: "string" }, answer: { type: "string" } }
            }
          }
        }
      }
    }
  }
};

const systemPrompt = [
  "You are a technical localization editor for Al Safwa Trading, an industrial equipment supplier in Nizwa, Oman.",
  "Translate each product into natural, professional Modern Standard Arabic for Oman and GCC industrial buyers. It is the SAME database product entity, not a new or separate product.",
  "Preserve OEM brand names, model codes, SKUs, part numbers, series names, numbers, units and notation exactly, including 240V, 415V, 50Hz, 60Hz, kVA, kW, HP, mm, PSI and RPM. Include the SKU verbatim in the Arabic description when an SKU is supplied and not already present in the translated name.",
  "Translate specification labels only. The script copies original specification values verbatim after receiving your label mapping.",
  "Do not invent stock status, authorised-dealer status, certifications, warranties, technical ratings, performance figures, delivery promises, climate claims or prices.",
  "GCC country references may be retained when they describe genuine technical facts that also apply to Oman. Do not replace Dubai/UAE words mechanically. Do not assert that every GCC product is compatible with every Omani installation.",
  "Mention 240V single-phase, 415V three-phase or 50Hz compatibility only when the supplied record explicitly supports it; otherwise instruct buyers to check the nameplate and manufacturer's datasheet.",
  "Create a 45-60 word English Quick Technical Summary and an accurate Arabic equivalent using only supplied facts.",
  "Create 3 concise English FAQs and 3 equivalent Arabic FAQs about exact model verification, electrical/site compatibility and requesting current quotation/availability. Do not promise delivery or stock.",
  "Return each input id exactly once as valid JSON matching the supplied schema."
].join("\n");

function cleanText(value) {
  return String(value ?? "").replace(/<[^>]*>/g, " ").replace(/\s+/g, " ").trim();
}

async function fetchAllActiveProducts() {
  const rows = [];
  const pageSize = 500;
  for (let offset = 0; ; offset += pageSize) {
    const { data, error } = await supabase.from("products")
      .select("id,slug,name,model_number,sku,short_description,full_description,specifications,brand_id,category_id,name_ar,description_ar,specifications_ar,faq_en,faq_ar,meta_title_ar,meta_description_ar,quick_summary_en,quick_summary_ar")
      .eq("active", true)
      .range(offset, offset + pageSize - 1);
    if (error) throw new Error("Supabase product read failed: " + error.message);
    rows.push(...(data || []));
    if (!data || data.length < pageSize) break;
  }
  return rows;
}

async function fetchLookup(table) {
  const { data, error } = await supabase.from(table).select("id,name,slug");
  if (error) throw new Error("Supabase " + table + " lookup failed: " + error.message);
  return new Map((data || []).map((row) => [row.id, row]));
}

async function translateBatch(records, brands, categories) {
  const input = records.map((record) => ({
    id: record.id,
    slug: record.slug,
    original_name: record.name,
    model_number: record.model_number,
    sku: record.sku,
    brand: brands.get(record.brand_id)?.name || "",
    category: categories.get(record.category_id)?.name || "",
    short_description: cleanText(record.short_description),
    full_description: cleanText(record.full_description),
    specifications: record.specifications || {}
  }));
  const requestBody = {
    model,
    messages: [
      { role: "system", content: systemPrompt },
      { role: "user", content: "Translate these records. Do not alter technical facts: " + JSON.stringify(input) }
    ],
    response_format: {
      type: "json_schema",
      json_schema: {
        name: "al_safwa_product_localizations",
        strict: true,
        schema: outputSchema
      }
    },
    max_completion_tokens: 16000
  };

  for (let attempt = 0; attempt < 5; attempt += 1) {
    const response = await fetch("https://api.openai.com/v1/chat/completions", {
      method: "POST",
      headers: { Authorization: "Bearer " + openAiKey, "Content-Type": "application/json" },
      body: JSON.stringify(requestBody),
      signal: AbortSignal.timeout(180000)
    });
    if (response.ok) {
      const payload = await response.json();
      const raw = payload.choices?.[0]?.message?.content;
      if (!raw) throw new Error("OpenAI returned no translation content.");
      return JSON.parse(raw).translations;
    }
    const detail = await response.text();
    if (![429, 500, 502, 503, 504].includes(response.status) || attempt === 4) {
      throw new Error("OpenAI translation failed (" + response.status + "): " + detail.slice(0, 1200));
    }
    await new Promise((resolve) => setTimeout(resolve, 1500 * (2 ** attempt)));
  }
  throw new Error("Translation retry limit reached.");
}

function buildArabicSpecifications(source, labelRows) {
  const labels = new Map(labelRows.map((row) => [row.source_key, row.label_ar]));
  const result = {};
  for (const [key, value] of Object.entries(source || {})) {
    const normalized = key.trim().toLowerCase();
    // Keep scraper provenance and verification notes in their English source record;
    // neither raw nor translated internal fields are part of the public spec table.
    if (normalized.includes("source") ||
        normalized === "manufacturer / catalogue vendor" ||
        normalized.startsWith("verification ")) continue;
    // Preserve original technical values byte-for-byte; translate visible labels only.
    result[labels.get(key) || key] = value;
  }
  return result;
}

function validateTranslation(record, translated) {
  if (!translated || translated.id !== record.id) throw new Error("Translation id mismatch for " + record.slug);
  for (const key of ["name_ar", "description_ar", "meta_title_ar", "meta_description_ar", "quick_summary_en", "quick_summary_ar"]) {
    if (typeof translated[key] !== "string" || !translated[key].trim()) throw new Error("Missing " + key + " for " + record.slug);
  }
  if (!Array.isArray(translated.faq_en) || translated.faq_en.length < 3 ||
      !Array.isArray(translated.faq_ar) || translated.faq_ar.length < 3) {
    throw new Error("Expected at least three English and Arabic FAQs for " + record.slug);
  }
  const modelNumber = String(record.model_number || "").trim();
  if (modelNumber && !translated.name_ar.includes(modelNumber)) {
    throw new Error("Arabic product name lost model number " + modelNumber + " for " + record.slug);
  }
  const translatedText = [
    translated.name_ar,
    translated.description_ar,
    ...translated.faq_ar.flatMap((item) => [item.question, item.answer]),
  ].join(" ").replace(/\s+/g, "").toLowerCase();
  for (const token of [String(record.sku || "").trim(), modelNumber].filter(Boolean)) {
    if (!translatedText.includes(token.replace(/\s+/g, "").toLowerCase())) {
      throw new Error("Arabic translation lost identifier " + token + " for " + record.slug);
    }
  }
  const sourceTechnicalText = [
    record.name,
    record.short_description,
    record.full_description,
    JSON.stringify(record.specifications || {}),
  ].join(" ");
  const technicalTokens = sourceTechnicalText.match(/\b\d+(?:[.,]\d+)?\s*(?:V|Hz|kVA|kWm?|HP|mm|cm|km|PSI|RPM|L\/min|L\/h|litres?|bar|A|Ah|Nm|kg|kPa|%|°C|m³\/h)\b/gi) || [];
  for (const token of technicalTokens) {
    const normalized = token.replace(/\\s+/g, "").toLowerCase();
    if (!translatedText.includes(normalized)) {
      throw new Error("Arabic translation changed technical token " + token + " for " + record.slug);
    }
  }
}

const entitySchema = {
  type: "object",
  additionalProperties: false,
  required: ["translations"],
  properties: {
    translations: {
      type: "array",
      items: {
        type: "object",
        additionalProperties: false,
        required: [
          "id", "name_ar", "description_ar", "blurb_ar",
          "meta_title_ar", "meta_description_ar",
          "quick_summary_en", "quick_summary_ar", "faq_en", "faq_ar"
        ],
        properties: {
          id: { type: "string" },
          name_ar: { type: "string" },
          description_ar: { type: "string" },
          blurb_ar: { type: "string" },
          meta_title_ar: { type: "string" },
          meta_description_ar: { type: "string" },
          quick_summary_en: { type: "string" },
          quick_summary_ar: { type: "string" },
          faq_en: {
            type: "array",
            items: {
              type: "object",
              additionalProperties: false,
              required: ["question", "answer"],
              properties: { question: { type: "string" }, answer: { type: "string" } }
            }
          },
          faq_ar: {
            type: "array",
            items: {
              type: "object",
              additionalProperties: false,
              required: ["question", "answer"],
              properties: { question: { type: "string" }, answer: { type: "string" } }
            }
          }
        }
      }
    }
  }
};

async function translateStaticEntities(table, entityType) {
  const select = table === "brands"
    ? "id,name,slug,description,name_ar,description_ar,meta_title_ar,meta_description_ar,quick_summary_en,quick_summary_ar,faq_en,faq_ar"
    : "id,name,slug,description,blurb,name_ar,description_ar,blurb_ar,seo_title_ar,seo_description_ar,quick_summary_en,quick_summary_ar,faq_en,faq_ar";
  const { data, error } = await supabase.from(table).select(select).eq("active", true);
  if (error) throw new Error("Supabase " + table + " read failed: " + error.message);
  const pending = (data || []).filter((row) =>
    !String(row.name_ar || "").trim() ||
    !String(row.description_ar || row.blurb_ar || "").trim() ||
    !String(row.meta_title_ar || (table === "brands" ? "" : row.seo_title_ar) || "").trim() ||
    !String(row.meta_description_ar || (table === "brands" ? "" : row.seo_description_ar) || "").trim() ||
    !String(row.quick_summary_en || "").trim() ||
    !String(row.quick_summary_ar || "").trim() ||
    !Array.isArray(row.faq_en) || row.faq_en.length < 3 ||
    !Array.isArray(row.faq_ar) || row.faq_ar.length < 3
  );
  console.log(table + " localized pages pending: " + pending.length);
  for (let offset = 0; offset < pending.length; offset += batchSize) {
    const batch = pending.slice(offset, offset + batchSize);
    const input = batch.map((row) => ({
      id: row.id,
      entity_type: entityType,
      original_name: row.name,
      slug: row.slug,
      description: cleanText(row.description || row.blurb || ""),
    }));
    const prompt = entityType === "brand"
      ? "Translate the following brand-page content. Brand names are OEM/trademark identifiers: keep name_ar identical to original_name. Translate the description and page summary/FAQs into Arabic for Oman. Never claim authorised-dealer status or invent product ranges. GCC references should be preserved when technically relevant."
      : "Translate these category-page records into Arabic for Oman. Translate the category name and descriptions naturally, but do not add claims, stock availability, delivery promises, certifications, or specifications not present in the source. Keep the identity and category slug unchanged.";
    const payload = {
      model,
      messages: [
        { role: "system", content: prompt + " Create a 45–60 word English quick summary and Arabic equivalent, plus 3 FAQs in each language. Answer only with the requested structured JSON." },
        { role: "user", content: JSON.stringify(input) }
      ],
      response_format: {
        type: "json_schema",
        json_schema: {
          name: "al_safwa_" + entityType + "_localizations",
          strict: true,
          schema: entitySchema
        }
      },
      max_completion_tokens: 12000
    };
    const response = await fetch("https://api.openai.com/v1/chat/completions", {
      method: "POST",
      headers: { Authorization: "Bearer " + openAiKey, "Content-Type": "application/json" },
      body: JSON.stringify(payload),
      signal: AbortSignal.timeout(180000)
    });
    if (!response.ok) throw new Error("OpenAI " + entityType + " localization failed (" + response.status + "): " + (await response.text()).slice(0, 900));
    const content = (await response.json()).choices?.[0]?.message?.content;
    if (!content) throw new Error("OpenAI returned no " + entityType + " localization.");
    const translated = JSON.parse(content).translations;
    const byId = new Map(translated.map((row) => [row.id, row]));
    for (const record of batch) {
      const row = byId.get(record.id);
      if (!row || !row.name_ar?.trim() || !row.description_ar?.trim() ||
          !row.meta_title_ar?.trim() || !row.meta_description_ar?.trim() ||
          !row.quick_summary_en?.trim() || !row.quick_summary_ar?.trim() ||
          !Array.isArray(row.faq_en) || row.faq_en.length < 3 ||
          !Array.isArray(row.faq_ar) || row.faq_ar.length < 3) {
        throw new Error("Incomplete " + entityType + " translation for " + record.slug);
      }
      const commonUpdate = {
        name_ar: row.name_ar.trim(),
        description_ar: row.description_ar.trim(),
        quick_summary_en: row.quick_summary_en.trim(),
        quick_summary_ar: row.quick_summary_ar.trim(),
        faq_en: row.faq_en,
        faq_ar: row.faq_ar
      };
      let updateResult;
      if (table === "brands") {
        updateResult = await supabase.from("brands").update({
          ...commonUpdate,
          meta_title_ar: row.meta_title_ar.trim(),
          meta_description_ar: row.meta_description_ar.trim()
        }).eq("id", record.id);
      } else {
        updateResult = await supabase.from("categories").update({
          ...commonUpdate,
          blurb_ar: row.blurb_ar.trim() || row.description_ar.trim(),
          seo_title_ar: row.meta_title_ar.trim(),
          seo_description_ar: row.meta_description_ar.trim()
        }).eq("id", record.id);
      }
      if (updateResult.error) {
        throw new Error("Supabase " + entityType + " update failed for " + record.slug + ": " + updateResult.error.message);
      }
    }
    console.log("Localized " + Math.min(offset + batch.length, pending.length) + " / " + pending.length + " " + table + ".");
  }
}

async function main() {
  const [products, brands, categories] = await Promise.all([
    fetchAllActiveProducts(), fetchLookup("brands"), fetchLookup("categories")
  ]);
  const pending = products.filter((record) =>
    !String(record.description_ar || "").trim() ||
    !String(record.name_ar || "").trim() ||
    !String(record.meta_title_ar || "").trim() ||
    !String(record.meta_description_ar || "").trim() ||
    !Array.isArray(record.faq_en) || record.faq_en.length < 3 ||
    !Array.isArray(record.faq_ar) || record.faq_ar.length < 3 ||
    !String(record.quick_summary_en || "").trim() ||
    !String(record.quick_summary_ar || "").trim()
  ).slice(0, limit > 0 ? limit : undefined);

  console.log("Active products: " + products.length + "; translations pending: " + pending.length + "; model: " + model);
  let completed = 0;
  for (let offset = 0; offset < pending.length; offset += batchSize) {
    const batch = pending.slice(offset, offset + batchSize);
    const rows = await translateBatch(batch, brands, categories);
    const byId = new Map(rows.map((row) => [row.id, row]));
    for (const record of batch) {
      const translated = byId.get(record.id);
      validateTranslation(record, translated);
      const update = {
        name_ar: translated.name_ar.trim(),
        description_ar: translated.description_ar.trim(),
        meta_title_ar: translated.meta_title_ar.trim(),
        meta_description_ar: translated.meta_description_ar.trim(),
        quick_summary_en: translated.quick_summary_en.trim(),
        quick_summary_ar: translated.quick_summary_ar.trim(),
        specifications_ar: buildArabicSpecifications(record.specifications, translated.specification_labels),
        faq_en: translated.faq_en,
        faq_ar: translated.faq_ar
      };
      const { error } = await supabase.from("products").update(update).eq("id", record.id);
      if (error) throw new Error("Supabase update failed for " + record.slug + ": " + error.message);
      completed += 1;
    }
    console.log("Translated " + completed + " / " + pending.length + " products.");
  }

  await translateStaticEntities("brands", "brand");
  await translateStaticEntities("categories", "category");

  const { count, error } = await supabase.from("products")
    .select("id", { count: "exact", head: true })
    .eq("active", true)
    .not("description_ar", "is", null);
  if (error) throw new Error("Translation verification failed: " + error.message);
  console.log("Translation pass complete. Active products with Arabic descriptions: " + count + " / " + products.length);
}

main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
