const dotenv = require("dotenv");
const mongoose = require("mongoose");
const Order = require("./models/Order");
const User = require("./models/User");
const DeliveryRecord = require("./models/DeliveryRecord");

dotenv.config();

const daysAgo = (days, hoursAgo = 1) => {
  const d = new Date();
  d.setDate(d.getDate() - days);
  d.setHours(d.getHours() - hoursAgo);
  return d;
};

const MEDICAL_ORDERS = [
  {
    orderId: "MED-1001",
    verificationCode: "248910",
    customerName: "Apollo Care Pharmacy (Rohan Sharma)",
    contact: "9820112233",
    address: "Shop 12, Health Plaza, Andheri West",
    city: "Mumbai",
    zipCode: "400053",
    location: "Andheri West",
    totalAmount: 1250,
    paymentMethod: "COD",
    paymentStatus: "Pending",
    orderStatus: "Pending",
    assignedToDeliveryBoy: false,
    createdDaysAgo: 0,
  },
  {
    orderId: "MED-1002",
    verificationCode: "359124",
    customerName: "MedPlus Wellness Store (Priya Nair)",
    contact: "9819223344",
    address: "45 MG Road, Indiranagar",
    city: "Bengaluru",
    zipCode: "560038",
    location: "Indiranagar",
    totalAmount: 890,
    paymentMethod: "ONLINE",
    paymentStatus: "Paid",
    orderStatus: "Pending",
    assignedToDeliveryBoy: false,
    createdDaysAgo: 0,
  },
  {
    orderId: "MED-1003",
    verificationCode: "517392",
    customerName: "LifeLine Medicals (Amit Verma)",
    contact: "9811334455",
    address: "Plot 8, Sector 18 Market",
    city: "Noida",
    zipCode: "201301",
    location: "Sector 18",
    totalAmount: 2480,
    paymentMethod: "COD",
    paymentStatus: "Pending",
    orderStatus: "Pending",
    assignedToDeliveryBoy: false,
    createdDaysAgo: 1,
  },
  {
    orderId: "MED-1004",
    verificationCode: "112233",
    customerName: "Sanjeevani Medico (Sneha Gupta)",
    contact: "9822445566",
    address: "14 FC Road, Shivajinagar",
    city: "Pune",
    zipCode: "411004",
    location: "Shivajinagar",
    totalAmount: 640,
    paymentMethod: "COD",
    paymentStatus: "Pending",
    orderStatus: "Assigned",
    assignedToDeliveryBoy: true,
    createdDaysAgo: 0,
  },
  {
    orderId: "MED-1005",
    verificationCode: "445566",
    customerName: "Wellness Forever Hub (Vikram Patel)",
    contact: "9898556677",
    address: "22 CG Road, Navrangpura",
    city: "Ahmedabad",
    zipCode: "380009",
    location: "Navrangpura",
    totalAmount: 1790,
    paymentMethod: "ONLINE",
    paymentStatus: "Paid",
    orderStatus: "Assigned",
    assignedToDeliveryBoy: true,
    createdDaysAgo: 0,
  },
  {
    orderId: "MED-1006",
    verificationCode: "778899",
    customerName: "City Care Chemist (Neha Kapoor)",
    contact: "9871667788",
    address: "B-19 Lajpat Nagar II",
    city: "New Delhi",
    zipCode: "110024",
    location: "Lajpat Nagar",
    totalAmount: 950,
    paymentMethod: "COD",
    paymentStatus: "Pending",
    orderStatus: "Assigned",
    assignedToDeliveryBoy: true,
    createdDaysAgo: 1,
  },
  {
    orderId: "MED-1007",
    verificationCode: "604821",
    customerName: "CarePoint Diagnostics & Meds (Arjun Mehta)",
    contact: "9833778899",
    address: "88 Park Street, Taltala",
    city: "Kolkata",
    zipCode: "700016",
    location: "Park Street",
    totalAmount: 3120,
    paymentMethod: "COD",
    paymentStatus: "Pending",
    orderStatus: "Out for Delivery",
    assignedToDeliveryBoy: true,
    createdDaysAgo: 0,
  },
  {
    orderId: "MED-1008",
    verificationCode: "881204",
    customerName: "Arogya Pharmacy (Kavita Joshi)",
    contact: "9826889900",
    address: "102 Vijay Nagar Square",
    city: "Indore",
    zipCode: "452010",
    location: "Vijay Nagar",
    totalAmount: 1450,
    paymentMethod: "COD",
    paymentStatus: "Paid",
    orderStatus: "Delivered",
    assignedToDeliveryBoy: true,
    createdDaysAgo: 0,
    updatedDaysAgo: 0,
  },
  {
    orderId: "MED-1009",
    verificationCode: "993415",
    customerName: "MediCare Express (Suresh Reddy)",
    contact: "9849990011",
    address: "5-9 Banjara Hills Road 12",
    city: "Hyderabad",
    zipCode: "500034",
    location: "Banjara Hills",
    totalAmount: 2840,
    paymentMethod: "ONLINE-RazorPay",
    paymentId: "pay_med_demo_993415",
    paymentStatus: "Paid",
    orderStatus: "Delivered",
    assignedToDeliveryBoy: true,
    createdDaysAgo: 1,
    updatedDaysAgo: 0,
  },
  {
    orderId: "MED-1010",
    verificationCode: "742960",
    customerName: "HealthFirst Chemist (Ananya Iyer)",
    contact: "9840101122",
    address: "17 Anna Salai, Teynampet",
    city: "Chennai",
    zipCode: "600018",
    location: "Teynampet",
    totalAmount: 4250,
    paymentMethod: "ONLINE",
    paymentStatus: "Paid",
    orderStatus: "Delivered",
    assignedToDeliveryBoy: true,
    createdDaysAgo: 2,
    updatedDaysAgo: 2,
  },
  {
    orderId: "MED-1011",
    verificationCode: "135791",
    customerName: "Max Health Chemist (Deepak Malhotra)",
    contact: "9810224466",
    address: "24 Saket District Centre",
    city: "New Delhi",
    zipCode: "110017",
    location: "Saket",
    totalAmount: 1120,
    paymentMethod: "COD",
    paymentStatus: "Pending",
    orderStatus: "Pending",
    assignedToDeliveryBoy: false,
    createdDaysAgo: 0,
  },
  {
    orderId: "MED-1012",
    verificationCode: "246802",
    customerName: "Frank Ross Pharmacy (Ritika Sen)",
    contact: "9830113355",
    address: "19 Salt Lake Sector V",
    city: "Kolkata",
    zipCode: "700091",
    location: "Salt Lake",
    totalAmount: 2340,
    paymentMethod: "ONLINE",
    paymentStatus: "Paid",
    orderStatus: "Pending",
    assignedToDeliveryBoy: false,
    createdDaysAgo: 0,
  },
  {
    orderId: "MED-1013",
    verificationCode: "369258",
    customerName: "Noble Plus Medical (Sameer Kulkarni)",
    contact: "9823446688",
    address: "71 Kothrud Paud Road",
    city: "Pune",
    zipCode: "411038",
    location: "Kothrud",
    totalAmount: 780,
    paymentMethod: "COD",
    paymentStatus: "Pending",
    orderStatus: "Pending",
    assignedToDeliveryBoy: false,
    createdDaysAgo: 1,
  },
  {
    orderId: "MED-1014",
    verificationCode: "223344",
    customerName: "Wellness 24x7 Meds (Pooja Deshmukh)",
    contact: "9821557799",
    address: "305 Bandra Linking Road",
    city: "Mumbai",
    zipCode: "400050",
    location: "Bandra West",
    totalAmount: 1560,
    paymentMethod: "COD",
    paymentStatus: "Pending",
    orderStatus: "Assigned",
    assignedToDeliveryBoy: true,
    createdDaysAgo: 0,
  },
  {
    orderId: "MED-1015",
    verificationCode: "556677",
    customerName: "Guardian Pharmacy (Karthik Rao)",
    contact: "9845668800",
    address: "12 Koramangala 4th Block",
    city: "Bengaluru",
    zipCode: "560034",
    location: "Koramangala",
    totalAmount: 3450,
    paymentMethod: "ONLINE",
    paymentStatus: "Paid",
    orderStatus: "Assigned",
    assignedToDeliveryBoy: true,
    createdDaysAgo: 0,
  },
  {
    orderId: "MED-1016",
    verificationCode: "889900",
    customerName: "TruMeds Hub Store (Meera Shah)",
    contact: "9899779911",
    address: "9 Satellite Cross Road",
    city: "Ahmedabad",
    zipCode: "380015",
    location: "Satellite",
    totalAmount: 920,
    paymentMethod: "COD",
    paymentStatus: "Pending",
    orderStatus: "Assigned",
    assignedToDeliveryBoy: true,
    createdDaysAgo: 1,
  },
  {
    orderId: "MED-1017",
    verificationCode: "314159",
    customerName: "PharmEasy Partner Store (Nikhil Bansal)",
    contact: "9818880022",
    address: "42 DLF Phase 3, CyberHub",
    city: "Gurugram",
    zipCode: "122002",
    location: "DLF Phase 3",
    totalAmount: 2690,
    paymentMethod: "COD",
    paymentStatus: "Pending",
    orderStatus: "Out for Delivery",
    assignedToDeliveryBoy: true,
    createdDaysAgo: 0,
  },
  {
    orderId: "MED-1018",
    verificationCode: "654987",
    customerName: "1mg Care Pharmacy (Divya Menon)",
    contact: "9847991133",
    address: "55 MG Road, Ernakulam",
    city: "Kochi",
    zipCode: "682016",
    location: "Ernakulam",
    totalAmount: 1840,
    paymentMethod: "COD",
    paymentStatus: "Paid",
    orderStatus: "Delivered",
    assignedToDeliveryBoy: true,
    createdDaysAgo: 0,
    updatedDaysAgo: 0,
  },
  {
    orderId: "MED-1019",
    verificationCode: "789456",
    customerName: "Netmeds Express Hub (Rajeshwar Singh)",
    contact: "9829002244",
    address: "18 MI Road, Panch Batti",
    city: "Jaipur",
    zipCode: "302001",
    location: "MI Road",
    totalAmount: 5400,
    paymentMethod: "ONLINE-RazorPay",
    paymentId: "pay_med_demo_789456",
    paymentStatus: "Paid",
    orderStatus: "Delivered",
    assignedToDeliveryBoy: true,
    createdDaysAgo: 1,
    updatedDaysAgo: 0,
  },
  {
    orderId: "MED-1020",
    verificationCode: "901234",
    customerName: "Fortis Medico Wing (Shalini Tiwari)",
    contact: "9839113355",
    address: "77 Hazratganj Main Road",
    city: "Lucknow",
    zipCode: "226001",
    location: "Hazratganj",
    totalAmount: 3150,
    paymentMethod: "ONLINE",
    paymentStatus: "Paid",
    orderStatus: "Delivered",
    assignedToDeliveryBoy: true,
    createdDaysAgo: 3,
    updatedDaysAgo: 3,
  },
];

