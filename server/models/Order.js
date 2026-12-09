const mongoose = require("mongoose");

const orderItemSchema = new mongoose.Schema(
  {
    name: { type: String, trim: true, required: true },
    qty: { type: Number, default: 1, min: 1 },
    price: { type: Number, default: 0, min: 0 },
  },
  { _id: false }
);

const orderSchema = new mongoose.Schema(
  {
    // Admin enters this manually or via Auto-Generate
    orderId: {
      type: String,
      required: true,
      unique: true,
      trim: true,
    },

    // Verification code (manual or Auto-Generate)
    verificationCode: {
      type: String,
      required: true,
      trim: true,
    },

    customerName: { type: String, trim: true },
    contact: { type: String, trim: true },
    address: { type: String, trim: true },
    city: { type: String, trim: true },
    zipCode: { type: String, trim: true },
    location: { type: String, trim: true },

    totalAmount: { type: Number, default: 0 },
    subtotal: { type: Number, default: 0 },
    discountAmount: { type: Number, default: 0 },
    walletUsed: { type: Number, default: 0 },
    gstAmount: { type: Number, default: 0 },
    couponCode: { type: String, trim: true, uppercase: true, default: "" },
    otpRegeneratedAt: { type: Date },

    paymentMethod: {
      type: String,
      enum: ["COD", "ONLINE", "ONLINE-RazorPay", "B2B_CREDIT"],
      default: "COD",
    },

    clinicAccount: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "ClinicAccount",
      default: null,
    },

    paymentId: {
      type: String,
      trim: true,
    },

    paymentStatus: {
      type: String,
      enum: ["Pending", "Paid"],
      default: "Pending",
    },

    orderStatus: {
      type: String,
      enum: [
        "Requested",
        "Pending",
        "Assigned",
        "Out for Delivery",
        "Delivered",
        "Failed Attempt",
        "Cancelled",
      ],
      default: "Pending",
    },

    requestedSource: {
      type: String,
      enum: ["admin", "public"],
      default: "admin",
    },

    attemptCount: {
      type: Number,
      default: 0,
      min: 0,
    },

    maxAttempts: {
      type: Number,
      default: 3,
      min: 1,
    },

    rescheduledSlot: {
      type: String,
      trim: true,
      default: "",
    },

    rescheduledAt: {
      type: Date,
    },

    assignedDeliveryBoy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
    },

    assignedAt: {
      type: Date,
    },

    deliveredAt: {
      type: Date,
    },

    failureReason: {
      type: String,
      trim: true,
    },

    cancelledReason: {
      type: String,
      trim: true,
    },

    // Proof of Delivery (compressed data URL or image URL) & digital signature
    proofImageUrl: {
      type: String,
    },

    signatureData: {
      type: String,
    },

    // Medical Store / Pharmacy order metadata
    priority: {
      type: String,
      enum: ["Normal", "Urgent"],
      default: "Normal",
    },

    requiresColdChain: {
      type: Boolean,
      default: false,
    },

    dispatchTempC: {
      type: Number,
      default: null,
    },

    deliveryTempC: {
      type: Number,
      default: null,
    },

    tempExcursion: {
      type: Boolean,
      default: false,
    },

    requiresPrescription: {
      type: Boolean,
      default: false,
    },

    prescriptionRef: {
      type: String,
      trim: true,
      default: "",
    },

    rxImageUrl: {
      type: String,
      default: "",
    },

    rxApproved: {
      type: Boolean,
      default: null,
    },

    rxReviewedBy: {
      type: String,
      trim: true,
      default: "",
    },

    rxReviewedAt: {
      type: Date,
      default: null,
    },

    deliverySlot: {
      type: String,
      enum: [
        "Anytime",
        "Morning (8AM-12PM)",
        "Afternoon (12PM-4PM)",
        "Evening (4PM-8PM)",
        "Night Emergency (8PM-11PM)",
      ],
      default: "Anytime",
    },

    branchCode: {
      type: String,
      trim: true,
      uppercase: true,
      default: "MAIN",
    },

    scheduledFor: {
      type: Date,
      default: null,
    },

    dropMode: {
      type: String,
      enum: ["Hand-to-Recipient", "Security Gate", "Pharmacy Reception", "Left at Door"],
      default: "Hand-to-Recipient",
    },

    deliveryGeo: {
      lat: { type: Number, default: null },
      lng: { type: Number, default: null },
      accuracyM: { type: Number, default: null },
      capturedAt: { type: Date, default: null },
    },

    substitution: {
      status: {
        type: String,
        enum: ["None", "Proposed", "Approved", "Declined"],
        default: "None",
      },
      originalItem: { type: String, trim: true, default: "" },
      proposedItem: { type: String, trim: true, default: "" },
      priceDiff: { type: Number, default: 0 },
      note: { type: String, trim: true, default: "" },
      updatedAt: { type: Date, default: null },
    },

    complianceChecks: {
      rxVerified: { type: Boolean, default: false },
      coldChainIntact: { type: Boolean, default: false },
      checkedAt: { type: Date },
    },

    promisedBy: {
      type: Date,
    },

    sealNumber: {
      type: String,
      trim: true,
      uppercase: true,
      default: "",
    },

    sealedBy: {
      type: String,
      trim: true,
      default: "",
    },

    sealedAt: {
      type: Date,
      default: null,
    },

    sealVerifiedAtDelivery: {
      type: Boolean,
      default: false,
    },

    slaCompensated: {
      type: Boolean,
      default: false,
    },

    rtoReturnedAt: {
      type: Date,
      default: null,
    },

    rtoClerkName: {
      type: String,
      trim: true,
      default: "",
    },

    customerRating: {
      score: { type: Number, min: 1, max: 5 },
      feedback: { type: String, trim: true },
      ratedAt: { type: Date },
      followUpNote: { type: String, trim: true, default: "" },
      followedUpBy: { type: String, trim: true, default: "" },
      followedUpAt: { type: Date, default: null },
    },

    notes: {
      type: [
        new mongoose.Schema(
          {
            message: { type: String, trim: true, required: true },
            authorName: { type: String, trim: true, default: "Staff" },
            authorRole: { type: String, trim: true, default: "admin" },
            createdAt: { type: Date, default: Date.now },
          },
          { _id: false }
        ),
      ],
      default: [],
    },

    callbackRequested: {
      requested: { type: Boolean, default: false },
      preferredTime: { type: String, trim: true, default: "" },
      note: { type: String, trim: true, default: "" },
      resolved: { type: Boolean, default: false },
      requestedAt: { type: Date },
    },

    timeline: {
      type: [
        new mongoose.Schema(
          {
            status: { type: String, required: true },
            note: { type: String, trim: true, default: "" },
            actorName: { type: String, trim: true, default: "System" },
            actorRole: { type: String, trim: true, default: "system" },
            timestamp: { type: Date, default: Date.now },
          },
          { _id: false }
        ),
      ],
      default: [],
    },

    items: {
      type: [orderItemSchema],
      default: [],
    },

    clinicalUrgency: {
      type: String,
      enum: ["Routine", "Post-Surgery", "ICU / Emergency", "Maternity / Pediatric"],
      default: "Routine",
    },

    urgencyNotes: {
      type: String,
      trim: true,
      default: "",
    },

    splitPayment: {
      cashAmount: { type: Number, default: 0, min: 0 },
      upiAmount: { type: Number, default: 0, min: 0 },
      upiRef: { type: String, trim: true, default: "" },
    },

    contactOutcome: {
      status: { type: String, trim: true, default: "" },
      note: { type: String, trim: true, default: "" },
      timestamp: { type: Date, default: null },
    },
  },
  { timestamps: true }
);

module.exports = mongoose.model("Order", orderSchema);
