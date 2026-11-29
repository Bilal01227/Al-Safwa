import { useState } from "react";
import { supabase } from "../lib/supabase";

type Failure = { imageId: string; productId: string; reason: string };

export default function AdminProductImageRepair() {
  const [busy, setBusy] = useState(false);
  const [processed, setProcessed] = useState(0);
  const [uploaded, setUploaded] = useState(0);
  const [failed, setFailed] = useState(0);
  const [target, setTarget] = useState<number | null>(null);
  const [details, setDetails] = useState<Failure[]>([]);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  async function start() {
    if (busy) return;
    setBusy(true);
    setProcessed(0);
    setUploaded(0);
    setFailed(0);
    setDetails([]);
    setMessage("");
    setError("");

    let cursor = "";
    let processedTotal = 0;
    let uploadedTotal = 0;
    let failedTotal = 0;
    const failureDetails: Failure[] = [];

    try {
      const countResult = await supabase
        .from("product_images")
        .select("id", { count: "exact", head: true })
        .like("storage_path", "http%");
      if (countResult.error) throw countResult.error;
      setTarget(countResult.count ?? 0);

      while (true) {
        const { data, error: invokeError } = await supabase.functions.invoke(
          "bulk-repair-product-images",
          { body: { afterId: cursor, limit: 8 } },
        );
        if (invokeError) throw invokeError;
        if (!data || typeof data.processed !== "number") {
          throw new Error("The image repair service returned an invalid response.");
        }

        processedTotal += data.processed;
        uploadedTotal += data.uploaded ?? 0;
        failedTotal += Array.isArray(data.failed) ? data.failed.length : 0;
        if (Array.isArray(data.failed)) {
          failureDetails.push(...data.failed.slice(0, Math.max(0, 60 - failureDetails.length)));
        }
        setProcessed(processedTotal);
        setUploaded(uploadedTotal);
        setFailed(failedTotal);
        setDetails([...failureDetails]);
        cursor = data.nextCursor || "";

        if (!cursor) break;
        if (data.processed === 0) break;
      }

      setMessage(
        failedTotal
          ? `Finished migration: ${uploadedTotal} images copied into Supabase Storage; ${failedTotal} need source/format repair.`
          : `Finished migration: all ${uploadedTotal} external product images were copied into Supabase Storage.`,
      );
    } catch (e) {
      setError(e instanceof Error ? e.message : "Image migration stopped unexpectedly.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <section className="mx-auto mt-8 max-w-7xl border border-black/10 bg-white p-6">
      <p className="font-mono text-[11px] uppercase tracking-[.18em] text-safety">Storage migration · Admin only</p>
      <div className="mt-1 flex flex-wrap items-start justify-between gap-4">
        <div>
          <h2 className="font-display text-3xl font-semibold uppercase">Repair & Upload Existing Product Images</h2>
          <p className="mt-1 max-w-3xl text-sm text-smoke">
            Copies existing manufacturer/CDN image URLs into the private catalogue workflow's public product-images bucket.
            Each database image record is changed only after its file upload succeeds. Product names, slugs, prices and URLs are not altered.
          </p>
        </div>
        <button
          type="button"
          disabled={busy}
          onClick={() => void start()}
          className="bg-black px-5 py-3 text-sm font-medium text-white disabled:opacity-50"
        >
          {busy ? "Uploading image batches…" : "Start / Retry Image Migration"}
        </button>
      </div>

      {error && <div className="mt-4 border border-red-200 bg-red-50 p-3 text-sm text-red-700">{error}</div>}
      {message && <div className="mt-4 border border-green-200 bg-green-50 p-3 text-sm text-green-700">{message}</div>}

      <div className="mt-6 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        {[
          ["External references at start", target === null ? "—" : target.toLocaleString()],
          ["Processed", processed.toLocaleString()],
          ["Uploaded to Storage", uploaded.toLocaleString()],
          ["Failed / unsupported", failed.toLocaleString()],
        ].map(([label, value]) => (
          <article key={label} className="border border-black/10 bg-paper p-4">
            <p className="text-xs text-smoke">{label}</p>
            <p className="mt-2 font-display text-3xl font-semibold">{value}</p>
          </article>
        ))}
      </div>

      {target !== null && target > 0 && (
        <div className="mt-5 h-2 overflow-hidden bg-paper-2">
          <div className="h-full bg-black transition-all" style={{ width: `${Math.min(100, (processed / target) * 100)}%` }} />
        </div>
      )}
      <p className="mt-2 text-xs text-smoke">
        Runs in authenticated batches of eight. Keep this admin page open until completion. Failed rows remain linked to their original URLs and can be retried after their source is fixed.
      </p>

      {details.length > 0 && (
        <div className="mt-5 max-h-64 overflow-auto border border-red-100 bg-red-50 p-4 text-xs text-red-700">
          <p className="mb-2 font-semibold">First {details.length} failed records</p>
          {details.map((item) => (
            <div key={item.imageId} className="border-t border-red-100 py-2">
              <div>Image {item.imageId} · Product {item.productId}</div>
              <div>{item.reason}</div>
            </div>
          ))}
        </div>
      )}
    </section>
  );
}
