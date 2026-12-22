import mongoose from "mongoose";
import { getAuth } from "../config/auth.js";
import { connectDB } from "../config/db.js";
import { env } from "../config/env.js";
import { Crop } from "../modules/crop/crop.model.js";
import { Batch } from "../modules/batch/batch.model.js";
import { Order } from "../modules/order/order.model.js";
import { Payment } from "../modules/payment/payment.model.js";
import { User } from "../modules/user/user.model.js";

const demoPassword = "HarvestDemo2026!";

const accountFixtures = [
  {
    name: "KrishiHaat Demo Admin",
    email: "admin@krishihaat.demo",
    role: "admin",
    isVerified: true,
    phone: "+8801700000101",
    district: "Dhaka",
    address: "Demo account",
    farmName: "",
  },
  {
    name: "Barind Mango Growers",
    email: "barind@krishihaat.demo",
    role: "operator",
    isVerified: true,
    phone: "+8801700000102",
    district: "Rajshahi",
    address: "Rajshahi, Bangladesh",
    farmName: "Barind Mango Growers",
  },
  {
    name: "Sundarbans Natural Collective",
    email: "sundarbans@krishihaat.demo",
    role: "operator",
    isVerified: true,
    phone: "+8801700000103",
    district: "Khulna",
    address: "Khulna, Bangladesh",
    farmName: "Sundarbans Natural Collective",
  },
  {
    name: "Pending Operator Demo",
    email: "pending.operator@krishihaat.demo",
    role: "operator",
    isVerified: false,
    phone: "+8801700000104",
    district: "Satkhira",
    address: "Satkhira, Bangladesh",
    farmName: "Satkhira Harvest Collective",
  },
  {
    name: "Ayesha Rahman",
    email: "buyer.one@krishihaat.demo",
    role: "user",
    isVerified: false,
    phone: "+8801700000105",
    district: "Dhaka",
    address: "Dhanmondi, Dhaka",
    farmName: "",
  },
  {
    name: "Rafiul Islam",
    email: "buyer.two@krishihaat.demo",
    role: "user",
    isVerified: false,
    phone: "+8801700000106",
    district: "Chattogram",
    address: "Panchlaish, Chattogram",
    farmName: "",
  },
] as const;

const cropFixtures = [
  {
    name: "Himsagar Mango",
    category: "Fruit",
    image: "https://images.unsplash.com/photo-1553279768-865429fa0078?auto=format&fit=crop&w=1200&q=85",
    season: "May–June",
    description: "A fragrant, fiberless mango from the orchards of Rajshahi.",
  },
  {
    name: "Dinajpur Litchi",
    category: "Fruit",
    image: "https://images.unsplash.com/photo-1622597467836-f3285f2131b8?auto=format&fit=crop&w=1200&q=85",
    season: "May–June",
    description: "Sweet, juicy litchis harvested fresh from Dinajpur.",
  },
  {
    name: "Chinigura Aromatic Rice",
    category: "Rice & Grain",
    image: "https://images.unsplash.com/photo-1586201375761-83865001e31c?auto=format&fit=crop&w=1200&q=85",
    season: "November–January",
    description: "Fine-grained aromatic rice grown in the fertile delta.",
  },
  {
    name: "Sundarbans Raw Honey",
    category: "Honey & Dairy",
    image: "https://images.unsplash.com/photo-1587049352851-8d4e89133924?auto=format&fit=crop&w=1200&q=85",
    season: "April–June",
    description: "Unprocessed forest honey responsibly collected near the Sundarbans.",
  },
  {
    name: "Padma Hilsa",
    category: "Fish",
    image: "https://images.unsplash.com/photo-1510130387422-82bed34b37e9?auto=format&fit=crop&w=1200&q=85",
    season: "June–October",
    description: "Fresh river hilsa sourced from local fishing communities.",
  },
  {
    name: "Bogura Potato",
    category: "Vegetable",
    image: "https://images.unsplash.com/photo-1518977676601-b53f82aba655?auto=format&fit=crop&w=1200&q=85",
    season: "January–March",
    description: "Firm, freshly harvested potatoes from Bogura farms.",
  },
  {
    name: "Moulvibazar Turmeric",
    category: "Spice",
    image: "https://images.unsplash.com/photo-1615485290382-441e4d049cb5?auto=format&fit=crop&w=1200&q=85",
    season: "December–February",
    description: "Bright, aromatic turmeric grown in the Sylhet region.",
  },
  {
    name: "Rangpur Amrapali Mango",
    category: "Fruit",
    image: "https://images.unsplash.com/photo-1553279768-865429fa0078?auto=format&fit=crop&w=1200&q=85",
    season: "June–July",
    description: "A richly flavored Amrapali mango from Rangpur orchards.",
  },
] as const;

