const Razorpay = require("razorpay");

const getRazorpayClient = () => {
  if (!process.env.RAZORPAY_KEY_ID || !process.env.RAZORPAY_SECRET) {
    throw new Error("Razorpay keys are not configured on the server");
  }
  return new Razorpay({
    key_id: process.env.RAZORPAY_KEY_ID,
    key_secret: process.env.RAZORPAY_SECRET,
  });
};

// Create Order
exports.createOrder = async (req, res) => {
  const { amount, currency } = req.body;
  const numericAmount = Number(amount);

  if (!numericAmount || Number.isNaN(numericAmount) || numericAmount <= 0) {
    return res.status(400).json({ error: "A valid positive amount is required" });
  }

  try {
    const razorpay = getRazorpayClient();
    const options = {
      amount: Math.round(numericAmount * 100), // Convert to paisa
      currency: currency || "INR",
      receipt: `receipt_order_${Date.now()}_${Math.floor(Math.random() * 1000)}`,
    };

    const order = await razorpay.orders.create(options);
    res.json({
      ...order,
      keyId: process.env.RAZORPAY_KEY_ID,
    });
  } catch (error) {
    console.error("Razorpay order error:", error.message);
    res.status(500).json({ error: error.message || "Payment order creation failed" });
  }
};
