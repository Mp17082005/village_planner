// Chatbot Module - Using Google Gemini API

// Gemini API configuration
const GEMINI_API_KEY = 'AIzaSyD-9iMvrlgPkvgUB_v1rxG708SGIYsJ6ok';
const GEMINI_API_URL = 'https://generativelanguage.googleapis.com/v1beta/models/gemini-pro:generateContent';

// Chat history for context
let chatHistory = [];

// Initialize the chatbot UI
export function initChatbot() {
    // Get DOM elements
    const chatbotTrigger = document.getElementById('chatbot-trigger');
    const chatbotContainer = document.querySelector('.chatbot-container');
    const chatbotMinimize = document.getElementById('chatbot-minimize');
    const chatbotClose = document.getElementById('chatbot-close');
    const chatbotInput = document.getElementById('chatbot-input-text');
    const chatbotSend = document.getElementById('chatbot-send');
    const chatbotMessages = document.getElementById('chatbot-messages');

    // Show chatbot by default
    setTimeout(() => {
        chatbotContainer.classList.add('active');
        showQuickSuggestions();
    }, 1500);

    // Toggle chatbot visibility
    chatbotTrigger.addEventListener('click', () => {
        chatbotContainer.classList.toggle('active');
        chatbotInput.focus();
        
        // Show quick suggestions if this is a new conversation
        if (chatHistory.length <= 1) {
            showQuickSuggestions();
        }
    });

    // Minimize chatbot
    chatbotMinimize.addEventListener('click', () => {
        chatbotContainer.classList.toggle('minimized');
    });

    // Close chatbot
    chatbotClose.addEventListener('click', () => {
        chatbotContainer.classList.remove('active');
    });

    // Send message on button click
    chatbotSend.addEventListener('click', () => {
        sendMessage();
    });

    // Send message on Enter key
    chatbotInput.addEventListener('keypress', (e) => {
        if (e.key === 'Enter') {
            sendMessage();
        }
    });

    // Function to send user message
    function sendMessage() {
        const messageText = chatbotInput.value.trim();
        if (messageText === '') return;

        // Add user message to chat
        addUserMessage(messageText);
        
        // Clear input
        chatbotInput.value = '';
        
        // Show typing indicator
        showTypingIndicator();
        
        // Remove quick suggestions if present
        removeQuickSuggestions();
        
        // Check for predefined responses first
        const predefinedResponse = checkPredefinedResponses(messageText);
        
        if (predefinedResponse) {
            // Use predefined response
            setTimeout(() => {
                addBotMessage(predefinedResponse);
                // Add new quick suggestions
                showRelatedSuggestions(messageText);
            }, 1000);
        } else {
            // Process message with Gemini API
            processMessageWithGemini(messageText);
        }
    }
    
    // Initialize the first bot message
    addChatHistoryEntry('model', "Hello! I'm your Village Planner Assistant. How can I help you today?");
}

// Add a user message to the chat
function addUserMessage(message) {
    const chatbotMessages = document.getElementById('chatbot-messages');
    
    const messageElement = document.createElement('div');
    messageElement.className = 'chat-message user-message';
    
    messageElement.innerHTML = `
        <div class="message-avatar">
            <i class="fas fa-user"></i>
        </div>
        <div class="message-content">
            <p>${message}</p>
        </div>
    `;
    
    chatbotMessages.appendChild(messageElement);
    
    // Scroll to bottom
    chatbotMessages.scrollTop = chatbotMessages.scrollHeight;
    
    // Add to chat history
    chatHistory.push({ role: 'user', content: message });
}

