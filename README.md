# 🛡️ Safeguard AI – Phishing Email & SMS Detector for Senior Citizens

---

## 📌 Problem

India loses over **₹11,000 crore annually** to cyber fraud.  
**Phishing attacks have grown 400%** in the last three years.  
Senior citizens are the most vulnerable – they cannot easily distinguish a real bank alert from a clever scam.

Common phishing scams we target:
- 💰 **Finance** – KYC updates, bank suspension, lottery, fake refunds
- 🏥 **Health** – free diabetes cure, miracle medicines, fake Ayushman card
- 👮 **Emergency** – “Your son is in an accident, send money”
- 🛒 **Shopping/Tech** – Amazon refund, computer virus, SIM expiry
- 🎁 **Government** – PM Kisan installment failed, pension update
- 📞 **Fake Call** – fake customer care, OTP request

---

## 🚀 Our Solution

**Safeguard AI** is a real‑time phishing detector that:
- **Scans Gmail automatically** (Chrome extension)
- **Analyses any pasted SMS** (popup or simulator)
- **Shows a bold coloured banner** with risk score, suspicious keywords, and a **Hindi voice warning**
- **Lets seniors click “I’m not sure”** for any message
- **Alerts a family member via WhatsApp** – one click, pre‑filled danger message
- **Includes a cyber helpline button** (dial 1930)

We go beyond the problem statement with:
- 🔹 **Google Gemini AI** – understands context, not just keywords
- 🔹 **Daily scam tip in Hindi** – proactive education
- 🔹 **Fake guardian call simulator** – reduces panic
- 🔹 **Senior‑friendly UI** – large fonts, big buttons, voice‑first

---

## 🛠️ Tech Stack

| Layer | Technologies |
|-------|--------------|
| **Backend** | Python, Flask, Flask‑CORS, Google Gemini API |
| **Extension** | Chrome Manifest V3, JavaScript (content scripts, background service worker) |
| **Voice & UI** | Web Speech API (Hindi), CSS (large buttons, fixed banner) |
| **Storage** | Chrome local storage (family contact, preferences) |
| **Deployment** | Render (public API endpoint) |

---

## 📁 Project Structure
Safeguard-AI/
├── app.py                 # Flask backend + Gemini AI
├── requirements.txt       # Python dependencies
├── sms.html               # SMS simulator webpage
├── extension/             # Chrome extension folder
│   ├── manifest.json
│   ├── content.js
│   ├── background.js
│   ├── popup.html
│   └── popup.js
├── Email exp/             # (optional) legacy extension folder
└── README.md
