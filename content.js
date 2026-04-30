// Create the extension container
const extensionContainer = document.createElement('div');
extensionContainer.id = 'phishing-detector-extension';

// Set inner HTML for the sidebar
extensionContainer.innerHTML = `
    <button id="phishing-toggle-btn" title="Toggle Scam Detector">🛡️</button>
    <div class="container">
        <header>
            <h1>Safety Checker</h1>
            <p class="subtitle">Check if an email is safe or a scam.</p>
        </header>

        <main id="checkerMain">
            <div class="input-section">
                <label for="messageInput">Paste text here:</label>
                <textarea id="messageInput" placeholder="e.g. Update your KYC now or your account will be blocked..."></textarea>
                <button id="checkBtn" class="primary-btn">Check Message</button>
                <button id="fillSelectedBtn" class="secondary-btn" style="margin-top: 5px; font-size: 14px; padding: 8px;">Fill Selected Text</button>
            </div>

            <!-- Loading Indicator -->
            <div id="loadingIndicator" class="hidden">
                <p>Analyzing message...</p>
            </div>

            <!-- Dynamic Result Banner -->
            <div id="resultBanner" class="hidden warning-banner">
                <h2 id="resultVerdict" class="warning-title"></h2>
                <div style="display: flex; justify-content: center; gap: 10px; margin-bottom: 10px;">
                    <span id="resultScore" style="font-weight: 800; font-size: 18px;"></span>
                    <span id="resultCategory" style="color: #666; font-size: 14px; align-self: center;"></span>
                </div>
                <p id="resultReason" class="warning-reason"></p>
                
                <button id="replayVoiceBtn" class="secondary-btn" style="margin-bottom: 15px;">🔊 Suniye (Listen)</button>

                <div class="action-buttons">
                    <a id="whatsappBtn" href="#" target="_blank" style="text-decoration: none;">
                        <button class="primary-btn" style="background: #25D366; color: white; box-shadow: 0 4px 12px rgba(37, 211, 102, 0.3);">Forward to Family (WhatsApp)</button>
                    </a>
                    <button id="ignoreBtn" class="secondary-btn">Close / Clear</button>
                </div>
            </div>

            <!-- Reassurance Screen -->
            <div id="reassuranceScreen" class="hidden reassurance-screen">
                <h2>Aapke ghar walon ko bata diya gaya hai.</h2>
                <p>Your family has been informed. Don't do anything right now.</p>
                <button id="resetHelpBtn" class="secondary-btn">Go Back</button>
            </div>

            <!-- Error Banner -->
             <div id="errorBanner" class="hidden error-banner">
                <p id="errorMessage"></p>
            </div>
            
            <div style="text-align: center; margin-top: 20px;">
                <a href="http://localhost:3000/" target="_blank" style="text-decoration: none; font-size: 14px; color: var(--primary-color); font-weight: 600;">📊 Open Admin Dashboard</a>
            </div>
        </main>
    </div>
`;

document.body.appendChild(extensionContainer);

// Logic
const toggleBtn = document.getElementById('phishing-toggle-btn');
const messageInput = document.getElementById('messageInput');
const checkBtn = document.getElementById('checkBtn');
const fillSelectedBtn = document.getElementById('fillSelectedBtn');

const loadingIndicator = document.getElementById('loadingIndicator');
const resultBanner = document.getElementById('resultBanner');
const resultVerdict = document.getElementById('resultVerdict');
const resultScore = document.getElementById('resultScore');
const resultCategory = document.getElementById('resultCategory');
const resultReason = document.getElementById('resultReason');
const whatsappBtn = document.getElementById('whatsappBtn');

const reassuranceScreen = document.getElementById('reassuranceScreen');
const errorBanner = document.getElementById('errorBanner');
const errorMessage = document.getElementById('errorMessage');

const ignoreBtn = document.getElementById('ignoreBtn');
const replayVoiceBtn = document.getElementById('replayVoiceBtn');
const resetHelpBtn = document.getElementById('resetHelpBtn');

let lastWarningReason = "";

toggleBtn.addEventListener('click', () => {
    extensionContainer.classList.toggle('open');
});

// Automatically open the slider when the page loads (user requested)
setTimeout(() => {
    extensionContainer.classList.add('open');
}, 1000);

fillSelectedBtn.addEventListener('click', () => {
    const selectedText = window.getSelection().toString().trim();
    if (selectedText) {
        messageInput.value = selectedText;
    } else {
        alert("Please highlight/select some text on the page first.");
    }
});

function hideAll() {
    window.speechSynthesis.cancel();
    loadingIndicator.classList.add('hidden');
    resultBanner.classList.add('hidden');
    reassuranceScreen.classList.add('hidden');
    errorBanner.classList.add('hidden');
}

function resetUI() {
    hideAll();
    messageInput.value = '';
    messageInput.focus();
}

