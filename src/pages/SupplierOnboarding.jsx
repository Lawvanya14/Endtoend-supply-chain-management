import { useState } from "react";
import Navbar from "../components/Navbar";
import { addSupplier, createSupplier } from "../services/supplierService";
import { validateSupplier } from "../utils/validateInvoice";
import { validateDocument } from "../utils/aiValidation";

export default function SupplierOnboarding() {
  const [form, setForm] = useState({
    full_name: "",
    company_name: "",
    email: "",
    document_type: "",
    document_number: "",
  });
  const [message, setMessage] = useState("");
  const [loading, setLoading] = useState(false);

  async function handleSubmit(event) {
    event.preventDefault();

    const error = validateSupplier(form);
    if (error) {
      setMessage(error);
      return;
    }

    setLoading(true);
    setMessage("Checking document with AI...");

    let aiWarning = false;

    try {
      const aiResult = await validateDocument(form);

      if (aiResult === "INVALID") {
        setMessage("Invalid document. Please check.");
        setLoading(false);
        return;
      }

      if (aiResult === "ERROR") {
        aiWarning = true;
      }
    } catch {
      aiWarning = true;
    }

    const { data: supplier, error: supplierError } = await createSupplier({
      full_name: form.full_name.trim(),
      company_name: form.company_name.trim(),
      email: form.email.trim() || null,
    });

    if (supplierError) {
      setMessage(supplierError.message);
      setLoading(false);
      return;
    }

    const { error: dbError } = await addSupplier({
      document_type: form.document_type,
      document_number: form.document_number,
      supplier_id: supplier.id,
      verification_status: "pending",
    });

    if (dbError) {
      setMessage(dbError.message);
    } else {
      setMessage(aiWarning ? "Submitted (AI skipped)" : "Submitted successfully");
      setForm({
        full_name: "",
        company_name: "",
        email: "",
        document_type: "",
        document_number: "",
      });
    }

    setLoading(false);
  }

  return (
    <div className="page-shell app">
      <Navbar />

      <main className="page-layout">
        <section className="supplier-premium">
          <div className="supplier-premium__intro">
            <p className="section-kicker">Supplier Intake</p>
            <h2 className="showcase-title">Premium supplier onboarding</h2>
            <p className="supplier-premium__copy">
              Validate GST or PAN details, screen the document with AI, and move
              approved supplier records into the admin workflow.
            </p>

            <div className="supplier-pipeline">
              <div>
                <span>01</span>
                <strong>Document capture</strong>
              </div>
              <div>
                <span>02</span>
                <strong>AI validation</strong>
              </div>
              <div>
                <span>03</span>
                <strong>Approval queue</strong>
              </div>
            </div>
          </div>

          <section className="showcase-card showcase-card--single supplier-premium__form">
            <p className="section-kicker">Verification Desk</p>
            <h3 className="section-title">Enter supplier credentials</h3>

            <form className="simple-stack" onSubmit={handleSubmit}>
              <input
                className="input input--hero"
                placeholder="Full Name"
                value={form.full_name}
                onChange={(event) =>
                  setForm((current) => ({
                    ...current,
                    full_name: event.target.value,
                  }))
                }
              />

              <input
                className="input input--hero"
                placeholder="Company Name"
                value={form.company_name}
                onChange={(event) =>
                  setForm((current) => ({
                    ...current,
                    company_name: event.target.value,
                  }))
                }
              />

              <input
                className="input input--hero"
                placeholder="Email"
                value={form.email}
                onChange={(event) =>
                  setForm((current) => ({
                    ...current,
                    email: event.target.value,
                  }))
                }
              />

              <input
                className="input input--hero"
                placeholder="Document Type (GST / PAN)"
                value={form.document_type}
                onChange={(event) =>
                  setForm((current) => ({
                    ...current,
                    document_type: event.target.value.toUpperCase(),
                  }))
                }
              />

              <input
                className="input input--hero"
                placeholder="Document Number"
                value={form.document_number}
                onChange={(event) =>
                  setForm((current) => ({
                    ...current,
                    document_number: event.target.value.toUpperCase(),
                  }))
                }
              />

              <div className="simple-actions">
                <button className="button button--pill" disabled={loading} type="submit">
                  {loading ? "Processing..." : "Submit"}
                </button>
              </div>

              <p
                className={
                  message.toLowerCase().includes("invalid") ||
                  message.toLowerCase().includes("error")
                    ? "form-message form-message--error"
                    : "form-message"
                }
              >
                {message ||
                  "Submit GST or PAN details to validate and move the supplier into the approval flow."}
              </p>
            </form>
          </section>
        </section>
      </main>
    </div>
  );
}
