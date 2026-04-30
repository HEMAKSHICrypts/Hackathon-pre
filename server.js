const express = require('express');
const cors = require('cors');
const path = require('path');
const dotenv = require('dotenv');
const { GoogleGenerativeAI } = require('@google/generative-ai');
const fs = require('fs');
const { initializeApp } = require('firebase/app');
const { getFirestore, doc, setDoc, getDoc, collection, getDocs, updateDoc, deleteDoc } = require('firebase/firestore');
// Load environment variables
dotenv.config();

// Initialize Firebase
console.log("Initializing Firebase with Project ID:", process.env.FIREBASE_PROJECT_ID);
const firebaseConfig = {
  apiKey: process.env.FIREBASE_API_KEY,
  authDomain: process.env.FIREBASE_AUTH_DOMAIN,
  projectId: process.env.FIREBASE_PROJECT_ID
};
const firebaseApp = initializeApp(firebaseConfig);
const db = getFirestore(firebaseApp);

const app = express();
const PORT = process.env.PORT || 3000;

// Middleware
app.use(cors());
app.use(express.json());

// Serve the frontend file at the root URL
app.get('/', (req, res) => {
    res.sendFile(path.join(__dirname, 'frontend.html'));
});
app.get('/index.html', (req, res) => {
    res.sendFile(path.join(__dirname, 'frontend.html'));
});

// Initialize Gemini API
const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY);

// System prompt instructing the model how to behave
const SYSTEM_PROMPT = `
You are a highly accurate phishing and scam detection AI designed to protect senior citizens in India.
Your job is to analyze SMS or Email text and determine if it is a scam or safe.

You must assign a risk score from 0 to 100 based on the following heuristics:
- KYC, Update, Bank, Suspension: +10 to +25 points
- Lottery, Winner: +25 to +30 points
- Free Health, Miracle Cure, Ayushman: +25 to +35 points
- Accident, Arrested, Urgent: +30 to +40 points
- Amazon Refund, Virus, Sim Expiry: +20 to +25 points
- OTP, Click Here, Customer Care: +15 to +20 points

If score >= 45: High Risk Scam, Color "red", Verdict "🔴 HIGH RISK SCAM"
If score >= 20: Medium Risk, Color "orange", Verdict "🟡 MEDIUM RISK - Be careful"
Else: Low Risk, Color "green", Verdict "🟢 LOW RISK - Looks safe"

Categories include: बैंक धोखाधड़ी, स्वास्थ्य घोटाला, आपातकालीन धोखाधड़ी, शॉपिंग धोखाधड़ी, सरकारी योजना धोखाधड़ी, फर्जी कॉल धोखाधड़ी. Pick the most relevant.
Contact Info should match the category: e.g., "Cyber Helpline: 1930", "SBI: 1800 1234", "Police: 100".

You must respond in pure JSON format ONLY, without any markdown formatting or backticks.
The JSON must have EXACTLY the following structure:
{
  "verdict": "🔴 HIGH RISK SCAM",
  "score": 85,
  "color": "red",
  "category_hindi": "बैंक धोखाधड़ी",
  "found_keywords": ["kyc", "update"],
  "hindi_warning": "गंभीर धोखाधड़ी! इस संदेश पर भरोसा न करें। (or a simple explanation in Hindi)",
  "contact_info": "Cyber Helpline: 1930",
  "whatsapp_link": "https://wa.me/?text=...",
  "isSuspicious": true,
  "reason": "English explanation of the warning."
}
For whatsapp_link, append a URL encoded string of the first 50 chars of the message after text=.
`;

