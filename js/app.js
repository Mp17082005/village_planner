// Main application entry point

// Import functionality from modules
import { 
    initMap, 
    searchLocation, 
    setMapLocation, 
    toggleMapLayer, 
    addCommentMarker,
    associateDrawingWithProposal,
    showProposalOnMap,
    landUseType
} from './modules/map.js';

import {
    initNavigation,
    showVotingSection,
    addProposalToVotingUI,
    updateCountdownTimers
} from './modules/navigation.js';

import {
    initDatabase,
    saveMapData,
    loadMapData,
    loadProposals,
    exportGeoJSON,
    importGeoJSON,
    syncData
} from './modules/database.js';

import {
    submitProposal,
    voteOnProposal,
    commentOnProposal,
    updateProposalStatus,
    evaluateProposal,
    captureMapSnippet,
    activateProposal
} from './modules/proposals.js';

import {
    checkConnectionStatus,
    getCurrentUser,
    generateProposalPDF,
    sendProposalEmail
} from './modules/utils.js';

import {
    initChatbot
} from './modules/chatbot.js';

// Import translation functionality
import {
    initTranslation,
    translateUI,
    translateText,
    updateChatbotTranslation,
    getCurrentLanguage
} from './modules/translation.js';

// Initialize Bootstrap modals
let proposalModal, drawingPropertiesModal, errorModal;

// App initialization
document.addEventListener('DOMContentLoaded', function() {
    // Check if user is logged in
    const user = getCurrentUser();
    if (!user) {
        window.location.href = 'login.html';
        return;
    }

    // Initialize core components
    initMap();
    initNavigation();
    initEventListeners();
    initDatabase();
    checkConnectionStatus();
    initChatbot();
    
    // Initialize any libraries
    initLibraries();
    
    // Initialize modals
    initModals();
    
    // Initialize translation system
    initTranslation();
    
    // Listen for chatbot open/close to update translations
    document.querySelector('.chatbot-trigger')?.addEventListener('click', function() {
        // Short delay to ensure chatbot is fully opened
        setTimeout(updateChatbotTranslation, 300);
    });
});

// Initialize third-party libraries
function initLibraries() {
    // Initialize EmailJS if available
    if (window.emailjs) {
        try {
            window.emailjs.init("user_placeholder");
            console.log('EmailJS initialized');
        } catch (error) {
            console.error('EmailJS initialization error:', error);
        }
    }
}

// Initialize Bootstrap modals
function initModals() {
    proposalModal = new bootstrap.Modal(document.getElementById('proposal-modal'));
    drawingPropertiesModal = new bootstrap.Modal(document.getElementById('drawing-properties-modal'));
    errorModal = new bootstrap.Modal(document.getElementById('error-modal'));
    // Initialize photo capture modal
    new bootstrap.Modal(document.getElementById('photo-capture-modal'));
    // Initialize photo fullsize modal
    new bootstrap.Modal(document.getElementById('photo-fullsize-modal'));
}

// Initialize event listeners
function initEventListeners() {
    // Home section buttons
    document.getElementById('home-create-proposal').addEventListener('click', function() {
        proposalModal.show();
    });
    
    document.getElementById('home-voting').addEventListener('click', function() {
        showVotingSection();
    });
    
    // Proposal form submission
    document.getElementById('proposal-form').addEventListener('submit', function(e) {
        e.preventDefault();
        submitProposal();
    });
    
    // Also add a click event for the submit button
    document.getElementById('btn-submit-proposal').addEventListener('click', function() {
        submitProposal();
    });
    
    // Search functionality
    document.getElementById('search-button').addEventListener('click', function() {
        searchLocation();
    });
    
    document.getElementById('search-box').addEventListener('keypress', function(e) {
        if (e.key === 'Enter') {
            searchLocation();
        }
    });
    
    // Land use selector
    document.getElementById('landUseSelector').addEventListener('change', function() {
        window.landUseType = this.value;
    });
    
    // Map layer toggle
    document.querySelectorAll('input[name="mapLayer"]').forEach(input => {
        input.addEventListener('change', function() {
            toggleMapLayer(this.value);
        });
    });
    
    // Tool buttons
    document.getElementById('btn-save').addEventListener('click', function() {
        if (window.currentProposalId) {
            captureMapSnippet(window.currentProposalId);
        } else {
            showError('Please create a proposal first before saving the drawing.');
        }
    });
    
    document.getElementById('btn-export').addEventListener('click', exportGeoJSON);
    document.getElementById('btn-import').addEventListener('change', importGeoJSON);
    document.getElementById('btn-sync').addEventListener('click', syncData);
    
    // Check and update proposal status periodically
    updateProposalStatus(); // Initial check
    
    // Update proposal status every minute
    setInterval(updateProposalStatus, 60000);
    
    // Update countdown timers every second for active proposals
    setInterval(updateCountdownTimers, 1000);
}

// Show error message
function showError(message) {
    document.getElementById('error-message').textContent = message;
    errorModal.show();
}

// Make functions available globally
window.searchLocation = searchLocation;
window.setMapLocation = setMapLocation;
window.toggleMapLayer = toggleMapLayer;
window.addCommentMarker = addCommentMarker;
window.submitProposal = submitProposal;
window.showVotingSection = showVotingSection;
window.voteOnProposal = voteOnProposal;
window.commentOnProposal = commentOnProposal;
window.showProposalOnMap = showProposalOnMap;
window.exportGeoJSON = exportGeoJSON;
window.importGeoJSON = importGeoJSON;
window.syncData = syncData;
window.generateProposalPDF = generateProposalPDF;
window.sendProposalEmail = sendProposalEmail;
window.activateProposal = activateProposal;
window.translateText = translateText;
window.getCurrentLanguage = getCurrentLanguage;

// Function to show a photo in full size
window.showPhotoFullsize = function(photoUrl) {
    if (!photoUrl) return;
    
    // Set the image source in the fullsize modal
    document.getElementById('fullsize-photo').src = photoUrl;
    
    // Show the modal
    const fullsizeModal = new bootstrap.Modal(document.getElementById('photo-fullsize-modal'));
    fullsizeModal.show();
}; 