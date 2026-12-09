const escapeCsvCell = (value) => {
  const str = value === null || value === undefined ? "" : String(value);
  if (/[",\n\r]/.test(str)) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
};

export function exportOrdersToCsv(orders, filename = "hubcenter-orders.csv") {
  const headers = [
    "Order ID",
    "Customer Name",
    "Contact",
    "Address",
    "City",
    "Zip Code",
    "Location",
    "Amount",
    "Payment Method",
    "Payment Status",
    "Order Status",
    "Priority",
    "Clinical Urgency",
    "Cold Chain",
    "Prescription",
    "Seal Number",
    "Delivery Temp (C)",
    "Temp Excursion",
    "GST Amount",
    "Drop Mode",
    "Assigned Partner",
    "Created At",
  ];

  const rows = orders.map((o) => [
    o.orderId,
    o.customerName,
    o.contact,
    o.address,
    o.city,
    o.zipCode,
    o.location,
    o.totalAmount || 0,
    o.paymentMethod || "COD",
    o.paymentStatus || "Pending",
    o.orderStatus || "Pending",
    o.priority || "Normal",
    o.clinicalUrgency || "Normal",
    o.requiresColdChain ? "Yes" : "No",
    o.requiresPrescription ? "Yes" : "No",
    o.sealNumber || "",
    o.deliveryTemperatureC ?? "",
    o.tempExcursionFlagged ? "Yes" : "No",
    Number(o.gstAmount || 0).toFixed(2),
    o.dropMode || "Standard",
    o.assignedDeliveryBoy?.name || "Unassigned",
    o.createdAt ? new Date(o.createdAt).toLocaleString() : "",
  ]);

  const csvContent = [headers, ...rows]
    .map((row) => row.map(escapeCsvCell).join(","))
    .join("\n");

  const blob = new Blob([csvContent], { type: "text/csv;charset=utf-8;" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

export function downloadSampleOrdersCsv() {
  const sample = [
    "orderId,verificationCode,customerName,contact,address,city,zipCode,location,totalAmount,paymentMethod,priority,requiresColdChain,requiresPrescription",
    'MED-2001,458912,"CarePlus Pharmacy (Ravi Verma)",9820011223,"Shop 4, Medical Square",Mumbai,400001,Fort,1450,COD,Urgent,true,true',
    'MED-2002,772310,"SunShine Medico (Anita Rao)",9845099887,"22 Indiranagar 100ft Rd",Bengaluru,560038,Indiranagar,920,ONLINE,Normal,false,false',
  ].join("\n");

  const blob = new Blob([sample], { type: "text/csv;charset=utf-8;" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = "hubcenter-sample-orders.csv";
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

const parseCsvLine = (line) => {
  const cells = [];
  let current = "";
  let inQuotes = false;

  for (let i = 0; i < line.length; i++) {
    const ch = line[i];
    if (ch === '"') {
      if (inQuotes && line[i + 1] === '"') {
        current += '"';
        i++;
      } else {
        inQuotes = !inQuotes;
      }
    } else if (ch === "," && !inQuotes) {
      cells.push(current.trim());
      current = "";
    } else {
      current += ch;
    }
  }
  cells.push(current.trim());
  return cells;
};

export function parseOrdersCsv(csvText) {
  const lines = csvText
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter(Boolean);

  if (lines.length < 2) {
    return [];
  }

  const headers = parseCsvLine(lines[0]).map((h) => h.toLowerCase());
  const idx = (name) => headers.indexOf(name.toLowerCase());

  const getVal = (cells, keys) => {
    for (const key of keys) {
      const i = idx(key);
      if (i !== -1 && cells[i] !== undefined) return cells[i];
    }
    return "";
  };

  const toBool = (val) =>
    ["true", "yes", "1", "y"].includes(String(val).trim().toLowerCase());

  return lines.slice(1).map((line) => {
    const cells = parseCsvLine(line);
    const rawMethod = getVal(cells, ["paymentmethod", "payment method", "payment"])
      .toUpperCase();
    const rawPriority = getVal(cells, ["priority"]).toLowerCase();

    return {
      orderId: getVal(cells, ["orderid", "order id", "id"]),
      verificationCode: getVal(cells, ["verificationcode", "verification code", "otp"]),
      customerName: getVal(cells, ["customername", "customer name", "customer"]),
      contact: getVal(cells, ["contact", "phone", "mobile"]),
      address: getVal(cells, ["address"]),
      city: getVal(cells, ["city"]),
      zipCode: getVal(cells, ["zipcode", "zip code", "pincode"]),
      location: getVal(cells, ["location", "area"]),
      totalAmount: Number(getVal(cells, ["totalamount", "total amount", "amount"])) || 0,
      paymentMethod: rawMethod.startsWith("ONLINE") ? "ONLINE" : "COD",
      priority: rawPriority === "urgent" ? "Urgent" : "Normal",
      requiresColdChain: toBool(getVal(cells, ["requirescoldchain", "cold chain", "coldchain"])),
      requiresPrescription: toBool(getVal(cells, ["requiresprescription", "prescription", "rx"])),
    };
  });
}
