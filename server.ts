import express from "express";
import { createServer as createViteServer } from "vite";
import path from "path";
import { fileURLToPath } from "url";
import admin from "firebase-admin";
import dotenv from "dotenv";
import fs from "fs";

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// Initialize Firebase Admin
const firebaseConfigPath = path.join(__dirname, "firebase-applet-config.json");
const firebaseConfig = JSON.parse(fs.readFileSync(firebaseConfigPath, "utf-8"));

const serviceAccountVar = process.env.FIREBASE_SERVICE_ACCOUNT;
if (serviceAccountVar) {
  try {
    const serviceAccount = JSON.parse(serviceAccountVar);
    admin.initializeApp({
      credential: admin.credential.cert(serviceAccount),
      projectId: firebaseConfig.projectId,
    });
    console.log("Firebase Admin initialized with service account.");
  } catch (error) {
    console.error("Error parsing FIREBASE_SERVICE_ACCOUNT:", error);
  }
} else {
  console.warn("FIREBASE_SERVICE_ACCOUNT not found. Push notifications will not work.");
}

async function startServer() {
  const app = express();
  const PORT = 3000;

  app.use(express.json());

  // API Route to send notification
  app.post("/api/notifications/send", async (req, res) => {
    const { userId, title, body, data } = req.body;

    if (!userId) {
      return res.status(400).json({ error: "userId is required" });
    }

    if (!admin.apps.length) {
      return res.status(503).json({ error: "Firebase Admin not initialized" });
    }

    try {
      // Fetch user token from Firestore using Admin SDK
      const userDoc = await admin.firestore().collection('users').doc(userId).get();
      const token = userDoc.data()?.fcmToken;

      if (!token) {
        return res.status(404).json({ error: "User token not found" });
      }

      const response = await admin.messaging().send({
        token,
        notification: {
          title,
          body,
        },
        data: data || {},
        webpush: {
          notification: {
            icon: "/favicon.ico",
            badge: "/favicon.ico",
            click_action: data?.url || "/",
          },
        },
      });
      res.json({ success: true, messageId: response });
    } catch (error) {
      console.error("Error sending notification:", error);
      res.status(500).json({ error: "Failed to send notification" });
    }
  });

  // --- WALLET & COMMISSION SYSTEM ---

  const COMMISSION_RATES = {
    MARKETPLACE: 0.05, // 5%
    SERVICE: 0.10,    // 10%
    EDUCATION: 0.10   // 10%
  };

  // Simulated Selcom Deposit
  app.post("/api/payments/deposit", async (req, res) => {
    const { userId, amount, phoneNumber } = req.body;
    
    if (!userId || !amount || !phoneNumber) {
      return res.status(400).json({ error: "Missing required fields" });
    }

    try {
      const db = admin.firestore();
      const userRef = db.collection('users').doc(userId);
      const userDoc = await userRef.get();

      if (!userDoc.exists) {
        return res.status(404).json({ error: "User not found" });
      }

      // Simulate Selcom API Call
      console.log(`Processing Selcom deposit for ${phoneNumber} - Amount: ${amount}`);
      const reference = `SEL-${Date.now()}`;

      // Create Transaction Record
      const txRef = db.collection('transactions').doc();
      await txRef.set({
        userId,
        type: 'deposit',
        amount: Number(amount),
        status: 'completed',
        reference,
        description: `Deposit via Selcom (${phoneNumber})`,
        createdAt: new Date().toISOString()
      });

      // Update User Balance
      await userRef.update({
        walletBalance: admin.firestore.FieldValue.increment(Number(amount))
      });

      res.json({ success: true, reference, newBalance: (userDoc.data()?.walletBalance || 0) + Number(amount) });
    } catch (error) {
      console.error("Deposit error:", error);
      res.status(500).json({ error: "Deposit failed" });
    }
  });

  // Simulated Selcom Withdrawal
  app.post("/api/payments/withdraw", async (req, res) => {
    const { userId, amount, phoneNumber } = req.body;

    if (!userId || !amount || !phoneNumber) {
      return res.status(400).json({ error: "Missing required fields" });
    }

    try {
      const db = admin.firestore();
      const userRef = db.collection('users').doc(userId);
      const userDoc = await userRef.get();

      if (!userDoc.exists) {
        return res.status(404).json({ error: "User not found" });
      }

      const currentBalance = userDoc.data()?.walletBalance || 0;
      if (currentBalance < amount) {
        return res.status(400).json({ error: "Insufficient balance" });
      }

      // Simulate Selcom API Call
      console.log(`Processing Selcom withdrawal for ${phoneNumber} - Amount: ${amount}`);
      const reference = `SEL-W-${Date.now()}`;

      // Create Transaction Record
      const txRef = db.collection('transactions').doc();
      await txRef.set({
        userId,
        type: 'withdrawal',
        amount: -Number(amount),
        status: 'completed',
        reference,
        description: `Withdrawal via Selcom (${phoneNumber})`,
        createdAt: new Date().toISOString()
      });

      // Update User Balance
      await userRef.update({
        walletBalance: admin.firestore.FieldValue.increment(-Number(amount))
      });

      res.json({ success: true, reference, newBalance: currentBalance - Number(amount) });
    } catch (error) {
      console.error("Withdrawal error:", error);
      res.status(500).json({ error: "Withdrawal failed" });
    }
  });

  // Internal Payment with Commission
  app.post("/api/payments/pay", async (req, res) => {
    const { buyerId, sellerId, amount, sourceType, description } = req.body;

    if (!buyerId || !amount || !sourceType) {
      return res.status(400).json({ error: "Missing required fields" });
    }

    try {
      const db = admin.firestore();
      const buyerRef = db.collection('users').doc(buyerId);
      const buyerDoc = await buyerRef.get();

      if (!buyerDoc.exists) return res.status(404).json({ error: "Buyer not found" });

      const currentBalance = buyerDoc.data()?.walletBalance || 0;
      if (currentBalance < amount) {
        return res.status(400).json({ error: "Insufficient balance" });
      }

      const commissionRate = COMMISSION_RATES[sourceType.toUpperCase() as keyof typeof COMMISSION_RATES] || 0.05;
      const commissionAmount = amount * commissionRate;
      const sellerAmount = amount - commissionAmount;

      // Atomic Transaction
      await db.runTransaction(async (transaction) => {
        // 1. Deduct from buyer
        transaction.update(buyerRef, {
          walletBalance: admin.firestore.FieldValue.increment(-amount)
        });

        // 2. Add to seller (if exists)
        if (sellerId) {
          const sellerRef = db.collection('users').doc(sellerId);
          transaction.update(sellerRef, {
            walletBalance: admin.firestore.FieldValue.increment(sellerAmount)
          });
        }

        // 3. Create Transaction Record for Buyer
        const txRef = db.collection('transactions').doc();
        transaction.set(txRef, {
          userId: buyerId,
          type: 'payment',
          amount: -amount,
          status: 'completed',
          reference: `PAY-${Date.now()}`,
          description: description || `Payment for ${sourceType}`,
          createdAt: new Date().toISOString()
        });

        // 4. Create Commission Record
        const commRef = db.collection('commissions').doc();
        transaction.set(commRef, {
          transactionId: txRef.id,
          sourceType,
          amount: commissionAmount,
          percentage: commissionRate * 100,
          sellerId: sellerId || 'platform',
          buyerId,
          createdAt: new Date().toISOString()
        });
      });

      res.json({ success: true, commissionAmount, sellerAmount });
    } catch (error) {
      console.error("Payment error:", error);
      res.status(500).json({ error: "Payment failed" });
    }
  });

  // Vite middleware for development
  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), "dist");
    app.use(express.static(distPath));
    app.get("*", (req, res) => {
      res.sendFile(path.join(distPath, "index.html"));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`Server running on http://localhost:${PORT}`);
  });
}

startServer();
