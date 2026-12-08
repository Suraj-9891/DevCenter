const mongoose = require("mongoose");
const RiderLeave = require("../models/RiderLeave");
const Notification = require("../models/Notification");
const { recordAudit } = require("../middlewares/rateLimiter");

exports.createLeaveRequest = async (req, res) => {
  try {
    const { leaveType, fromDate, toDate, reason } = req.body;
    if (!fromDate || !toDate) {
      return res.status(400).json({ message: "From and To dates are required" });
    }
    const start = new Date(fromDate);
    const end = new Date(toDate);
    if (Number.isNaN(start.getTime()) || Number.isNaN(end.getTime()) || end < start) {
      return res.status(400).json({ message: "Provide valid From and To dates" });
    }

    const validTypes = ["Sick", "Casual", "Emergency", "Week-Off"];
    const leave = await RiderLeave.create({
      rider: req.user._id,
      riderName: req.user.name || "Delivery Partner",
      leaveType: validTypes.includes(leaveType) ? leaveType : "Casual",
      fromDate: start,
      toDate: end,
      reason: (reason || "").toString().trim(),
      status: "Pending",
    });

    await Notification.create({
      recipientRole: "admin",
      title: `Leave Request: ${leave.riderName}`,
      message: `${leave.leaveType} (${start.toISOString().slice(0, 10)} → ${end.toISOString().slice(0, 10)})`,
      link: "/admin/leaves",
    });

    res.status(201).json(leave);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

exports.getMyLeaves = async (req, res) => {
  try {
    const leaves = await RiderLeave.find({ rider: req.user._id }).sort({ createdAt: -1 });
    res.json(leaves);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

exports.getAllLeaves = async (req, res) => {
  try {
    const leaves = await RiderLeave.find()
      .populate("rider", "name email phone vehicleType serviceZone")
      .sort({ createdAt: -1 });
    res.json(leaves);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

exports.reviewLeave = async (req, res) => {
  try {
    if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
      return res.status(400).json({ message: "Invalid leave ID" });
    }
    const { status } = req.body;
    if (!["Approved", "Rejected"].includes(status)) {
      return res.status(400).json({ message: "Status must be Approved or Rejected" });
    }

    const leave = await RiderLeave.findById(req.params.id);
    if (!leave) return res.status(404).json({ message: "Leave request not found" });

    leave.status = status;
    leave.reviewedBy = req.user?.name || "Admin";
    leave.reviewedAt = new Date();
    await leave.save();

    await Notification.create({
      recipientUser: leave.rider,
      recipientRole: "delivery",
      title: `Leave ${status}`,
      message: `Your ${leave.leaveType} leave request was ${status.toLowerCase()} by ${leave.reviewedBy}`,
      link: "/delivery",
    });
    await recordAudit({
      action: `LEAVE_${status.toUpperCase()}`,
      req,
      target: leave.riderName,
      details: `${leave.leaveType}: ${leave.fromDate.toISOString().slice(0, 10)}`,
    });

    res.json(leave);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};
