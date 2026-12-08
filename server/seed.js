const dotenv = require("dotenv");
const mongoose = require("mongoose");
const User = require("./models/User");

dotenv.config();

const seedUsers = [
  {
    name: "HubCenter Admin",
    email: "admin@devcenter.com",
    password: "DevCenter!@#9856",
    role: "admin",
  },
  {
    name: "Delivery Boy",
    email: "devboy@gmail.com",
    password: "DevBoy!@#4523",
    role: "delivery",
  },
];

async function runSeed() {
  try {
    if (!process.env.MONGO_URI) {
      throw new Error("MONGO_URI is not defined in server/.env");
    }

    await mongoose.connect(process.env.MONGO_URI);
    console.log("Connected to MongoDB for seeding...");

    for (const entry of seedUsers) {
      const normalizedEmail = entry.email.trim().toLowerCase();
      let user = await User.findOne({ email: normalizedEmail });

      if (user) {
        user.name = entry.name;
        user.password = entry.password;
        user.role = entry.role;
        await user.save();
        console.log(`Updated user: ${normalizedEmail} (${entry.role})`);
      } else {
        user = await User.create({
          ...entry,
          email: normalizedEmail,
        });
        console.log(`Created user: ${normalizedEmail} (${entry.role})`);
      }
    }

    console.log("Seed completed successfully.");
    process.exit(0);
  } catch (error) {
    console.error("Seed failed:", error.message);
    process.exit(1);
  }
}

runSeed();