const openBatchCrops = [
  "Himsagar Mango",
  "Dinajpur Litchi",
  "Chinigura Aromatic Rice",
  "Sundarbans Raw Honey",
  "Padma Hilsa",
  "Bogura Potato",
  "Moulvibazar Turmeric",
  "Rangpur Amrapali Mango",
  "Himsagar Mango",
  "Dinajpur Litchi",
  "Chinigura Aromatic Rice",
  "Bogura Potato",
] as const;

const districts = [
  "Rajshahi",
  "Dinajpur",
  "Naogaon",
  "Khulna",
  "Chattogram",
  "Bogura",
  "Moulvibazar",
  "Rangpur",
  "Chapainawabganj",
  "Dinajpur",
  "Rajshahi",
  "Bogura",
] as const;

const batchTitles = {
  soldOut: "Demo Harvest - Sold Out",
  dispatched: "Demo Harvest - Dispatched",
  delivered: "Demo Harvest - Delivered",
} as const;

function daysFromNow(days: number) {
  const date = new Date();
  date.setDate(date.getDate() + days);
  date.setHours(12, 0, 0, 0);
  return date;
}

async function ensureAccounts(auth: Awaited<ReturnType<typeof getAuth>>) {
  for (const account of accountFixtures) {
    const existingUser = await User.findOne({ email: account.email }).select("_id").lean();
    if (!existingUser) {
      await auth.api.signUpEmail({
        body: {
          name: account.name,
          email: account.email,
          password: demoPassword,
          role: account.role === "admin" ? "user" : account.role,
          phone: account.phone,
          district: account.district,
          address: account.address,
          farmName: account.farmName,
        },
      });
    }

    const user = await User.findOneAndUpdate(
      { email: account.email },
      {
        $set: {
          name: account.name,
          role: account.role,
          isVerified: account.isVerified,
          emailVerified: true,
          phone: account.phone,
          district: account.district,
          address: account.address,
          farmName: account.farmName,
        },
      },
      { new: true, runValidators: true },
    ).lean();
    if (!user) {
      throw new Error(`Failed to create demo account ${account.email}`);
    }
  }
}

