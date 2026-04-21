import { Link } from "react-router-dom";
import Navbar from "../components/Navbar";

const moduleCards = [
  {
    title: "Supplier Onboarding",
    route: "/onboarding",
    eyebrow: "Step 1",
    copy:
      "Capture GST or PAN details, run the AI document check, and move clean supplier records into the approval queue.",
    status: "Document intake",
    metric: "AI check",
  },
  {
    title: "Invoice Form",
    route: "/invoice",
    eyebrow: "Step 2",
    copy:
      "Prepare structured invoice data with line items, GST values, calculated totals, and a JSON-ready payload.",
    status: "JSON ready",
    metric: "Tax totals",
  },
  {
    title: "Invoice Review",
    route: "/review",
    eyebrow: "Step 3",
    copy:
      "Inspect AI summaries, review mismatch detection, generate a PDF, and submit the invoice record to Supabase.",
    status: "Review gate",
    metric: "PDF export",
  },
  {
    title: "Admin Dashboard",
    route: "/admin",
    eyebrow: "Step 4",
    copy:
      "Track pending suppliers and make approval or rejection decisions from a clean operations desk.",
    status: "Decision desk",
    metric: "Approvals",
  },
];

const coverage = [
  "Supplier identity validation",
  "AI document screening",
  "Invoice line-item capture",
  "Automatic GST and total calculation",
  "AI invoice enrichment",
  "Mismatch detection",
  "Reviewed invoice storage",
  "PDF generation",
  "Admin approval workflow",
];

const lanes = [
  { label: "Supplier", value: "Intake", tone: "cool" },
  { label: "Invoice", value: "Structure", tone: "warm" },
  { label: "AI", value: "Validate", tone: "lime" },
  { label: "Admin", value: "Approve", tone: "ink" },
];

export default function ControlTower() {
  return (
    <div className="page-shell app">
      <Navbar />

      <main className="page-layout page-layout--wide">
        <section className="control-hero">
          <div className="control-hero__content">
            <p className="section-kicker">End To End Supply Chain</p>
            <h2 className="control-hero__title">
              Supplier to invoice to approval, managed from one premium control tower.
            </h2>
            <p className="control-hero__copy">
              We are taking care of the complete operational chain: supplier verification,
              invoice creation, AI-assisted review, mismatch checks, PDF output, Supabase
              storage, and admin decisions.
            </p>
            <div className="control-hero__actions">
              <Link className="button button--pill" to="/onboarding">
                Start Supplier Flow
              </Link>
              <Link className="button button--secondary button--pill" to="/invoice">
                Create Invoice
              </Link>
            </div>
          </div>

          <div className="control-hero__visual" aria-label="Supply chain workflow map">
            <div className="flow-map">
              {lanes.map((lane) => (
                <div className={`flow-node flow-node--${lane.tone}`} key={lane.label}>
                  <span>{lane.label}</span>
                  <strong>{lane.value}</strong>
                </div>
              ))}
            </div>
            <div className="signal-board">
              <div>
                <span className="metric-card__label">Active Flows</span>
                <strong>4</strong>
              </div>
              <div>
                <span className="metric-card__label">Coverage</span>
                <strong>9 Controls</strong>
              </div>
              <div>
                <span className="metric-card__label">Outputs</span>
                <strong>DB + PDF</strong>
              </div>
            </div>
          </div>
        </section>

        <section className="coverage-band">
          <div>
            <p className="section-kicker">What We Handle</p>
            <h3 className="section-title">Complete supply-chain coverage</h3>
          </div>
          <div className="coverage-grid">
            {coverage.map((item) => (
              <span className="coverage-chip" key={item}>
                {item}
              </span>
            ))}
          </div>
        </section>

        <section className="module-grid">
          {moduleCards.map((card) => (
            <article className="module-card" key={card.route}>
              <div className="module-card__top">
                <div>
                  <p className="section-kicker">{card.eyebrow}</p>
                  <h3 className="section-title">{card.title}</h3>
                </div>
                <span className="status-pill">{card.status}</span>
              </div>

              <p className="hero-copy">{card.copy}</p>

              <div className="module-card__meta">
                <span>{card.metric}</span>
                <strong>{card.eyebrow}</strong>
              </div>

              <Link className="button module-card__cta" to={card.route}>
                Open {card.title}
              </Link>
            </article>
          ))}
        </section>
      </main>
    </div>
  );
}