// Add a bot message to the chat
function addBotMessage(message) {
    const chatbotMessages = document.getElementById('chatbot-messages');
    
    // Remove typing indicator if present
    const typingIndicator = document.querySelector('.chatbot-typing');
    if (typingIndicator) {
        typingIndicator.remove();
    }
    
    const messageElement = document.createElement('div');
    messageElement.className = 'chat-message bot-message';
    
    // Store the original message for potential translation
    const messageToDisplay = message;
    
    // Save original message for translation purposes
    messageElement.setAttribute('data-original-message', message);
    
    messageElement.innerHTML = `
        <div class="message-avatar">
            <i class="fas fa-robot"></i>
        </div>
        <div class="message-content">
            <p class="message-bubble">${messageToDisplay}</p>
        </div>
    `;
    
    chatbotMessages.appendChild(messageElement);
    
    // Scroll to bottom
    chatbotMessages.scrollTop = chatbotMessages.scrollHeight;
    
    // Add to chat history
    chatHistory.push({ role: 'model', content: message });
    
    // Check if we need to translate this message (if we're in Hindi mode)
    if (window.getCurrentLanguage && window.getCurrentLanguage() === 'hindi') {
        if (window.translateText) {
            // Try to translate the message
            const translated = window.translateText(message);
            if (translated !== message) {
                const messageBubble = messageElement.querySelector('.message-bubble');
                messageBubble.textContent = translated;
            }
        }
    }
}

// Show typing indicator while waiting for response
function showTypingIndicator() {
    const chatbotMessages = document.getElementById('chatbot-messages');
    
    const typingElement = document.createElement('div');
    typingElement.className = 'chatbot-typing';
    
    typingElement.innerHTML = `
        <div class="message-avatar">
            <i class="fas fa-robot"></i>
        </div>
        <div class="typing-indicator">
            <div class="typing-dot"></div>
            <div class="typing-dot"></div>
            <div class="typing-dot"></div>
        </div>
    `;
    
    chatbotMessages.appendChild(typingElement);
    
    // Scroll to bottom
    chatbotMessages.scrollTop = chatbotMessages.scrollHeight;
}

// Prepare context from chat history
function prepareContextFromHistory() {
    let context = `You are the Village Planner Assistant, an AI helper that assists users with questions about the Village Planner application and village development topics.

Village Planner is a digital tool designed to help villagers participate in planning their village's development through interactive maps and collaborative planning features. The application has the following features:

1. User Authentication: Secure login system where each villager has a unique ID and password
2. Interactive Map: Users can search for locations, draw on maps, and mark areas for different land uses
3. Land Use Planning: Mark areas for agriculture, housing, community centers, schools, and more
4. Proposal System: Create, view, and vote on development proposals
5. Resource Management: Document water sources, infrastructure, and agricultural lands
6. Community Input: Capture feedback and local knowledge from community members
7. Drawing Tools: Users can draw polygons, rectangles, lines, and place markers on the map
8. Photo Capture: Take photos and associate them with proposals
9. Offline Capability: Works without internet connection with data synchronization when online

You should also provide helpful information on village development topics like:
- Agriculture and farming practices relevant to village planning
- Crop planning and land use for different types of crops
- Water resource management for agriculture
- Community planning for farming activities
- Sustainable agricultural practices
- How to plan crop growing areas using the map tools

Your job is to provide helpful, accurate, and concise responses to user queries about using the application, village planning concepts, agricultural practices, or technical support. If you receive questions completely unrelated to village planning, agriculture, or the application, politely inform the user that you're focused on helping with village planning and related topics.

IMPORTANT INSTRUCTIONS FOR HANDLING QUESTIONS:
1. For questions about the Village Planner application: Provide specific, step-by-step instructions.
2. For questions about agriculture, crops, or farming: Provide helpful information as it relates to village planning and land use.
3. For questions somewhat related to villages, rural development, planning, or agriculture: Provide general helpful information.
4. For completely unrelated questions (e.g., about celebrity gossip, unrelated technology): Respond with "I'm focused on helping with village planning, agriculture, and related topics. I don't have information about [topic]. Is there something about village planning or the application I can help you with?"

Here is the conversation so far:

`;
    
    // Only use the last 8 exchanges to avoid token limits
    const recentHistory = chatHistory.slice(-16);
    
    for (const message of recentHistory) {
        const role = message.role === 'user' ? 'User' : 'Assistant';
        context += `${role}: ${message.content}\n`;
    }
    
    return context;
}

