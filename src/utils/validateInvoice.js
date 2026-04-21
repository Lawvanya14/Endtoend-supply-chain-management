const toNumber = (value) => {
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : 0;
};

const roundToTwo = (value) => Number(toNumber(value).toFixed(2));

export function validateSupplier(data) {
  const gstRegex =
    /^[0-9]{2}[A-Z]{5}[0-9]{4}[A-Z]{1}[1-9A-Z]{1}Z[0-9A-Z]{1}$/;
  const panRegex = /^[A-Z]{5}[0-9]{4}[A-Z]{1}$/;

  const type = data.document_type?.trim();
  const number = data.document_number?.trim().toUpperCase();

  if (!type) return "Document type is required.";
  if (!number) return "Document number is required.";

  if (type === "GST" && !gstRegex.test(number)) {
    return "Invalid GST format.";
  }

  if (type === "PAN" && !panRegex.test(number)) {
    return "Invalid PAN format.";
  }

  return null;
}

export function createEmptyInvoiceItem() {
  return {
    name: "",
    quantity: 1,
    price: 0,
    total: 0,
  };
}

export function calculateInvoiceValues(invoice) {
  const items = (invoice.items || []).map((item) => {
    const quantity = toNumber(item.quantity);
    const price = roundToTwo(item.price);
    const total = roundToTwo(quantity * price);

    return {
      name: item.name?.trim() || "",
      quantity,
      price,
      total,
    };
  });

  const subtotal = roundToTwo(
    items.reduce((sum, item) => sum + item.total, 0)
  );

  const cgstPercent = roundToTwo(invoice.cgst);
  const sgstPercent = roundToTwo(invoice.sgst);

  const cgstAmount = roundToTwo((cgstPercent / 100) * subtotal);
  const sgstAmount = roundToTwo((sgstPercent / 100) * subtotal);

  const total = roundToTwo(subtotal + cgstAmount + sgstAmount);

  return {
    invoiceNumber: invoice.invoiceNumber?.trim() || "",
    supplierName: invoice.supplierName?.trim() || "",
    supplierId: invoice.supplierId?.toString().trim() || "",
    buyerName: invoice.buyerName?.trim() || "",
    poNumber: invoice.poNumber?.trim() || "", // ✅ NEW
    supplier_id: invoice.supplier_id || null, // ✅ FUTURE READY

    items,
    subtotal,
    cgstPercent,
    sgstPercent,
    cgstAmount,
    sgstAmount,
    cgst: cgstAmount,
    sgst: sgstAmount,
    total,
  };
}

export function validateInvoiceInput(invoice) {
  if (!invoice.invoiceNumber?.trim()) {
    return { valid: false, message: "Invoice number is required." };
  }

  if (!invoice.supplierName?.trim()) {
    return { valid: false, message: "Supplier name is required." };
  }

  if (!invoice.supplierId?.toString().trim()) {
    return { valid: false, message: "Supplier ID is required." };
  }

  if (!invoice.buyerName?.trim()) {
    return { valid: false, message: "Buyer name is required." };
  }

  // ✅ NEW: PO validation
  if (!invoice.poNumber?.trim()) {
    return { valid: false, message: "PO Number is required." };
  }

  if (!Array.isArray(invoice.items) || invoice.items.length === 0) {
    return { valid: false, message: "Add at least one invoice item." };
  }

  for (let i = 0; i < invoice.items.length; i++) {
    const item = invoice.items[i];

    if (!item.name?.trim()) {
      return {
        valid: false,
        message: `Item ${i + 1} must have an item code.`,
      };
    }

    if (toNumber(item.quantity) <= 0) {
      return {
        valid: false,
        message: `Item ${i + 1} quantity must be greater than 0.`,
      };
    }

    if (toNumber(item.price) < 0) {
      return {
        valid: false,
        message: `Item ${i + 1} price cannot be negative.`,
      };
    }
  }

  if (toNumber(invoice.cgst) < 0 || toNumber(invoice.sgst) < 0) {
    return { valid: false, message: "Tax values cannot be negative." };
  }

  return {
    valid: true,
    data: calculateInvoiceValues(invoice),
  };
}

/* 🔥 GEMINI VALIDATION UPGRADE */
export function validateGeminiOutput(output) {
  if (!output || typeof output !== "object" || Array.isArray(output)) {
    return { valid: false, message: "Gemini response must be an object." };
  }

  const requiredKeys = [
    "invoiceNumber",
    "supplierName",
    "supplierId",
    "buyerName",
    "poNumber", // ✅ NEW
    "items",
    "subtotal",
    "cgst",
    "sgst",
    "total",
    "summary",
  ];

  for (const key of requiredKeys) {
    if (!(key in output)) {
      return {
        valid: false,
        message: `Gemini response is missing ${key}.`,
      };
    }
  }

  if (
    typeof output.invoiceNumber !== "string" ||
    typeof output.supplierName !== "string" ||
    typeof output.supplierId !== "string" ||
    typeof output.buyerName !== "string" ||
    typeof output.poNumber !== "string" ||
    typeof output.summary !== "string" ||
    !Array.isArray(output.items)
  ) {
    return {
      valid: false,
      message: "Gemini response has invalid top-level fields.",
    };
  }

  if (!output.poNumber.trim()) {
    return {
      valid: false,
      message: "Gemini response must include a PO number.",
    };
  }

  for (let i = 0; i < output.items.length; i++) {
    const item = output.items[i];

    if (
      !item ||
      typeof item !== "object" ||
      Array.isArray(item) ||
      typeof item.name !== "string" ||
      typeof item.quantity !== "number" ||
      typeof item.price !== "number" ||
      typeof item.total !== "number"
    ) {
      return {
        valid: false,
        message: `Gemini item ${i + 1} structure is invalid.`,
      };
    }
  }

  if (
    typeof output.subtotal !== "number" ||
    typeof output.cgst !== "number" ||
    typeof output.sgst !== "number" ||
    typeof output.total !== "number"
  ) {
    return {
      valid: false,
      message: "Gemini totals must be numeric.",
    };
  }

  return { valid: true };
}
