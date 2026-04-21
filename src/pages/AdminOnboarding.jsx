import { useEffect, useState } from "react";
import Navbar from "../components/Navbar";
import { getSuppliers, updateSupplierStatus } from "../services/supplierService";

export default function AdminOnboarding() {
  const [suppliers, setSuppliers] = useState([]);

  useEffect(() => {
    let ignore = false;

    getSuppliers().then(({ data, error }) => {
      if (!ignore && !error) {
        setSuppliers(data || []);
      }
    });

    return () => {
      ignore = true;
    };
  }, []);

  async function refreshSuppliers() {
    const { data, error } = await getSuppliers();
    if (!error) {
      setSuppliers(data || []);
    }
  }

  async function approve(id) {
    await updateSupplierStatus(id, "approved");
    refreshSuppliers();
  }

  async function reject(id) {
    await updateSupplierStatus(id, "rejected");
    refreshSuppliers();
  }

  return (
    <div className="page-shell app">
      <Navbar />

      <main className="page-layout">
        <section className="studio-card studio-card--main">
          <div className="section-heading-row">
            <div>
              <p className="section-kicker">Supplier Queue</p>
              <h3 className="section-title">Admin Dashboard</h3>
            </div>
            <span className="status-pill">Live from Supabase</span>
          </div>

          <div className="divider" />

          {suppliers.length === 0 ? (
            <p className="empty-state-copy">No suppliers found.</p>
          ) : (
            <div className="line-items">
              {suppliers.map((supplier) => (
                <div className="list-card" key={supplier.id}>
                  <div className="section-heading-row">
                    <div>
                      <h3 className="section-title">
                        {supplier.suppliers?.full_name || "Unnamed Supplier"}
                      </h3>
                      <p className="form-subtle">
                        {supplier.document_type || "N/A"} • {supplier.document_number || "N/A"}
                      </p>
                    </div>
                    <span className="status-pill">{supplier.verification_status}</span>
                  </div>

                  <div className="review-meta-grid">
                    <div className="review-meta-card">
                      <span>Email</span>
                      <strong>{supplier.suppliers?.email || "N/A"}</strong>
                    </div>
                    <div className="review-meta-card">
                      <span>Phone</span>
                      <strong>{supplier.phone || "N/A"}</strong>
                    </div>
                    <div className="review-meta-card">
                      <span>Document</span>
                      <strong>{supplier.document_type || "N/A"}</strong>
                    </div>
                  </div>

                  {supplier.verification_status === "pending" ? (
                    <div className="submission-row admin-actions">
                      <button className="button button--pill" onClick={() => approve(supplier.id)}>
                        Approve
                      </button>
                      <button
                        className="button button--danger button--pill"
                        onClick={() => reject(supplier.id)}
                      >
                        Reject
                      </button>
                    </div>
                  ) : null}
                </div>
              ))}
            </div>
          )}
        </section>
      </main>
    </div>
  );
}

