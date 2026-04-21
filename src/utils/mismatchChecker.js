const toNumber = (value) => {
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : 0;
};

const roundToTwo = (value) =>
  Number(toNumber(value).toFixed(2));

export function checkInvoiceMismatch(invoice) {
  const findings = [];

  // 🔹 ITEM LEVEL VALIDATION
  let itemsTotal = 0;

  (invoice.items || []).forEach((item, index) => {
    const quantity = toNumber(item.quantity);
    const price = toNumber(item.price);
    const expectedItemTotal = roundToTwo(quantity * price);
    const actualItemTotal = roundToTwo(item.total);

    itemsTotal += expectedItemTotal;

    if (actualItemTotal !== expectedItemTotal) {
      findings.push({
        field: `item_${index}`,
        message: `Item ${index + 1} total mismatch`,
        detail: `Expected ₹${expectedItemTotal}, Found ₹${actualItemTotal}`,
      });
    }

    if (!item.name) {
      findings.push({
        field: `item_${index}`,
        message: `Item ${index + 1} missing name`,
      });
    }

    if (quantity <= 0) {
      findings.push({
        field: `item_${index}`,
        message: `Item ${index + 1} has invalid quantity`,
      });
    }
  });

  itemsTotal = roundToTwo(itemsTotal);

  // 🔹 INVOICE LEVEL
  const subtotal = roundToTwo(invoice.subtotal);
  const cgstAmount = roundToTwo(invoice.cgstAmount ?? invoice.cgst);
  const sgstAmount = roundToTwo(invoice.sgstAmount ?? invoice.sgst);
  const total = roundToTwo(invoice.total);

  const expectedTotal = roundToTwo(
    subtotal + cgstAmount + sgstAmount
  );

  // 🔹 SUBTOTAL CHECK
  if (itemsTotal !== subtotal) {
    findings.push({
      field: "subtotal",
      message: "Subtotal mismatch",
      detail: `Expected ₹${itemsTotal}, Found ₹${subtotal}`,
    });
  }

  // 🔹 TOTAL CHECK
  if (total !== expectedTotal) {
    findings.push({
      field: "total",
      message: "Total mismatch",
      detail: `Expected ₹${expectedTotal}, Found ₹${total}`,
    });
  }

  // 🔹 TAX VALIDATION (optional smart check)
  if (cgstAmount < 0 || sgstAmount < 0) {
    findings.push({
      field: "tax",
      message: "Invalid tax values",
    });
  }

  return {
    hasMismatch: findings.length > 0,
    findings,
    derived: {
      itemsTotal,
      cgstAmount,
      sgstAmount,
      expectedTotal,
    },
  };
}