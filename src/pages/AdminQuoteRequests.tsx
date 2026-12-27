import { useEffect, useState } from "react";
import { supabase } from "../lib/supabase";

type Customer = { id: string; name: string; company_name: string | null; phone: string | null; email: string | null };
type QuoteRow = {
  id: string; quote_number: string; customer_id: string | null; product_name_snapshot: string | null;
  quantity: number | null; requirement: string | null; location: string | null; customer_notes: string | null;
  created_at: string; status: string; customer?: Customer; notes: Record<string, any>; downloadUrl: string | null;
};
function parseNotes(value: string | null): Record<string, any> {
  if (!value) return {};
  try { const parsed = JSON.parse(value); return parsed && typeof parsed === "object" ? parsed : {}; }
  catch { return {}; }
}
export default function AdminQuoteRequests() {
  const [rows, setRows] = useState<QuoteRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  useEffect(() => {
    let live = true;
    async function load() {
      setLoading(true); setError("");
      const { data, error: quoteError } = await supabase.from("quote_requests")
        .select("id,quote_number,customer_id,product_name_snapshot,quantity,requirement,location,customer_notes,created_at,status")
        .order("created_at", { ascending: false }).limit(40);
      if (quoteError) { if (live) { setError(quoteError.message); setLoading(false); } return; }
      const quoteRows = (data || []) as Omit<QuoteRow, "customer" | "notes" | "downloadUrl">[];
      const customerIds = Array.from(new Set(quoteRows.map(row => row.customer_id).filter(Boolean))) as string[];
      const customerById = new Map<string, Customer>();
      if (customerIds.length) {
        const { data: customers, error: customerError } = await supabase.from("customers")
          .select("id,name,company_name,phone,email").in("id", customerIds);
        if (customerError && live) setError("Quote records loaded, but customer details could not be loaded: " + customerError.message);
        (customers || []).forEach((customer: Customer) => customerById.set(customer.id, customer));
      }
      const hydrated = await Promise.all(quoteRows.map(async row => {
        const notes = parseNotes(row.customer_notes);
        const path = typeof notes.boq_attachment?.path === "string" ? notes.boq_attachment.path : "";
        let downloadUrl: string | null = null;
        if (path) {
          const { data: signed, error: signedError } = await supabase.storage.from("rfq-attachments").createSignedUrl(path, 60 * 60);
          if (!signedError) downloadUrl = signed?.signedUrl || null;
        }
        return { ...row, customer: row.customer_id ? customerById.get(row.customer_id) : undefined, notes, downloadUrl };
      }));
      if (live) { setRows(hydrated); setLoading(false); }
    }
    void load();
    return () => { live = false; };
  }, []);
  return <section className="admin-surface mx-auto mt-8 max-w-7xl border p-5 md:p-7">
    <div className="flex flex-wrap items-end justify-between gap-3 border-b pb-4"><div><p className="font-mono text-[11px] uppercase tracking-[.18em] text-safety">Tender desk</p><h2 className="mt-1 font-display text-2xl font-semibold uppercase">Recent quote & BOQ requests</h2></div><p className="text-xs admin-muted">Private BOQ links expire after one hour.</p></div>
    {error && <p className="mt-4 text-sm text-red-600">{error}</p>}
    {loading ? <p className="mt-5 text-sm admin-muted">Loading quote requests…</p> : rows.length === 0 ? <p className="mt-5 text-sm admin-muted">No quotation requests have been submitted yet.</p> : <div className="mt-5 space-y-4">
      {rows.map(row => <article key={row.id} className="border p-4">
        <div className="flex flex-wrap items-center justify-between gap-2"><div><p className="font-mono text-[11px] uppercase tracking-[.14em] text-safety">{row.quote_number}</p><h3 className="mt-1 font-semibold">{row.notes.project_name || row.product_name_snapshot || "Quotation request"}</h3><p className="mt-1 text-xs admin-muted">{new Date(row.created_at).toLocaleString()} · {row.status}</p></div>{row.downloadUrl && <a href={row.downloadUrl} target="_blank" rel="noopener noreferrer" className="border px-3 py-2 text-sm font-medium hover:bg-black hover:text-white">Download BOQ</a>}</div>
        <div className="mt-3 grid gap-2 text-sm sm:grid-cols-2"><p><span className="admin-muted">Customer:</span> {row.customer?.name || "Not recorded"} · {row.customer?.company_name || "No company"}</p><p><span className="admin-muted">Phone:</span> {row.customer?.phone || "Not recorded"} {row.customer?.email ? "· " + row.customer.email : ""}</p><p><span className="admin-muted">Location:</span> {row.location || "Not supplied"}</p><p><span className="admin-muted">Quantity:</span> {row.quantity ?? "Not specified"}</p><p><span className="admin-muted">Delivery:</span> {row.notes.delivery_timeline || "To be confirmed"}</p><p><span className="admin-muted">Payment:</span> {row.notes.payment_preference || "To be agreed"}</p></div>
        {row.requirement && <p className="mt-3 whitespace-pre-wrap border-t pt-3 text-sm">{row.requirement}</p>}
        {row.notes.boq_attachment?.file_name && <p className="mt-2 text-xs admin-muted">Attachment: {row.notes.boq_attachment.file_name} {row.downloadUrl ? "" : "(not yet available to download)"}</p>}
      </article>)}
    </div>}
  </section>;
}
