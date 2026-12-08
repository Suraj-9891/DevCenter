const CustomerWallet = require("../models/CustomerWallet");

const normalizeContact = (val) => (val || "").toString().replace(/\D/g, "").slice(-10) || (val || "").toString().trim();

async function adjustWalletInternal({ contact, customerName = "", type, amount, reason = "", orderId = "", actorName = "Admin" }) {
  const key = normalizeContact(contact);
  if (!key) throw new Error("Customer contact number is required");
  const amt = Math.max(0, Number(amount) || 0);
  if (amt <= 0) throw new Error("Wallet adjustment amount must be > 0");

  let wallet = await CustomerWallet.findOne({ contact: key });
  if (!wallet) {
    wallet = new CustomerWallet({ contact: key, customerName: customerName.trim(), balance: 0, transactions: [] });
  }
  if (customerName?.trim() && !wallet.customerName) {
    wallet.customerName = customerName.trim();
  }

  if (type === "Debit") {
    if (wallet.balance < amt) {
      throw new Error(`Insufficient wallet balance (Available: ₹${wallet.balance})`);
    }
    wallet.balance = Math.round((wallet.balance - amt) * 100) / 100;
  } else {
    wallet.balance = Math.round((wallet.balance + amt) * 100) / 100;
  }

  wallet.transactions.unshift({
    type: type === "Debit" ? "Debit" : "Credit",
    amount: amt,
    reason: reason.trim(),
    orderId: orderId.trim(),
    actorName,
  });

  await wallet.save();
  return wallet;
}

exports.normalizeContact = normalizeContact;
exports.adjustWalletInternal = adjustWalletInternal;

exports.getAllWallets = async (req, res) => {
  try {
    const wallets = await CustomerWallet.find().sort({ updatedAt: -1 });
    res.json(wallets);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

exports.getWalletByContact = async (req, res) => {
  try {
    const key = normalizeContact(req.params.contact);
    if (!key) return res.json({ contact: "", balance: 0, transactions: [] });
    const wallet = await CustomerWallet.findOne({ contact: key });
    if (!wallet) return res.json({ contact: key, balance: 0, transactions: [] });
    res.json(wallet);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

exports.adjustWallet = async (req, res) => {
  try {
    const { contact, customerName, type, amount, reason, orderId } = req.body;
    const wallet = await adjustWalletInternal({
      contact,
      customerName,
      type: type === "Debit" ? "Debit" : "Credit",
      amount,
      reason: reason || "Admin Wallet Adjustment",
      orderId: orderId || "",
      actorName: req.user?.name || "Admin",
    });
    res.json(wallet);
  } catch (err) {
    res.status(400).json({ message: err.message });
  }
};
