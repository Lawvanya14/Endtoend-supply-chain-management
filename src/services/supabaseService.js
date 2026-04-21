import { supabase } from "../supabaseClient";

function normalizeSupplierId(value) {
  if (value === null || value === undefined) {
    return null;
  }

  const trimmed = value.toString().trim();

  if (!trimmed) {
    return null;
  }

  return /^\d+$/.test(trimmed) ? Number(trimmed) : trimmed;
}

function mapInvoiceToRows(invoice) {
  const supplierId = normalizeSupplierId(invoice.supplierId);

  return invoice.items.map((item) => ({
    supplier_id: supplierId,
    invoice_number: invoice.invoiceNumber?.toString().trim(),
    po_number: invoice.poNumber?.toString().trim(),
    item_code: (item.itemCode || item.name || "").toString().trim(),
    quantity: Number(item.quantity),
    amount: Number(item.total ?? item.price),
    pdf_url: invoice.pdfUrl,
  }));
}

export async function saveReviewedInvoice(invoice) {
  try {
    const supplierId = normalizeSupplierId(invoice.supplierId);

    if (supplierId === null) {
      throw new Error("Supplier ID is required before saving.");
    }

    if (!invoice.poNumber?.trim()) {
      throw new Error("PO Number is required for every saved invoice row.");
    }

    if (!invoice.pdfUrl) {
      throw new Error("Invoice PDF must be uploaded before saving.");
    }

    const rows = mapInvoiceToRows(invoice);
    console.log("Inserting invoice rows into invoices table:", rows);

    const { data, error } = await supabase
      .from("invoices")
      .insert(rows)
      .select();

    if (error) {
      console.error("Invoice insert failed:", error);
      return { data: null, error };
    }

    console.log("Invoice insert succeeded:", data);
    return { data, error: null };
  } catch (err) {
    console.error("saveReviewedInvoice failed:", err);
    return { data: null, error: err };
  }
}