function speakWarning(reason) {
    window.speechSynthesis.cancel();
    const textToSpeak = "Saavdhaan! Yeh fraud ho sakta hai. " + reason;
    const utterance = new SpeechSynthesisUtterance(textToSpeak);
    utterance.lang = 'hi-IN';
    utterance.rate = 0.8;
    window.speechSynthesis.speak(utterance);
}

checkBtn.addEventListener('click', async () => {
    const text = messageInput.value.trim();
    
    if (!text) {
        alert('Please paste a message or click "Fill Selected Text".');
        return;
    }

    resultBanner.classList.add('hidden');
    reassuranceScreen.classList.add('hidden');
    errorBanner.classList.add('hidden');
    loadingIndicator.classList.remove('hidden');
    checkBtn.disabled = true;

    try {
        const response = await fetch('http://localhost:3000/api/analyze', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ text })
        });

        const data = await response.json();
        
        loadingIndicator.classList.add('hidden');
        checkBtn.disabled = false;

        if (!response.ok) {
            errorBanner.classList.remove('hidden');
            errorMessage.textContent = data.error || 'Something went wrong.';
            return;
        }

        resultBanner.classList.remove('hidden');
        
        // Apply colors based on python response
        if (data.color === "red") {
            resultBanner.style.background = "linear-gradient(145deg, #fff0f0, #ffe6e6)";
            resultBanner.style.borderColor = "#ff3b30";
            resultVerdict.style.color = "#d9261c";
        } else if (data.color === "orange") {
            resultBanner.style.background = "linear-gradient(145deg, #fffaf0, #ffebd6)";
            resultBanner.style.borderColor = "#ff9500";
            resultVerdict.style.color = "#cc7700";
        } else {
            resultBanner.style.background = "linear-gradient(145deg, #f0fff4, #e6ffe6)";
            resultBanner.style.borderColor = "#34c759";
            resultVerdict.style.color = "#248a3d";
        }

        resultVerdict.textContent = data.verdict;
        resultScore.textContent = `Score: ${data.score}/100`;
        resultCategory.textContent = data.category_hindi;
        resultReason.textContent = data.hindi_warning;
        
        // Fetch family number from Firebase backend
        let familyNumber = "";
        try {
            const profileRes = await fetch('http://localhost:3000/api/profile');
            if (profileRes.ok) {
                const profileData = await profileRes.json();
                if (profileData.familyNumber) {
                    // Remove any +, -, or spaces from the number to make it wa.me compatible
                    familyNumber = profileData.familyNumber.replace(/[\+\-\s]/g, "");
                }
            }
        } catch (e) { console.error("Could not fetch profile", e); }

        // Dynamically create accurate WhatsApp link
        const scamAlertMsg = `🚨 *SCAM ALERT!* 🚨\nSomeone sent this suspicious message to me:\n"${text.substring(0, 60)}..."\n\n*Risk Score:* ${data.score}/100\n*Category:* ${data.category_hindi}\n\nWhat should I do?`;
        whatsappBtn.href = `https://wa.me/${familyNumber}?text=${encodeURIComponent(scamAlertMsg)}`;
        
        lastWarningReason = data.hindi_warning;
        
        // Only auto-speak if it's high risk
        if (data.score >= 45) {
            speakWarning(data.hindi_warning);
        }

    } catch (error) {
        console.error('Error:', error);
        loadingIndicator.classList.add('hidden');
        checkBtn.disabled = false;
        errorBanner.classList.remove('hidden');
        errorMessage.textContent = 'Could not connect to the local server.';
    }
});

replayVoiceBtn.addEventListener('click', () => {
    speakWarning(lastWarningReason);
});

ignoreBtn.addEventListener('click', () => {
    resetUI();
});

resetHelpBtn.addEventListener('click', resetUI);

// --- AUTO SCAN FOR GMAIL ---
let lastScannedText = "";

function checkForOpenEmail() {
    // Gmail email bodies typically use the classes 'a3s' and 'aiL'
    const emailBodies = document.querySelectorAll('.a3s.aiL');
    if (emailBodies.length > 0) {
        let fullText = "";
        emailBodies.forEach(body => {
            // Check if the email body is visible on screen
            if (body.offsetParent !== null) { 
                fullText += body.innerText + "\n";
            }
        });
        
        fullText = fullText.trim();
        
        // Only scan if it's a new email and has a reasonable length
        if (fullText && fullText.length > 20 && fullText !== lastScannedText) {
            lastScannedText = fullText;
            
            // Populate the text area
            messageInput.value = fullText;
            
            // Open the slider so the user sees the scan happening
            extensionContainer.classList.add('open');
            
            // Trigger the scan
            checkBtn.click();
        }
    }
}

// Check the DOM every 2 seconds for a newly opened email
setInterval(checkForOpenEmail, 2000);