// Process the message with Gemini API
async function processMessageWithGemini(message) {
    try {
        // Prepare context from chat history
        const context = prepareContextFromHistory();
        
        // Prepare the request to Gemini API
        const requestUrl = `${GEMINI_API_URL}?key=${GEMINI_API_KEY}`;
        
        const response = await fetch(requestUrl, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json'
            },
            body: JSON.stringify({
                contents: [
                    {
                        parts: [
                            {
                                text: context + `User: ${message}\nAssistant:`
                            }
                        ]
                    }
                ],
                generationConfig: {
                    temperature: 0.7,
                    maxOutputTokens: 800,
                    topP: 0.95,
                    topK: 40
                },
                safetySettings: [
                    {
                        category: "HARM_CATEGORY_HARASSMENT",
                        threshold: "BLOCK_MEDIUM_AND_ABOVE"
                    },
                    {
                        category: "HARM_CATEGORY_HATE_SPEECH",
                        threshold: "BLOCK_MEDIUM_AND_ABOVE"
                    },
                    {
                        category: "HARM_CATEGORY_SEXUALLY_EXPLICIT",
                        threshold: "BLOCK_MEDIUM_AND_ABOVE"
                    },
                    {
                        category: "HARM_CATEGORY_DANGEROUS_CONTENT",
                        threshold: "BLOCK_MEDIUM_AND_ABOVE"
                    }
                ]
            })
        });
        
        const data = await response.json();
        
        if (data.candidates && data.candidates.length > 0 && 
            data.candidates[0].content && data.candidates[0].content.parts && 
            data.candidates[0].content.parts.length > 0) {
            const generatedText = data.candidates[0].content.parts[0].text.trim();
            addBotMessage(generatedText);
            
            // Add related suggestions after a successful response
            setTimeout(() => {
                showRelatedSuggestions(message);
            }, 500);
        } else {
            console.error('Unexpected API response format:', data);
            handleFallbackResponse(message);
        }
    } catch (error) {
        console.error('Error calling Gemini API:', error);
        handleFallbackResponse(message);
    }
}

// Handle fallback responses when API fails
function handleFallbackResponse(message) {
    const lowerMsg = message.toLowerCase();
    
    // Check if the message is related to agriculture/crops
    if (lowerMsg.includes('crop') || lowerMsg.includes('farm') || lowerMsg.includes('agriculture') || 
        lowerMsg.includes('plant') || lowerMsg.includes('grow') || lowerMsg.includes('harvest')) {
        
        addBotMessage("For planning crop areas in your village, you can use the Map tab to draw agricultural zones. Select 'Agriculture' from the Land Use Types dropdown, then use the drawing tools to mark areas for different crops. This helps in organizing village resources efficiently and planning seasonal farming activities.");
    } 
    // Check if it's related to village planning
    else if (lowerMsg.includes('village') || lowerMsg.includes('plan') || lowerMsg.includes('community') || 
             lowerMsg.includes('development') || lowerMsg.includes('map')) {
             
        addBotMessage("The Village Planner application can help you with that. You can create proposals, draw on maps, and collaborate with other villagers for better planning. Would you like to know more about a specific feature?");
    }
    // Default fallback for unrelated questions
    else {
        addBotMessage("I'm focused on helping with village planning, agriculture, and related topics. I don't have information about this specific topic. Is there something about village planning or the application I can help you with?");
    }
    
    // Show related suggestions after fallback
    setTimeout(() => {
        showRelatedSuggestions(message);
    }, 500);
}

// Handle errors gracefully
function handleApiError(error) {
    console.error('Gemini API Error:', error);
    addBotMessage("I'm having trouble connecting to my knowledge base. Please check your internet connection and try again.");
}

// Add entry to chat history without displaying it
function addChatHistoryEntry(role, content) {
    chatHistory.push({ role, content });
}

