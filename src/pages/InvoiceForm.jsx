import { useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import Navbar from "../components/Navbar";
import { processInvoiceWithGemini } from "../services/geminiService";
import { getInvoiceSuppliers } from "../services/supplierService";
import {
  calculateInvoiceValues,
  createEmptyInvoiceItem,
  validateInvoiceInput,
} from "../utils/validateInvoice";

const initialForm = {
  invoiceNumber: "",
  supplierName: "",
  supplierId: "",
  buyerName: "",
  poNumber: "",
  items: [createEmptyInvoiceItem()],
  cgst: 0,
  sgst: 0,
};

function formatCurrency(value) {
  return new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 2,
  }).format(Number(value) || 0);
}

export default function InvoiceForm() {
  const navigate = useNavigate();
  const [form, setForm] = useState(initialForm);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const [suppliers, setSuppliers] = useState([]);
  const [suppliersLoading, setSuppliersLoading] = useState(true);
  const [suppliersError, setSuppliersError] = useState("");

  const calculated = useMemo(() => calculateInvoiceValues(form), [form]);

  useEffect(() => {
    let ignore = false;

    async function loadSuppliers() {
      setSuppliersLoading(true);
      setSuppliersError("");

      const { data, error: supplierError } = await getInvoiceSuppliers();

      if (ignore) {
        return;
      }

      if (supplierError) {
        setSuppliers([]);
        setSuppliersError("Unable to load suppliers.");
      } else {
        setSuppliers(data || []);
      }

      setSuppliersLoading(false);
    }

    loadSuppliers();

    return () => {
      ignore = true;
    };
  }, []);

  function updateField(field, value) {
    setForm((prev) => ({ ...prev, [field]: value }));
  }

  function updateItem(index, field, value) {
    setForm((prev) => ({
      ...prev,
      items: prev.items.map((item, i) =>
        i === index ? { ...item, [field]: value } : item
      ),
    }));
  }

  function addItem() {
    setForm((prev) => ({
      ...prev,
      items: [...prev.items, createEmptyInvoiceItem()],
    }));
  }

  function removeItem(index) {
    setForm((prev) => ({
      ...prev,
      items:
        prev.items.length === 1
          ? prev.items
          : prev.items.filter((_, i) => i !== index),
    }));
  }

  async function handleSubmit(e) {
    e.preventDefault();
    setError("");

    const validation = validateInvoiceInput(form);
    if (!validation.valid) {
      setError(validation.message);
      return;
    }

    setLoading(true);

    try {
      const processed = await processInvoiceWithGemini(validation.data);

      sessionStorage.setItem(
        "invoice-review-data",
        JSON.stringify(processed)
      );

      navigate("/review", { state: { invoice: processed } });
    } catch (err) {
      console.error(err);
      setError("Processing failed. Try again.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="page-shell app">
      <Navbar />

      <main className="page-layout page-layout--wide">

        {/* HEADER */}
        <section className="hero-panel clean-hero">
          <h2 className="hero-title">Create Invoice</h2>
          <p className="hero-copy">
            Enter supplier invoice details. Values are calculated instantly and validated before processing.
          </p>

          <div className="hero-metrics minimal">
            <div>
              <span>Subtotal</span>
              <strong>{formatCurrency(calculated.subtotal)}</strong>
            </div>
            <div>
              <span>GST</span>
              <strong>{formatCurrency(calculated.cgst + calculated.sgst)}</strong>
            </div>
            <div>
              <span>Total</span>
              <strong>{formatCurrency(calculated.total)}</strong>
            </div>
          </div>
        </section>

        <div className="invoice-studio refined">

          {/* FORM */}
          <form className="studio-card refined-card" onSubmit={handleSubmit}>

            {/* BASIC DETAILS */}
            <div className="section-block">
              <h3>Basic Details</h3>

              <div className="form-grid refined-grid">
                <input
                  className="input refined-input"
                  placeholder="Supplier Name"
                  value={form.supplierName}
                  readOnly
                />

                <select
                  className="input refined-input"
                  value={form.supplierId}
                  onChange={(e) =>
                    setForm((prev) => {
                      const selectedSupplier = suppliers.find(
                        (supplier) => String(supplier.id) === e.target.value
                      );

                      return {
                        ...prev,
                        supplierId: e.target.value,
                        supplierName: selectedSupplier?.full_name || "",
                      };
                    })
                  }
                  disabled={suppliersLoading || suppliers.length === 0}
                >
                  <option value="">
                    {suppliersLoading
                      ? "Loading suppliers..."
                      : suppliers.length === 0
                        ? "No suppliers available"
                        : "Select Supplier"}
                  </option>
                  {suppliers.map((supplier) => (
                    <option key={supplier.id} value={supplier.id}>
                      {supplier.full_name}
                    </option>
                  ))}
                </select>

                <input
                  className="input refined-input"
                  placeholder="Invoice Number"
                  value={form.invoiceNumber}
                  onChange={(e) =>
                    updateField("invoiceNumber", e.target.value)
                  }
                />

                <input
                  className="input refined-input"
                  placeholder="Buyer Name"
                  value={form.buyerName}
                  onChange={(e) =>
                    updateField("buyerName", e.target.value)
                  }
                />

                <input
                  className="input refined-input"
                  placeholder="PO Number"
                  value={form.poNumber}
                  onChange={(e) =>
                    updateField("poNumber", e.target.value)
                  }
                />
              </div>
            </div>

            {/* ITEMS */}
            <div className="section-block">
              <div className="section-header">
                <h3>Line Items</h3>
                <button type="button" onClick={addItem} className="button-outline">
                  + Add Item
                </button>
              </div>

              {form.items.map((item, index) => (
                <div className="item-row" key={index}>

                  <input
                    className="input refined-input wide"
                    placeholder="Item Code"
                    value={item.name}
                    onChange={(e) =>
                      updateItem(index, "name", e.target.value)
                    }
                  />

                  <input
                    type="number"
                    className="input refined-input"
                    placeholder="Qty"
                    value={item.quantity}
                    onChange={(e) =>
                      updateItem(index, "quantity", e.target.value)
                    }
                  />

                  <input
                    type="number"
                    className="input refined-input"
                    placeholder="Price"
                    value={item.price}
                    onChange={(e) =>
                      updateItem(index, "price", e.target.value)
                    }
                  />

                  <div className="item-total">
                    {formatCurrency(
                      (Number(item.quantity) || 0) *
                        (Number(item.price) || 0)
                    )}
                  </div>

                  <button
                    type="button"
                    onClick={() => removeItem(index)}
                    disabled={form.items.length === 1}
                    className="remove-btn"
                  >
                    ✕
                  </button>
                </div>
              ))}
            </div>

            {/* TAX */}
            <div className="section-block">
              <h3>Tax</h3>

              <div className="form-grid two">
                <input
                  type="number"
                  className="input refined-input"
                  placeholder="CGST"
                  value={form.cgst}
                  onChange={(e) => updateField("cgst", e.target.value)}
                />

                <input
                  type="number"
                  className="input refined-input"
                  placeholder="SGST"
                  value={form.sgst}
                  onChange={(e) => updateField("sgst", e.target.value)}
                />
              </div>
            </div>

            {/* ERROR + SUBMIT */}
            <div className="submit-row">
              {suppliersError && <p className="error">{suppliersError}</p>}
              {error && <p className="error">{error}</p>}

              <button className="button primary" disabled={loading}>
                {loading ? "Processing..." : "Process Invoice"}
              </button>
            </div>
          </form>

          {/* SIDEBAR */}
          <aside className="studio-card refined-card preview">
            <h3>Summary</h3>

            <div className="summary">
              <div>
                <span>PO Number</span>
                <strong>{form.poNumber || "Pending"}</strong>
              </div>
              <div>
                <span>Subtotal</span>
                <strong>{formatCurrency(calculated.subtotal)}</strong>
              </div>
              <div>
                <span>CGST</span>
                <strong>{formatCurrency(calculated.cgst)}</strong>
              </div>
              <div>
                <span>SGST</span>
                <strong>{formatCurrency(calculated.sgst)}</strong>
              </div>
              <div className="total">
                <span>Total</span>
                <strong>{formatCurrency(calculated.total)}</strong>
              </div>
            </div>
          </aside>

        </div>
      </main>
    </div>
  );
}