async function seed() {
  if (!env.MONGODB_URI) {
    throw new Error("MONGODB_URI is required to seed the demo data");
  }

  await connectDB();
  try {
    const auth = await getAuth();
    await ensureAccounts(auth);

    const crops = new Map<string, { _id: mongoose.Types.ObjectId }>();
    for (const crop of cropFixtures) {
      const savedCrop = await Crop.findOneAndUpdate(
        { name: crop.name },
        { $set: { ...crop, isActive: true } },
        { upsert: true, new: true, runValidators: true, setDefaultsOnInsert: true },
      ).lean();
      crops.set(crop.name, savedCrop);
    }

    const barind = accountFixtures[1];
    const sundarbans = accountFixtures[2];
    const batches = new Map<string, { _id: mongoose.Types.ObjectId }>();

    for (let index = 0; index < openBatchCrops.length; index += 1) {
      const crop = cropFixtures.find((item) => item.name === openBatchCrops[index]);
      if (!crop) throw new Error(`Missing seed crop ${openBatchCrops[index]}`);
      const operator = index % 2 === 0 ? barind : sundarbans;
      const title = `Demo Harvest ${String(index + 1).padStart(2, "0")} - ${crop.name}`;
      const totalKg = 80 + index * 5;
      const alreadySoldKg = index < 3 ? [12, 8, 6][index] : 0;
      const savedBatch = await Batch.findOneAndUpdate(
        { title },
        {
          $set: {
            cropId: crops.get(crop.name)!._id,
            cropName: crop.name,
            category: crop.category,
            title,
            description: `A demo pre-order batch of ${crop.name}, harvested with care in ${districts[index]}.`,
            image: crop.image,
            district: districts[index],
            harvestDate: daysFromNow(35 + index * 3),
            totalKg,
            availableKg: totalKg - alreadySoldKg,
            pricePerKg: 90 + index * 12,
            minOrderKg: 2,
            deliveryCharge: 80,
            status: "open",
            operatorName: operator.name,
            operatorEmail: operator.email,
            farmName: operator.farmName,
          },
        },
        { upsert: true, new: true, runValidators: true, setDefaultsOnInsert: true },
      ).lean();
      batches.set(title, savedBatch);
    }

    const specialBatches = [
      {
        title: batchTitles.soldOut,
        cropName: "Himsagar Mango",
        district: "Rajshahi",
        status: "open",
        totalKg: 50,
        availableKg: 0,
        soldKg: 50,
        harvestInDays: 45,
        operator: barind,
      },
      {
        title: batchTitles.dispatched,
        cropName: "Sundarbans Raw Honey",
        district: "Khulna",
        status: "dispatched",
        totalKg: 60,
        availableKg: 48,
        soldKg: 12,
        harvestOffsetDays: -2,
        operator: sundarbans,
      },
      {
        title: batchTitles.delivered,
        cropName: "Bogura Potato",
        district: "Bogura",
        status: "delivered",
        totalKg: 40,
        availableKg: 32,
        soldKg: 8,
        harvestOffsetDays: -5,
        operator: barind,
      },
    ] as const;

    for (const fixture of specialBatches) {
      const crop = cropFixtures.find((item) => item.name === fixture.cropName);
      if (!crop) throw new Error(`Missing seed crop ${fixture.cropName}`);
      const savedBatch = await Batch.findOneAndUpdate(
        { title: fixture.title },
        {
          $set: {
            cropId: crops.get(crop.name)!._id,
            cropName: crop.name,
            category: crop.category,
            title: fixture.title,
            description: `A demo ${fixture.status} batch of ${crop.name} from ${fixture.operator.farmName}.`,
            image: crop.image,
            district: fixture.district,
            harvestDate: daysFromNow(
              "harvestOffsetDays" in fixture
                ? fixture.harvestOffsetDays
                : fixture.harvestInDays,
            ),
            totalKg: fixture.totalKg,
            availableKg: fixture.availableKg,
            pricePerKg: 180,
            minOrderKg: 2,
            deliveryCharge: 80,
            status: fixture.status,
            operatorName: fixture.operator.name,
            operatorEmail: fixture.operator.email,
            farmName: fixture.operator.farmName,
          },
        },
        { upsert: true, new: true, runValidators: true, setDefaultsOnInsert: true },
      ).lean();
      batches.set(fixture.title, savedBatch);
    }

    const paidOrders = [
      {
        tranId: "DEMO-VALID-ORDER-001",
        batchTitle: "Demo Harvest 01 - Himsagar Mango",
        buyer: accountFixtures[4],
        quantityKg: 12,
        status: "confirmed",
        deliveryAddress: "Dhanmondi, Dhaka",
      },
      {
        tranId: "DEMO-VALID-ORDER-002",
        batchTitle: "Demo Harvest 02 - Dinajpur Litchi",
        buyer: accountFixtures[5],
        quantityKg: 8,
        status: "confirmed",
        deliveryAddress: "Panchlaish, Chattogram",
      },
      {
        tranId: "DEMO-VALID-ORDER-003",
        batchTitle: "Demo Harvest 03 - Chinigura Aromatic Rice",
        buyer: accountFixtures[4],
        quantityKg: 6,
        status: "confirmed",
        deliveryAddress: "Dhanmondi, Dhaka",
      },
      {
        tranId: "DEMO-VALID-ORDER-004",
        batchTitle: batchTitles.dispatched,
        buyer: accountFixtures[5],
        quantityKg: 12,
        status: "dispatched",
        deliveryAddress: "Panchlaish, Chattogram",
      },
      {
        tranId: "DEMO-VALID-ORDER-005",
        batchTitle: batchTitles.delivered,
        buyer: accountFixtures[4],
        quantityKg: 8,
        status: "delivered",
        deliveryAddress: "Dhanmondi, Dhaka",
      },
    ] as const;

    for (const fixture of paidOrders) {
      const batch = batches.get(fixture.batchTitle);
      if (!batch) throw new Error(`Missing seed batch ${fixture.batchTitle}`);
      const batchDetails = await Batch.findById(batch._id).lean();
      if (!batchDetails) throw new Error(`Could not read seed batch ${fixture.batchTitle}`);
      const amount =
        fixture.quantityKg * batchDetails.pricePerKg + batchDetails.deliveryCharge;
      const order = await Order.findOneAndUpdate(
        { tranId: fixture.tranId },
        {
          $set: {
            batchId: batch._id,
            batchTitle: batchDetails.title,
            cropName: batchDetails.cropName,
            image: batchDetails.image,
            harvestDate: batchDetails.harvestDate,
            operatorEmail: batchDetails.operatorEmail,
            farmName: batchDetails.farmName,
            buyerName: fixture.buyer.name,
            buyerEmail: fixture.buyer.email,
            buyerPhone: fixture.buyer.phone,
            deliveryAddress: fixture.deliveryAddress,
            deliveryDistrict: fixture.buyer.district,
            quantityKg: fixture.quantityKg,
            pricePerKg: batchDetails.pricePerKg,
            deliveryCharge: batchDetails.deliveryCharge,
            totalAmount: amount,
            status: fixture.status,
            paymentStatus: "paid",
          },
        },
        { upsert: true, new: true, runValidators: true, setDefaultsOnInsert: true },
      ).lean();
      await Payment.findOneAndUpdate(
        { tranId: fixture.tranId },
        {
          $set: {
            orderId: order._id,
            batchId: batch._id,
            tranId: fixture.tranId,
            valId: `DEMO-${fixture.tranId}`,
            amount,
            currency: "BDT",
            status: "VALID",
            cardType: "DEMO",
            buyerEmail: fixture.buyer.email,
            operatorEmail: batchDetails.operatorEmail,
            cropName: batchDetails.cropName,
          },
        },
        { upsert: true, new: true, runValidators: true, setDefaultsOnInsert: true },
      );
    }

    console.log(
      [
        "KrishiHaat demo seed complete.",
        "",
        "All demo accounts use password: HarvestDemo2026!",
        "Admin:             admin@krishihaat.demo",
        "Verified operator: barind@krishihaat.demo",
        "Verified operator: sundarbans@krishihaat.demo",
        "Unverified operator: pending.operator@krishihaat.demo",
        "Buyer:             buyer.one@krishihaat.demo",
        "Buyer:             buyer.two@krishihaat.demo",
        "",
        "Seeded 8 crops, 15 batches (12 available open + 1 sold out + dispatched + delivered),",
        "and 5 paid orders with matching VALID payment records.",
      ].join("\n"),
    );
  } finally {
    await mongoose.disconnect();
  }
}

seed().catch((error: unknown) => {
  console.error("KrishiHaat demo seed failed:", error);
  process.exitCode = 1;
});