// Show quick suggestions
function showQuickSuggestions() {
    const suggestionsHTML = `
        <div class="quick-suggestions">
            <p class="suggestions-title">Quick questions you can ask:</p>
            <div class="suggestions-container">
                <button class="suggestion-btn">How do I create a proposal?</button>
                <button class="suggestion-btn">How do I draw on the map?</button>
                <button class="suggestion-btn">How to plan agricultural areas?</button>
                <button class="suggestion-btn">How to grow crops?</button>
                <button class="suggestion-btn">How to vote on proposals?</button>
                <button class="suggestion-btn">Can I use this offline?</button>
            </div>
        </div>
    `;
    
    const chatbotMessages = document.getElementById('chatbot-messages');
    chatbotMessages.insertAdjacentHTML('beforeend', suggestionsHTML);
    
    // Add event listeners to suggestion buttons
    document.querySelectorAll('.suggestion-btn').forEach(btn => {
        btn.addEventListener('click', function() {
            const question = this.textContent;
            document.getElementById('chatbot-input-text').value = question;
            sendMessage();
        });
    });
}

// Show related suggestions based on user's query
function showRelatedSuggestions(query) {
    // Clean up previous suggestions
    removeQuickSuggestions();
    
    let suggestions = [];
    const lowerQuery = query.toLowerCase();
    
    // Agriculture specific suggestions
    if (lowerQuery.includes('crop') || lowerQuery.includes('farm') || lowerQuery.includes('grow') || 
        lowerQuery.includes('agriculture') || lowerQuery.includes('harvest') || lowerQuery.includes('plant')) {
        suggestions = [
            'How to plan crop rotation?',
            'Water management for crops',
            'How to mark agricultural zones?',
            'Best practices for sustainable farming'
        ];
    }
    // Proposal specific suggestions
    else if (lowerQuery.includes('proposal')) {
        suggestions = [
            'How do I vote on proposals?',
            'How to edit my proposal?',
            'How long does voting last?',
            'How to add photos to a proposal?'
        ];
    } 
    // Map and drawing specific suggestions
    else if (lowerQuery.includes('map') || lowerQuery.includes('draw')) {
        suggestions = [
            'How to change map style?',
            'How to save my drawings?',
            'Can I edit existing drawings?',
            'How to mark agricultural zones?'
        ];
    } 
    // Voting specific suggestions
    else if (lowerQuery.includes('vote') || lowerQuery.includes('voting')) {
        suggestions = [
            'How are votes counted?',
            'When do proposals close?',
            'Can I change my vote?',
            'How to see voting results?'
        ];
    } 
    // Offline/sync specific suggestions
    else if (lowerQuery.includes('offline') || lowerQuery.includes('sync')) {
        suggestions = [
            'How to sync my data?',
            'Will my work be saved offline?',
            'How to export my data?',
            'Can I work offline in remote areas?'
        ];
    }
    // Default suggestions
    else {
        suggestions = [
            'How do I create a proposal?',
            'How to use the drawing tools?',
            'How to plan agricultural areas?',
            'Can I take photos for my proposal?'
        ];
    }
    
    // Create the suggestions HTML
    const suggestionsHTML = `
        <div class="quick-suggestions related-suggestions">
            <p class="suggestions-title">You might also want to know:</p>
            <div class="suggestions-container">
                ${suggestions.map(s => `<button class="suggestion-btn">${s}</button>`).join('')}
            </div>
        </div>
    `;
    
    const chatbotMessages = document.getElementById('chatbot-messages');
    chatbotMessages.insertAdjacentHTML('beforeend', suggestionsHTML);
    
    // Add event listeners to suggestion buttons
    document.querySelectorAll('.suggestion-btn').forEach(btn => {
        btn.addEventListener('click', function() {
            const question = this.textContent;
            document.getElementById('chatbot-input-text').value = question;
            sendMessage();
        });
    });
}

// Remove quick suggestions
function removeQuickSuggestions() {
    document.querySelectorAll('.quick-suggestions').forEach(el => {
        el.remove();
    });
}

