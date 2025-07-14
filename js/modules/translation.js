// Translation module for Village Planner

// Dictionary for Hindi translations
const translations = {
    // Navbar
    "Village Planner": "ग्राम योजनाकार",
    "Home": "होम",
    "Map": "नक्शा",
    "Loading...": "लोड हो रहा है...",
    "Logout": "लॉग आउट",

    // Home page
    "Welcome to Village Planner": "ग्राम योजनाकार में आपका स्वागत है",
    "Create a Proposal": "प्रस्ताव बनाएं",
    "Create a new development proposal for your village. Share your ideas for improving community infrastructure and resources.": "अपने गांव के लिए एक नया विकास प्रस्ताव बनाएं। सामुदायिक बुनियादी ढांचे और संसाधनों में सुधार के लिए अपने विचार साझा करें।",
    "Create Proposal": "प्रस्ताव बनाएं",
    "Voting": "मतदान",
    "View and vote on existing proposals. Your opinion matters in shaping the future of your village.": "मौजूदा प्रस्तावों पर देखें और वोट करें। आपकी राय आपके गांव के भविष्य को आकार देने में महत्वपूर्ण है।",
    "View Proposals to Vote": "मतदान के लिए प्रस्ताव देखें",
    
    // Map section
    "Planning Tools": "नियोजन उपकरण",
    "Land Use Types": "भूमि उपयोग प्रकार",
    "Agriculture": "कृषि",
    "Housing": "आवास",
    "Community Center": "सामुदायिक केंद्र",
    "Commercial": "वाणिज्यिक",
    "School": "स्कूल",
    "Health Facility": "स्वास्थ्य सुविधा",
    "Water Source": "जल स्रोत",
    "Park/Open Space": "पार्क/खुला स्थान",
    "Road/Path": "सड़क/पथ",
    "Map Layers": "नक्शा परतें",
    "Street Map": "सड़क नक्शा",
    "Satellite": "उपग्रह",
    "Data Management": "डेटा प्रबंधन",
    "Export": "निर्यात",
    "Import": "आयात",
    "Sync": "सिंक",
    "Feedback": "प्रतिक्रिया",
    "Add Comment": "टिप्पणी जोड़ें",
    "Vote on Proposal": "प्रस्ताव पर वोट करें",
    "Search": "खोज",
    "Search for your village (e.g., Village, District, State, India)": "अपने गांव की खोज करें (उदाहरण: गांव, जिला, राज्य, भारत)",
    "Polygon": "बहुभुज",
    "Rectangle": "आयत",
    "Line": "रेखा",
    "Marker": "मार्कर",
    "Edit": "संपादित करें",
    "Delete": "हटाएं",
    "Style": "शैली",
    "Save": "सहेजें",
    
    // Proposal modal
    "Create New Development Proposal": "नया विकास प्रस्ताव बनाएं",
    "Title": "शीर्षक",
    "Type": "प्रकार",
    "Select type...": "प्रकार चुनें...",
    "Description": "विवरण",
    "Add a detailed description of your proposal": "अपने प्रस्ताव का विस्तृत विवरण जोड़ें",
    "Required Steps": "आवश्यक चरण",
    "Draw on Map": "नक्शे पर ड्रा करें",
    "Upload Photos": "फोटो अपलोड करें",
    "Cancel": "रद्द करें",
    "Submit": "जमा करें",
    
    // Chatbot
    "Village Planning Assistant": "ग्राम नियोजन सहायक",
    "Type your message...": "अपना संदेश लिखें...",
    "Send": "भेजें",
    "How can I help you with village planning today?": "आज मैं आपकी ग्राम नियोजन में कैसे मदद कर सकता हूं?"
};

// Selected language (default is English)
let currentLanguage = 'english';

// Function to translate the entire UI
export function translateUI(language) {
    currentLanguage = language;
    localStorage.setItem('village_language', language);
    
    if (language === 'hindi') {
        // Translate all text content
        document.querySelectorAll('[data-translate]').forEach(element => {
            const key = element.getAttribute('data-translate');
            if (translations[key]) {
                element.textContent = translations[key];
            }
        });
        
        // Translate placeholders
        document.querySelectorAll('[data-translate-placeholder]').forEach(element => {
            const key = element.getAttribute('data-translate-placeholder');
            if (translations[key]) {
                element.setAttribute('placeholder', translations[key]);
            }
        });
        
        // For elements that don't have data-translate attribute yet, we can check their textContent
        document.querySelectorAll('a, button, h1, h2, h3, h4, h5, h6, p, label, span, option, li').forEach(element => {
            // Skip if element already has data-translate or is manually handled
            if (element.hasAttribute('data-translate') || element.hasAttribute('data-no-translate')) {
                return;
            }
            
            const text = element.textContent.trim();
            if (translations[text]) {
                // Store original text if not already stored
                if (!element.hasAttribute('data-original-text')) {
                    element.setAttribute('data-original-text', text);
                }
                element.textContent = translations[text];
            }
        });
    } else {
        // Revert to English
        document.querySelectorAll('[data-translate]').forEach(element => {
            const key = element.getAttribute('data-translate');
            element.textContent = key;
        });
        
        document.querySelectorAll('[data-translate-placeholder]').forEach(element => {
            const key = element.getAttribute('data-translate-placeholder');
            element.setAttribute('placeholder', key);
        });
        
        // Restore original text for auto-detected elements
        document.querySelectorAll('[data-original-text]').forEach(element => {
            element.textContent = element.getAttribute('data-original-text');
        });
    }
    
    // Update the language toggle button text
    const langToggleBtn = document.getElementById('language-toggle');
    if (langToggleBtn) {
        langToggleBtn.textContent = language === 'hindi' ? 'English' : 'हिंदी';
    }
}

// Function to translate a specific string
export function translateText(text) {
    if (currentLanguage === 'hindi' && translations[text]) {
        return translations[text];
    }
    return text;
}

// Function to initialize the translation system
export function initTranslation() {
    // Check if there's a saved language preference
    const savedLanguage = localStorage.getItem('village_language') || 'english';
    
    // Apply the saved language
    translateUI(savedLanguage);
    
    // Add click event for language toggle
    document.getElementById('language-toggle').addEventListener('click', function() {
        const newLanguage = currentLanguage === 'english' ? 'hindi' : 'english';
        translateUI(newLanguage);
    });
    
    console.log('Translation system initialized');
}

// Function to update the chatbot messages
export function updateChatbotTranslation() {
    // Get chatbot messages container
    const chatMessages = document.querySelector('.chatbot-messages');
    if (!chatMessages) return;
    
    // Get all bot messages
    const botMessages = chatMessages.querySelectorAll('.bot-message .message-bubble');
    
    botMessages.forEach(message => {
        const text = message.textContent.trim();
        
        // Only translate if language is Hindi and we have a translation
        if (currentLanguage === 'hindi' && translations[text]) {
            // Store original message if not already stored
            if (!message.hasAttribute('data-original-message')) {
                message.setAttribute('data-original-message', text);
            }
            message.textContent = translations[text];
        } else if (currentLanguage === 'english' && message.hasAttribute('data-original-message')) {
            // Restore original message when switching back to English
            message.textContent = message.getAttribute('data-original-message');
        }
    });
}

// Export the current language getter
export function getCurrentLanguage() {
    return currentLanguage;
} 