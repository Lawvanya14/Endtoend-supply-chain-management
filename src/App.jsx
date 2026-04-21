import { BrowserRouter as Router, Route, Routes } from "react-router-dom";
import SupplierOnboarding from "./pages/SupplierOnboarding";
import InvoiceForm from "./pages/InvoiceForm";
import InvoiceReview from "./pages/InvoiceReview";
import AdminOnboarding from "./pages/AdminOnboarding";

import "./App.css"; 

function App() {
  return (
    <div className="app">
      <Router>
        <Routes>
          <Route path="/" element={<SupplierOnboarding />} />
          <Route path="/onboarding" element={<SupplierOnboarding />} />
          <Route path="/invoice" element={<InvoiceForm />} />
          <Route path="/review" element={<InvoiceReview />} />
          <Route path="/admin" element={<AdminOnboarding />} />
        </Routes>
      </Router>
    </div>
  );
}

export default App;