// Analysis Endpoint
app.post('/api/analyze', async (req, res) => {
    try {
        const { text } = req.body;

        if (!text) {
            return res.status(400).json({ error: 'Message text is required.' });
        }

        // --- REAL GEMINI API CODE ---
        console.log("Analyzing with Gemini AI...");
        const model = genAI.getGenerativeModel({ model: "gemini-flash-latest" });
        const prompt = `${SYSTEM_PROMPT}\n\nAnalyze this message:\n"${text}"`;
        const result = await model.generateContent(prompt);
        const responseText = result.response.text();
        
        // Try to parse the JSON from the LLM
        try {
            const jsonStr = responseText.replace(/```json/g, '').replace(/```/g, '').trim();
            const analysis = JSON.parse(jsonStr);
            
            // Log to Firebase
            const newLog = {
                id: Date.now().toString(),
                text: text,
                isSuspicious: analysis.isSuspicious,
                reason: analysis.reason,
                timestamp: new Date().toISOString()
            };
            await setDoc(doc(collection(db, "logs"), newLog.id), newLog);

            res.json(analysis);
        } catch (parseError) {
            console.error("Failed to parse Gemini response as JSON:", responseText);
            res.status(500).json({ 
                isSuspicious: true, 
                reason: "Our system detected unusual patterns, but failed to parse the exact reason. Please be cautious."
            });
        }
        // -----------------------------------------------------------

    } catch (error) {
        console.error('Error analyzing message:', error);
        res.status(500).json({ error: 'An error occurred during analysis.' });
    }
});

// User Profile Endpoints (Firebase)
app.get('/api/profile', async (req, res) => {
    try {
        const docRef = doc(db, "users", "defaultUser");
        const docSnap = await getDoc(docRef);
        if (docSnap.exists()) {
            res.json(docSnap.data());
        } else {
            res.json({ familyNumber: "" });
        }
    } catch (error) {
        console.error("Firebase GET error:", error);
        res.status(500).json({ error: "Failed to fetch profile" });
    }
});

app.post('/api/profile', async (req, res) => {
    try {
        const { familyNumber } = req.body;
        await setDoc(doc(db, "users", "defaultUser"), { familyNumber }, { merge: true });
        res.json({ success: true });
    } catch (error) {
        console.error("Firebase POST error:", error);
        res.status(500).json({ error: "Failed to save profile" });
    }
});

// GET /api/logs - Read all logs from Firebase
app.get('/api/logs', async (req, res) => {
    try {
        const querySnapshot = await getDocs(collection(db, "logs"));
        const logs = [];
        querySnapshot.forEach((doc) => {
            logs.push(doc.data());
        });
        // Sort by newest first
        logs.sort((a, b) => b.id.localeCompare(a.id));
        res.json(logs);
    } catch (error) {
        console.error("Firebase fetch logs error:", error);
        res.status(500).json({ error: "Failed to fetch logs" });
    }
});

// PUT /api/logs/:id - Update status (False Negative Escape Hatch) in Firebase
app.put('/api/logs/:id', async (req, res) => {
    const { id } = req.params;
    try {
        const logRef = doc(db, "logs", id);
        const logSnap = await getDoc(logRef);
        
        if (!logSnap.exists()) {
            return res.status(404).json({ error: 'Log not found' });
        }
        
        const logData = logSnap.data();
        const newStatus = !logData.isSuspicious;
        const newReason = newStatus ? "Manually marked as suspicious." : "Manually marked as safe.";
        
        await updateDoc(logRef, {
            isSuspicious: newStatus,
            reason: newReason
        });
        
        res.json({ ...logData, isSuspicious: newStatus, reason: newReason });
    } catch (error) {
        console.error("Firebase update log error:", error);
        res.status(500).json({ error: "Failed to update log" });
    }
});

// DELETE /api/logs/:id - Delete a log from Firebase
app.delete('/api/logs/:id', async (req, res) => {
    const { id } = req.params;
    try {
        await deleteDoc(doc(db, "logs", id));
        res.json({ success: true });
    } catch (error) {
        console.error("Firebase delete log error:", error);
        res.status(500).json({ error: "Failed to delete log" });
    }
});

// Start the server
app.listen(PORT, () => {
    console.log(`Server is running on http://localhost:${PORT}`);
});
