const mongoose = require("mongoose");
const DeliveryZone = require("../models/DeliveryZone");
const HubSettings = require("../models/HubSettings");

const parseZipCodes = (raw) => {
  if (Array.isArray(raw)) {
    return [...new Set(raw.map((z) => z.toString().trim()).filter(Boolean))];
  }
  if (typeof raw === "string") {
    return [
      ...new Set(
        raw
          .split(/[\s,;]+/)
          .map((z) => z.trim())
          .filter(Boolean)
      ),
    ];
  }
  return [];
};

// GET all zones (Admin)
exports.getZones = async (req, res) => {
  try {
    const zones = await DeliveryZone.find().sort({ createdAt: -1 });
    res.json(zones);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

// GET check serviceability + fee lookup for a ZIP code
exports.checkZoneByZip = async (req, res) => {
  try {
    const zip = req.params.zipCode?.toString().trim();
    if (!zip) {
      return res.status(400).json({ message: "ZIP code is required" });
    }

    const [zone, settings] = await Promise.all([
      DeliveryZone.findOne({ isActive: true, zipCodes: zip }),
      HubSettings.findOne({ key: "default" }).select("surgeConfig").lean(),
    ]);

    const surgeConfig = settings?.surgeConfig?.enabled
      ? {
          enabled: true,
          label: settings.surgeConfig.label || "Weather / Peak Surge",
          fee: Math.max(0, Number(settings.surgeConfig.fee) || 0),
        }
      : { enabled: false, label: "", fee: 0 };

    if (!zone) {
      return res.json({
        serviceable: false,
        zipCode: zip,
        zone: null,
        surgeConfig,
      });
    }

    res.json({
      serviceable: true,
      zipCode: zip,
      zone: {
        _id: zone._id,
        name: zone.name,
        city: zone.city,
        baseFee: zone.baseFee,
        coldChainFee: zone.coldChainFee,
        urgentFee: zone.urgentFee,
        etaMinutes: zone.etaMinutes,
      },
      surgeConfig,
    });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

// POST create zone (Admin)
exports.createZone = async (req, res) => {
  try {
    const { name, city, zipCodes, baseFee, coldChainFee, urgentFee, etaMinutes, isActive } =
      req.body;

    if (!name?.trim() || !city?.trim()) {
      return res.status(400).json({ message: "Zone name and city are required" });
    }

    const zone = await DeliveryZone.create({
      name: name.trim(),
      city: city.trim(),
      zipCodes: parseZipCodes(zipCodes),
      baseFee: Math.max(0, Number(baseFee) || 0),
      coldChainFee: Math.max(0, Number(coldChainFee) || 0),
      urgentFee: Math.max(0, Number(urgentFee) || 0),
      etaMinutes: Math.max(10, Number(etaMinutes) || 90),
      isActive: isActive !== false,
    });

    res.status(201).json(zone);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

// PUT update zone (Admin)
exports.updateZone = async (req, res) => {
  try {
    if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
      return res.status(400).json({ message: "Invalid zone ID" });
    }

    const zone = await DeliveryZone.findById(req.params.id);
    if (!zone) {
      return res.status(404).json({ message: "Zone not found" });
    }

    if (req.body.name?.trim()) zone.name = req.body.name.trim();
    if (req.body.city?.trim()) zone.city = req.body.city.trim();
    if (req.body.zipCodes !== undefined) zone.zipCodes = parseZipCodes(req.body.zipCodes);
    if (req.body.baseFee !== undefined) zone.baseFee = Math.max(0, Number(req.body.baseFee) || 0);
    if (req.body.coldChainFee !== undefined) {
      zone.coldChainFee = Math.max(0, Number(req.body.coldChainFee) || 0);
    }
    if (req.body.urgentFee !== undefined) {
      zone.urgentFee = Math.max(0, Number(req.body.urgentFee) || 0);
    }
    if (req.body.etaMinutes !== undefined) {
      zone.etaMinutes = Math.max(10, Number(req.body.etaMinutes) || 90);
    }
    if (typeof req.body.isActive === "boolean") zone.isActive = req.body.isActive;

    const updated = await zone.save();
    res.json(updated);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

// DELETE zone (Admin)
exports.deleteZone = async (req, res) => {
  try {
    if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
      return res.status(400).json({ message: "Invalid zone ID" });
    }

    const deleted = await DeliveryZone.findByIdAndDelete(req.params.id);
    if (!deleted) {
      return res.status(404).json({ message: "Zone not found" });
    }

    res.json({ message: "Zone deleted" });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

// POST bulk import zones from CSV rows (Admin)
exports.bulkImportZones = async (req, res) => {
  try {
    const rows = Array.isArray(req.body?.zones) ? req.body.zones : [];
    if (rows.length === 0) {
      return res.status(400).json({ message: "No valid zone rows supplied for import" });
    }

    let upserted = 0;
    for (const row of rows.slice(0, 300)) {
      const zipCode = row?.zipCode?.toString().trim();
      if (!zipCode) continue;
      const zoneName = row.zoneName?.toString().trim() || `PIN ${zipCode}`;
      const city = row.city?.toString().trim() || "Local Hub";
      const existing = await DeliveryZone.findOne({ zipCodes: zipCode });
      if (existing) {
        existing.name = zoneName;
        existing.city = city;
        existing.baseFee = Math.max(0, Number(row.deliveryFee ?? row.baseFee) || 40);
        existing.coldChainFee = Math.max(0, Number(row.coldChainFee) || 25);
        existing.urgentFee = Math.max(0, Number(row.urgentFee) || 35);
        existing.etaMinutes = Math.max(10, Number(row.etaMinutes) || 90);
        existing.isActive = row.isActive !== false;
        await existing.save();
      } else {
        await DeliveryZone.create({
          name: zoneName,
          city,
          zipCodes: [zipCode],
          baseFee: Math.max(0, Number(row.deliveryFee ?? row.baseFee) || 40),
          coldChainFee: Math.max(0, Number(row.coldChainFee) || 25),
          urgentFee: Math.max(0, Number(row.urgentFee) || 35),
          etaMinutes: Math.max(10, Number(row.etaMinutes) || 90),
          isActive: row.isActive !== false,
        });
      }
      upserted += 1;
    }

    res.json({ message: `Imported/updated ${upserted} zone PIN code(s)`, count: upserted });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};
