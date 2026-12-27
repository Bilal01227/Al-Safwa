const allowedOrigins = new Set([
  "https://alsafwaoman.com",
  "https://www.alsafwaoman.com",
  "http://localhost:5173",
]);

const corsHeaders = (origin: string | null) => ({
  "Access-Control-Allow-Origin": origin && allowedOrigins.has(origin) ? origin : "https://alsafwaoman.com",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
  "Vary": "Origin",
});

const json = (body: Record<string, unknown>, status: number, headers: Record<string, string>) =>
  new Response(JSON.stringify(body), { status, headers: { ...headers, "Content-Type": "application/json" } });

Deno.serve(async (req) => {
  const origin = req.headers.get("origin");
  const cors = corsHeaders(origin);
  if (req.method === "OPTIONS") return new Response("ok", { headers: cors });
  if (req.method !== "POST") return json({ error: "Method not allowed" }, 405, cors);
  if (origin && !allowedOrigins.has(origin)) return json({ error: "Origin not allowed" }, 403, cors);

  const length = Number(req.headers.get("content-length") || 0);
  if (length > 12_000_000) return json({ error: "Request is too large. BOQ files are limited to 8 MB." }, 413, cors);

  let rawBody = "";
  try { rawBody = await req.text(); } catch { return json({ error: "Invalid request body." }, 400, cors); }
  if (new TextEncoder().encode(rawBody).byteLength > 12_000_000) {
    return json({ error: "Request is too large. BOQ files are limited to 8 MB." }, 413, cors);
  }
  let body: { type?: string; payload?: Record<string, unknown>; attachment?: Record<string, unknown> };
  try { body = JSON.parse(rawBody); } catch { return json({ error: "Invalid JSON request." }, 400, cors); }
  const type = body.type;
  const raw = body.payload || {};
  if (!["quote", "rental", "repair"].includes(String(type))) return json({ error: "Invalid enquiry type." }, 400, cors);

  const str = (key: string, max = 2000) => typeof raw[key] === "string" ? String(raw[key]).trim().slice(0, max) : "";
  // Honeypot: return a plausible success response to automated form fillers without storing anything.
  if (str("website", 250)) {
    return json({ reference: "Received", type }, 201, cors);
  }

  const name = str("name", 160);
  const phone = str("phone", 40);
  const company = str("company", 180);
  const whatsapp = str("whatsapp", 40);
  const email = str("email", 254);
  const location = str("location", 240);
  if (!name || !phone || !/^[+\d][\d\s()\-]{6,}$/.test(phone)) {
    return json({ error: "Please provide a name and a valid phone number." }, 400, cors);
  }
  if (email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return json({ error: "Please provide a valid email address." }, 400, cors);

  const supabaseUrl = Deno.env.get("SUPABASE_URL");
  const serviceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
  if (!supabaseUrl || !serviceKey) return json({ error: "Enquiry service is not configured." }, 503, cors);

  // Database-backed per-IP rate limiting: six submissions per ten-minute window.
  const ip = req.headers.get("cf-connecting-ip")
    || req.headers.get("x-real-ip")
    || req.headers.get("x-forwarded-for")?.split(",")[0]?.trim()
    || "unknown";
  const fingerprint = new TextEncoder().encode(ip);
  const digest = await crypto.subtle.digest("SHA-256", fingerprint);
  const keyHash = Array.from(new Uint8Array(digest)).map((byte) => byte.toString(16).padStart(2, "0")).join("");
  const rateResponse = await fetch(supabaseUrl + "/rest/v1/rpc/consume_public_enquiry_rate_limit", {
    method: "POST",
    headers: {
      apikey: serviceKey,
      Authorization: "Bearer " + serviceKey,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({ p_key_hash: keyHash }),
  });
  if (!rateResponse.ok) {
    console.error("Enquiry rate-limit check failed:", await rateResponse.text());
    return json({ error: "The enquiry service is temporarily unavailable. Please try WhatsApp or call us." }, 503, cors);
  }
  const allowed = await rateResponse.json();
  if (allowed !== true) return json({ error: "Too many requests. Please wait a few minutes before trying again." }, 429, cors);

  const headers = {
    apikey: serviceKey,
    Authorization: "Bearer " + serviceKey,
    "Content-Type": "application/json",
    Prefer: "return=representation",
  };
  const post = async (table: string, record: Record<string, unknown>) => {
    const response = await fetch(supabaseUrl + "/rest/v1/" + table, {
      method: "POST",
      headers,
      body: JSON.stringify(record),
    });
    const data = await response.json().catch(() => null);
    if (!response.ok) throw new Error(typeof data?.message === "string" ? data.message : "Could not save enquiry.");
    return Array.isArray(data) ? data[0] : data;
  };
  const removeCustomer = async (id: string) => {
    await fetch(supabaseUrl + "/rest/v1/customers?id=eq." + encodeURIComponent(id), {
      method: "DELETE",
      headers: { apikey: serviceKey, Authorization: "Bearer " + serviceKey },
    }).catch(() => undefined);
  };
  const notifyAdmin = async (record: Record<string, unknown>, requestType: string) => {
    try {
      const response = await fetch(supabaseUrl + "/functions/v1/notify-new-quote", {
        method: "POST",
        headers: {
          apikey: serviceKey,
          Authorization: "Bearer " + serviceKey,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ record, type: requestType, customer: { name, phone, email } }),
      });
      if (!response.ok) console.error("Admin notification was not delivered:", await response.text());
      else console.log("Admin notification result:", await response.text());
    } catch (error) {
      console.error("Admin notification request failed:", error);
    }
  };

  let customerId: string | undefined;
  let uploadedAttachmentPath: string | null = null;
  try {
    const customer = await post("customers", {
      name,
      company_name: company || null,
      phone,
      whatsapp: whatsapp || null,
      email: email || null,
      city: location || null,
      country: "Oman",
      customer_type: company ? "company" : "individual",
    });
    customerId = customer?.id;
    if (!customerId) throw new Error("Customer record was not returned.");

    if (type === "repair") {
      const equipment = str("equipment", 180);
      const problem = str("problem", 4000);
      if (!equipment || !problem) throw new Error("Equipment and problem description are required.");
      const urgencyRaw = str("urgency", 40);
      const urgency = urgencyRaw === "Critical breakdown" ? "emergency" : urgencyRaw === "Urgent" ? "high" : "normal";
      const record = await post("service_requests", {
        customer_id: customerId,
        service_type: str("intent", 40) === "maintenance" ? "maintenance" : "repair",
        equipment_name: equipment,
        model_number: str("model", 120) || null,
        problem_description: problem,
        location: location || null,
        urgency,
      });
      if (!record?.service_number) throw new Error("Service reference was not returned.");
      await notifyAdmin(record, String(type));
      return json({ reference: record.service_number, type }, 201, cors);
    }

    const product = str("product", 240);
    const requirement = str("requirement", 4000);
    if (!product || !requirement) throw new Error("Product or equipment and requirement are required.");
    const quantityText = str("quantity", 20);
    const quantity = /^[0-9]+$/.test(quantityText) && Number(quantityText) > 0 ? Number(quantityText) : null;

    let attachmentDetails: Record<string, unknown> | null = null;
    const rawAttachment = body.attachment;
    if (rawAttachment && type === "quote") {
      const fileName = typeof rawAttachment.fileName === "string" ? rawAttachment.fileName.slice(0, 180) : "";
      const contentType = typeof rawAttachment.contentType === "string" ? rawAttachment.contentType.toLowerCase().trim() : "";
      const base64 = typeof rawAttachment.base64 === "string" ? rawAttachment.base64 : "";
      const declaredSize = Number(rawAttachment.sizeBytes);
      const extension = fileName.toLowerCase().split(".").pop() || "";
      const mimeByExtension: Record<string, string[]> = {
        pdf: ["application/pdf"],
        xls: ["application/vnd.ms-excel"],
        xlsx: ["application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"],
        csv: ["text/csv", "application/csv", "application/vnd.ms-excel"],
      };
      if (!fileName || !mimeByExtension[extension] || !mimeByExtension[extension].includes(contentType)) {
        throw new Error("BOQ attachment must be an Excel, CSV or PDF file.");
      }
      if (!Number.isInteger(declaredSize) || declaredSize < 1 || declaredSize > 8 * 1024 * 1024) {
        throw new Error("BOQ files must be 8 MB or smaller.");
      }
      if (!base64 || base64.length > 11_200_000 || !/^[A-Za-z0-9+/]+={0,2}$/.test(base64)) {
        throw new Error("The BOQ file could not be read. Please upload it again.");
      }
      let binary: string;
      try { binary = atob(base64); } catch { throw new Error("The BOQ file could not be decoded."); }
      if (binary.length !== declaredSize) throw new Error("BOQ file size verification failed.");
      const bytes = new Uint8Array(binary.length);
      for (let i = 0; i < binary.length; i++) bytes[i] = binary.charCodeAt(i);
      const safeName = fileName.replace(/[^A-Za-z0-9._-]/g, "_").slice(-120) || ("boq." + extension);
      uploadedAttachmentPath = crypto.randomUUID() + "/" + Date.now() + "-" + safeName;
      const upload = await fetch(supabaseUrl + "/storage/v1/object/rfq-attachments/" + uploadedAttachmentPath, {
        method: "POST",
        headers: {
          apikey: serviceKey,
          Authorization: "Bearer " + serviceKey,
          "Content-Type": contentType,
          "x-upsert": "false",
        },
        body: bytes,
      });
      if (!upload.ok) {
        console.error("BOQ storage upload failed:", await upload.text());
        uploadedAttachmentPath = null;
        throw new Error("The BOQ could not be securely uploaded. Please retry or send it through WhatsApp.");
      }
      attachmentDetails = {
        path: uploadedAttachmentPath,
        file_name: safeName,
        content_type: contentType,
        size_bytes: declaredSize,
      };
    }

    const notes = {
      brand: str("brand", 120) || null,
      whatsapp: whatsapp || null,
      email: email || null,
      request_type: str("intent", 40) || type,
      project_name: str("projectName", 180) || null,
      delivery_timeline: str("deliveryTimeline", 180) || null,
      payment_preference: str("paymentPreference", 80) || null,
      boq_attachment: attachmentDetails,
    };
    const record = await post("quote_requests", {
      customer_id: customerId,
      product_name_snapshot: product,
      model_snapshot: str("model", 120) || null,
      quantity,
      requirement,
      location: location || null,
      customer_notes: JSON.stringify(notes),
      priority: "normal",
    });
    if (!record?.quote_number) throw new Error("Quotation reference was not returned.");
    await notifyAdmin(record, String(type));
    return json({ reference: record.quote_number, type }, 201, cors);
  } catch (error) {
    if (uploadedAttachmentPath) {
      await fetch(supabaseUrl + "/storage/v1/object/rfq-attachments/" + uploadedAttachmentPath, {
        method: "DELETE",
        headers: { apikey: serviceKey, Authorization: "Bearer " + serviceKey },
      }).catch(() => undefined);
    }
    if (customerId) await removeCustomer(customerId);
    return json({ error: error instanceof Error ? error.message : "Could not save enquiry." }, 400, cors);
  }
});