async function runSeedOrders() {
  try {
    if (!process.env.MONGO_URI) {
      throw new Error("MONGO_URI is not defined in server/.env");
    }

    await mongoose.connect(process.env.MONGO_URI);
    console.log("Connected to MongoDB for seeding medical orders...");

    const deliveryBoy = await User.findOne({ email: "devboy@gmail.com" });
    if (!deliveryBoy) {
      throw new Error("Delivery boy devboy@gmail.com not found. Run 'npm run seed' first.");
    }

    let createdCount = 0;
    let skippedCount = 0;

    for (let i = 0; i < MEDICAL_ORDERS.length; i++) {
      const item = MEDICAL_ORDERS[i];
      const createdAt = daysAgo(item.createdDaysAgo, (i % 4) + 1);
      const updatedAt =
        item.updatedDaysAgo !== undefined
          ? daysAgo(item.updatedDaysAgo, 0)
          : createdAt;

      const payload = {
        orderId: item.orderId,
        verificationCode: item.verificationCode,
        customerName: item.customerName,
        contact: item.contact,
        address: item.address,
        city: item.city,
        zipCode: item.zipCode,
        location: item.location,
        totalAmount: item.totalAmount,
        paymentMethod: item.paymentMethod,
        paymentStatus: item.paymentStatus,
        orderStatus: item.orderStatus,
        ...(item.paymentId ? { paymentId: item.paymentId } : {}),
        ...(item.assignedToDeliveryBoy
          ? { assignedDeliveryBoy: deliveryBoy._id, assignedAt: createdAt }
          : { assignedDeliveryBoy: null, assignedAt: null }),
        createdAt,
        updatedAt,
      };

      const existing = await Order.findOne({ orderId: item.orderId });
      let savedOrder;

      if (existing) {
        savedOrder = existing;
        skippedCount++;
      } else {
        await Order.collection.insertOne({
          ...payload,
          __v: 0,
        });
        savedOrder = await Order.findOne({ orderId: item.orderId });
        createdCount++;
      }

      if (
        savedOrder &&
        savedOrder.orderStatus === "Delivered"
      ) {
        const recordExists = await DeliveryRecord.exists({
          order: savedOrder._id,
        });
        if (!recordExists) {
          await DeliveryRecord.create({
            deliveryBoy: savedOrder.assignedDeliveryBoy || deliveryBoy._id,
            order: savedOrder._id,
            amount: savedOrder.totalAmount,
            paymentMethod: savedOrder.paymentMethod,
            date: savedOrder.updatedAt || updatedAt,
          });
        }
      }
    }

    const totalOrders = await Order.countDocuments();
    console.log(
      `Medical orders seed complete: created=${createdCount}, skipped=${skippedCount}, totalInDB=${totalOrders}`
    );
    process.exit(0);
  } catch (error) {
    console.error("Medical orders seed failed:", error.message);
    process.exit(1);
  }
}

runSeedOrders();
