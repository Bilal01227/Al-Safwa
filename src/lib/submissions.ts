import { supabase } from "./supabase";

export type SubmissionType = "quote" | "rental" | "repair";

export interface SubmissionRecord {
  id: string;
  type: SubmissionType;
  payload: Record<string, string>;
  createdAt: string;
}

/**
 * Submit through the server-side Supabase function. The function writes to
 * the existing customers + quote_requests/service_requests tables using
 * server-only credentials; customer PII is never made publicly readable.
 */
export async function saveSubmission(
  type: SubmissionType,
  payload: Record<string, string>,
  attachment?: File,
): Promise<SubmissionRecord> {
  let attachmentPayload: Record<string, unknown> | undefined;
  if (attachment) {
    if (attachment.size < 1 || attachment.size > 8 * 1024 * 1024) {
      throw new Error("BOQ attachments must be 8 MB or smaller.");
    }
    const extension = attachment.name.toLowerCase().split(".").pop() || "";
    const mimeByExtension: Record<string, string> = {
      pdf: "application/pdf",
      xls: "application/vnd.ms-excel",
      xlsx: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
      csv: "text/csv",
    };
    const contentType = attachment.type || mimeByExtension[extension] || "";
    if (!mimeByExtension[extension] || (attachment.type && attachment.type !== mimeByExtension[extension] &&
      !(extension === "csv" && ["application/csv", "application/vnd.ms-excel"].includes(attachment.type)))) {
      throw new Error("Please upload a valid Excel, CSV or PDF BOQ file.");
    }
    const bytes = new Uint8Array(await attachment.arrayBuffer());
    let binary = "";
    const chunkSize = 0x8000;
    for (let i = 0; i < bytes.length; i += chunkSize) binary += String.fromCharCode(...bytes.subarray(i, i + chunkSize));
    attachmentPayload = { fileName: attachment.name, contentType, sizeBytes: bytes.byteLength, base64: btoa(binary) };
  }
  const { data, error } = await supabase.functions.invoke("public-enquiry", {
    body: { type, payload, ...(attachmentPayload ? { attachment: attachmentPayload } : {}) },
  });
  if (error) throw new Error(error.message || "Your request could not be saved.");
  if (!data?.reference) throw new Error(data?.error || "The enquiry service did not return a reference.");
  return {
    id: data.reference,
    type,
    payload,
    createdAt: new Date().toISOString(),
  };
}