// Check for predefined responses
function checkPredefinedResponses(message) {
    // Convert to lowercase for case-insensitive matching
    const lowerMsg = message.toLowerCase();
    
    // Predefined responses for common questions
    const responses = {
        // General questions
        'hello': 'Hello! How can I help you with the Village Planner today?',
        'hi': 'Hi there! How can I assist you with the Village Planner application?',
        'help': 'I can help you with creating proposals, using the map tools, voting on village development plans, agriculture planning, and more. What would you like to know about?',
        
        // App functionality questions
        'how do i create a proposal': 'To create a proposal, click on the "Create Proposal" button on the home screen. Fill in the title, type, and description, and choose whether you want to draw on the map or take photos for your proposal. Then click "Create Proposal" to submit it.',
        'how do i draw on the map': 'To draw on the map, go to the Map tab and use the drawing tools at the bottom of the screen. You can draw polygons, rectangles, lines, or place markers. Select a land use type from the panel on the right before drawing.',
        'how to vote on proposals': 'To vote on proposals, go to the home screen and click "View Proposals to Vote". You\'ll see a list of active proposals. Click on one and use the thumbs up/down buttons to cast your vote.',
        
        // Agriculture and crop questions
        'how to grow crops': 'For planning crop cultivation areas in your village, use the Map tab to draw agricultural zones. Select "Agriculture" from the Land Use Types dropdown, then use the drawing tools to mark areas for different crops. Consider factors like soil type, water access, and sunlight. The Village Planner helps you document and share these plans with your community.',
        
        'how to plan crop rotation': 'Crop rotation is important for soil health. In Village Planner, you can create multiple agricultural proposals for different seasons. Draw your fields on the map, then create separate proposals for each season\'s planting plan. This helps visualize how crops will rotate throughout the year.',
        
        'best crops to grow': 'The best crops depend on your village\'s climate, soil, and water availability. Use Village Planner to mark different agricultural zones based on these conditions. Create proposals to discuss with other villagers which crops are most suitable for each area. You can also document traditional farming knowledge by adding comments to specific areas on the map.',
        
        'sustainable farming': 'To plan sustainable farming in your village, use the Village Planner to map water sources, mark erosion-prone areas, and designate zones for different farming practices. Create proposals for community composting sites or shared equipment facilities. The collaborative features allow villagers to contribute traditional sustainable practices.',
        
        'water management for crops': 'Water management is crucial for agriculture. Use the Map tab to mark water sources like wells, ponds, and irrigation channels. Draw agricultural zones near water sources, and create proposals for water conservation methods. You can document seasonal water availability and plan crop selection accordingly.',
        
        'organic farming': 'To implement organic farming in your village, use Village Planner to designate areas for organic practices. Create proposals for natural composting sites, map areas for beneficial insects and pollinators, and document traditional organic methods. You can share these plans with other villagers to build consensus on organic farming initiatives.',
        
        'community farming': 'For community farming projects, create a proposal specifying shared agricultural land. Use the mapping tools to designate community garden plots, communal equipment storage, and processing areas. The voting system helps build consensus on how to manage these shared resources.',
        
        'seasonal crop planning': 'Use Village Planner to create seasonal crop plans. Draw agricultural zones on the map and create separate proposals for different growing seasons. This helps visualize crop rotation and resource allocation throughout the year. You can also document traditional knowledge about planting times specific to your region.'
    };
    
    // Check for exact matches
    for (const [key, value] of Object.entries(responses)) {
        if (lowerMsg === key) {
            return value;
        }
    }
    
    // Check for partial matches - prioritize more specific/longer matches
    let bestMatch = null;
    let bestMatchLength = 0;
    
    for (const [key, value] of Object.entries(responses)) {
        if (lowerMsg.includes(key) && key.length > bestMatchLength) {
            bestMatch = value;
            bestMatchLength = key.length;
        }
    }
    
    return bestMatch;
} 