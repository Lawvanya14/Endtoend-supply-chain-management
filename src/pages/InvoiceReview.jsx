import { useMemo, useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import html2pdf from "html2pdf.js";
import Navbar from "../components/Navbar";
import { saveReviewedInvoice } from "../services/supabaseService";
import { supabase } from "../supabaseClient";
import { checkInvoiceMismatch } from "../utils/mismatchChecker";

function formatCurrency(value) {
  return new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
  }).format(Number(value) || 0);
}

export default function InvoiceReview() {
  const location = useLocation();
  const navigate = useNavigate();
  const stored = sessionStorage.getItem("invoice-review-data");

  const invoice =
    location.state?.invoice || (stored ? JSON.parse(stored) : null);

  const [saving, setSaving] = useState(false);
  const [pdfGenerating, setPdfGenerating] = useState(false);
  const [msg, setMsg] = useState("");

  const mismatch = useMemo(
    () =>
      invoice
        ? checkInvoiceMismatch(invoice)
        : { hasMismatch: false, findings: [], derived: {} },
    [invoice]
  );

  async function buildInvoicePdfBlob() {
    const source = document.getElementById("pdf-content");

    if (!source) {
      throw new Error("Invoice preview is unavailable for PDF generation.");
    }

    const element = source.cloneNode(true);

    return await html2pdf()
      .set({
        margin: 0.4,
        filename: `${invoice.invoiceNumber}.pdf`,
        image: { type: "jpeg", quality: 0.98 },
        html2canvas: { scale: 2, useCORS: true },
        jsPDF: { unit: "in", format: "a4", orientation: "portrait" },
      })
      .from(element)
      .outputPdf("blob");
  }

  function buildPdfPath() {
    const safeInvoice = (invoice.invoiceNumber || "invoice")
      .replace(/[^a-zA-Z0-9-_]/g, "-")
      .replace(/-+/g, "-");
    const safePo = (invoice.poNumber || "po")
      .replace(/[^a-zA-Z0-9-_]/g, "-")
      .replace(/-+/g, "-");

    return `${safeInvoice}-${safePo}-${Date.now()}.pdf`;
  }

  async function uploadInvoicePdf() {
    const pdfBlob = await buildInvoicePdfBlob();
    const pdfPath = buildPdfPath();

    const { error: uploadError } = await supabase.storage
      .from("invoices")
      .upload(pdfPath, pdfBlob, {
        contentType: "application/pdf",
        upsert: false,
      });

    if (uploadError) {
      throw uploadError;
    }

    const {
      data: { publicUrl },
    } = supabase.storage.from("invoices").getPublicUrl(pdfPath);

    if (!publicUrl) {
      throw new Error("Unable to create public PDF URL.");
    }

    return publicUrl;
  }

  async function handleSave() {
    if (!invoice) return;

    setSaving(true);
    setMsg("");

    try {
      const publicUrl = await uploadInvoicePdf();
      const reviewedInvoice = {
        ...invoice,
        pdfUrl: publicUrl,
      };
      const { error } = await saveReviewedInvoice(reviewedInvoice);

      if (error) {
        setMsg(error.message);
        return;
      }

      sessionStorage.removeItem("invoice-review-data");
      setMsg("Invoice PDF uploaded and rows saved successfully.");
    } catch (error) {
      setMsg(error.message || "Failed to save invoice.");
    } finally {
      setSaving(false);
    }
  }

  async function persistReviewedInvoice() {
    const publicUrl = await uploadInvoicePdf();
    const reviewedInvoice = {
      ...invoice,
      pdfUrl: publicUrl,
    };
    const { error } = await saveReviewedInvoice(reviewedInvoice);

    if (error) {
      throw error;
    }

    sessionStorage.removeItem("invoice-review-data");
  }

  async function handlePDF() {
    if (!invoice) return;

    setPdfGenerating(true);
    setMsg("");

    try {
      const source = document.getElementById("pdf-content");

      if (!source) {
        throw new Error("Invoice preview is unavailable for PDF generation.");
      }

      await html2pdf()
        .set({
          margin: 0.4,
          filename: `${invoice.invoiceNumber}.pdf`,
          image: { type: "jpeg", quality: 0.98 },
          html2canvas: { scale: 2, useCORS: true },
          jsPDF: { unit: "in", format: "a4", orientation: "portrait" },
        })
        .from(source.cloneNode(true))
        .save();

      await persistReviewedInvoice();
      setMsg("Invoice PDF generated, uploaded, and rows saved successfully.");
    } catch (error) {
      setMsg(error.message || "Failed to generate PDF.");
    } finally {
      setPdfGenerating(false);
    }
  }

  if (!invoice) {
    return (
      <div className="page-shell app">
        <Navbar />
        <div className="empty-state">
          <h2>No Invoice Found</h2>
          <button onClick={() => navigate("/invoice")}>Go Back</button>
        </div>
      </div>
    );
  }

  return (
    <div className="page-shell app">
      <Navbar />

      <main className="review-page">

        {/* MAIN INVOICE */}
        <section className="invoice-card" id="pdf-content">

          {/* HEADER */}
          <div className="invoice-header">
            <div>
              <h2>Invoice</h2>
              <p>{invoice.invoiceNumber || "N/A"}</p>
            </div>

            <div className="invoice-parties">
              <p><strong>Supplier ID:</strong> {invoice.supplierId || invoice.supplier_id || "N/A"}</p>
              <p><strong>Supplier:</strong> {invoice.supplierName || "N/A"}</p>
              <p><strong>Buyer:</strong> {invoice.buyerName || "N/A"}</p>
              <p className="po-number"><strong>PO Number:</strong> {invoice.poNumber || "N/A"}</p>
            </div>
          </div>

          {/* ITEMS TABLE */}
          <table className="invoice-table">
            <thead>
              <tr>
                <th>Item Code</th>
                <th>Qty</th>
                <th>Price</th>
                <th>Total</th>
              </tr>
            </thead>

            <tbody>
              {invoice.items.map((item, i) => (
                <tr key={i}>
                  <td>{item.name || "-"}</td>
                  <td>{item.quantity}</td>
                  <td>{formatCurrency(item.price)}</td>
                  <td>{formatCurrency(item.total)}</td>
                </tr>
              ))}
            </tbody>
          </table>

          {/* TOTALS */}
          <div className="invoice-totals">
            <div>
              <span>Subtotal</span>
              <strong>{formatCurrency(invoice.subtotal)}</strong>
            </div>
            <div>
              <span>CGST</span>
              <strong>{formatCurrency(invoice.cgst)}</strong>
            </div>
            <div>
              <span>SGST</span>
              <strong>{formatCurrency(invoice.sgst)}</strong>
            </div>

            <div className="grand-total">
              <span>Total</span>
              <strong
                className={
                  mismatch.hasMismatch ? "highlight-error" : ""
                }
              >
                {formatCurrency(invoice.total)}
              </strong>
            </div>
          </div>

          {/* SUMMARY */}
          <div className="invoice-summary">
            <strong>AI Summary</strong>
            <p>{invoice.summary || "No summary available"}</p>
          </div>

        </section>

        {/* SIDE PANEL */}
        <aside className="review-sidebar refined">

          <h3>Validation</h3>

          {/* SUMMARY */}
          <div className="summary-box refined-summary">
            <div>
              <span>PO Number</span>
              <strong>{invoice.poNumber || "N/A"}</strong>
            </div>
            <div>
              <span>Items Total</span>
              <strong>{formatCurrency(mismatch.derived.itemsTotal)}</strong>
            </div>

            <div>
              <span>Expected Total</span>
              <strong>{formatCurrency(mismatch.derived.expectedTotal)}</strong>
            </div>

            <div>
              <span>Invoice Total</span>
              <strong
                className={
                  mismatch.hasMismatch ? "text-error" : "text-success"
                }
              >
                {formatCurrency(invoice.total)}
              </strong>
            </div>
          </div>

          {/* ALERT */}
          <div className={mismatch.hasMismatch ? "alert error" : "alert success"}>
            {mismatch.hasMismatch
              ? "Data inconsistency detected"
              : "Invoice data is consistent"}
          </div>

          {/* FINDINGS */}
          {mismatch.findings.map((f, i) => (
            <div key={i} className="finding-block">
              <strong>{f.message}</strong>
              {f.detail && (
                <p className="finding-detail">{f.detail}</p>
              )}
            </div>
          ))}

          {/* ACTIONS */}
          <div className="actions">
            <button onClick={handlePDF} className="button" disabled={pdfGenerating}>
              {pdfGenerating ? "Generating PDF..." : "Generate PDF"}
            </button>

            <button
              onClick={handleSave}
              disabled={saving || pdfGenerating || mismatch.hasMismatch}
              className="button primary"
            >
              {saving ? "Saving..." : "Save"}
            </button>
          </div>

          {msg && <p className="message">{msg}</p>}
        </aside>

      </main>
    </div>
  );
}
