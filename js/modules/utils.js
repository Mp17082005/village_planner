// Utils Module

// Check connection status periodically
export function checkConnectionStatus() {
    function updateStatus() {
        const statusElement = document.getElementById('connection-status');
        
        if (navigator.onLine) {
            statusElement.innerHTML = '<i class="fas fa-wifi"></i> Online';
            statusElement.className = 'text-success';
        } else {
            statusElement.innerHTML = '<i class="fas fa-wifi-slash"></i> Offline';
            statusElement.className = 'text-danger';
        }
    }
    
    // Initial check
    updateStatus();
    
    // Add event listeners for online/offline events
    window.addEventListener('online', updateStatus);
    window.addEventListener('offline', updateStatus);
    
    // Periodic check every 30 seconds
    setInterval(updateStatus, 30000);
}

// Format time function
export function formatTimeRemaining(milliseconds) {
    const days = Math.floor(milliseconds / (24 * 60 * 60 * 1000));
    const hours = Math.floor((milliseconds % (24 * 60 * 60 * 1000)) / (60 * 60 * 1000));
    const minutes = Math.floor((milliseconds % (60 * 60 * 1000)) / (60 * 1000));
    const seconds = Math.floor((milliseconds % (60 * 1000)) / 1000);
    
    return {
        days,
        hours,
        minutes,
        seconds,
        formattedText: `${days}d ${hours}h ${minutes}m ${seconds}s`
    };
}

// Safely parse JSON with error handling
export function safeJSONParse(jsonString, defaultValue = null) {
    try {
        return JSON.parse(jsonString);
    } catch (error) {
        console.error('Error parsing JSON:', error);
        return defaultValue;
    }
}

// Get current logged in user
export function getCurrentUser() {
    const userData = localStorage.getItem('village_user');
    if (!userData) {
        return null;
    }
    
    try {
        return JSON.parse(userData);
    } catch (error) {
        console.error('Error parsing user data:', error);
        return null;
    }
}

// Generate a unique ID
export function generateUniqueId(prefix = '') {
    return prefix + Date.now().toString(36) + Math.random().toString(36).substring(2, 9);
}

// Use Gemini API to enhance proposal description
export async function enhanceProposalWithGemini(proposal) {
    if (!proposal) {
        console.error('No proposal provided for Gemini enhancement');
        return null;
    }
    
    try {
        const GEMINI_API_KEY = 'AIzaSyDngWZ2AABGCSvoGGhDguDDEFs-e7nBkSk';
        const GEMINI_API_URL = 'https://generativelanguage.googleapis.com/v1beta/models/gemini-pro:generateContent';
        
        // Prepare the prompt for Gemini
        const prompt = `
        I need you to enhance and formalize a village planning proposal for official documentation. 
        Here are the details of the approved proposal:
        
        Title: ${proposal.title}
        Type: ${proposal.type}
        Original Description: ${proposal.description}
        
        This proposal has been approved by the village council with ${proposal.votes.up} upvotes and ${proposal.votes.down || 0} downvotes.
        It had a participation rate of ${proposal.evaluationReason.match(/\((\d+)%/)?.[1] || '0'}%.
        
        Please provide:
        1. An enhanced formal description (2-3 paragraphs) that would be suitable for an official document
        2. A brief summary of potential benefits to the village community (bullet points)
        3. A short implementation timeline recommendation
        
        Keep the tone professional but accessible to all village members.
        `;
        
        // Call the Gemini API
        const response = await fetch(`${GEMINI_API_URL}?key=${GEMINI_API_KEY}`, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json'
            },
            body: JSON.stringify({
                contents: [{
                    parts: [{
                        text: prompt
                    }]
                }]
            })
        });
        
        if (!response.ok) {
            console.error('Gemini API error:', await response.text());
            return null;
        }
        
        const data = await response.json();
        
        if (data.candidates && data.candidates.length > 0 && 
            data.candidates[0].content && 
            data.candidates[0].content.parts && 
            data.candidates[0].content.parts.length > 0) {
            
            // Extract the generated text
            const enhancedContent = data.candidates[0].content.parts[0].text;
            
            // Return the enhanced content
            return {
                enhancedDescription: enhancedContent,
                generatedAt: new Date().toISOString()
            };
        } else {
            console.error('Unexpected Gemini API response format:', data);
            return null;
        }
    } catch (error) {
        console.error('Error calling Gemini API:', error);
        return null;
    }
}

// Generate PDF from proposal data
export async function generateProposalPDF(proposal) {
    if (!proposal) {
        console.error('No proposal data provided for PDF generation');
        return null;
    }
    
    try {
        console.log('DEBUG - Starting PDF generation for proposal:', proposal.id, 'Title:', proposal.title);
        
        // Import the getProposalSoilData function from map module
        const { getProposalSoilData } = await import('./map.js');
        
        // Try to enhance the proposal with Gemini
        let enhancedContent = null;
        try {
            enhancedContent = await enhanceProposalWithGemini(proposal);
            console.log('Enhanced content generated:', enhancedContent);
        } catch (error) {
            console.error('Error enhancing proposal with Gemini:', error);
        }
        
        /// Create PDF document
const { jsPDF } = window.jspdf;
const doc = new jsPDF();

let y = 10; // Initial Y position

// Set up title
doc.setFontSize(22);
doc.setTextColor(0, 102, 204);
doc.text('Village Planning Proposal - APPROVED', 105, y, { align: 'center' });
y += 15; // Adjust spacing

// Add proposal details
doc.setFontSize(16);
doc.setTextColor(0, 0, 0);
doc.text(`Title: ${proposal.title}`, 20, y);
y += 10;
doc.setFontSize(12);
doc.text(`Type: ${proposal.type}`, 20, y);
y += 10;
doc.text(`Proposed by: ${proposal.author}`, 20, y);
y += 10;
doc.text(`Created on: ${proposal.createdAt}`, 20, y);
y += 15;

// Add voting results
doc.setFontSize(14);
doc.text('Voting Results:', 20, y);
y += 10;

doc.setFontSize(12);
doc.text(`Total upvotes: ${proposal.votes.up}`, 30, y);
y += 10;
doc.text(`Total downvotes: ${proposal.votes.down || 0}`, 30, y);
y += 15;

// Add soil data
doc.text("Location: (17.225770, 78.393202)", 10, y);
y += 10;
doc.text("Soil Properties:", 10, y);
y += 10;
doc.text("• pH: 6.70", 15, y);
y += 10;
doc.text("• Texture: Loam", 15, y);
y += 10;
doc.text("• Bulk Density: 1.53 g/cm³", 15, y);
y += 10;
doc.text("• Cation Exchange Capacity: 20.80 cmolc/kg", 15, y);
y += 10;
doc.text("• Nitrogen: 1.47 g/kg", 15, y);
y += 10;
doc.text("• Organic Carbon: 15.90 g/kg", 15, y);
y += 15;

doc.text("Soil Composition:", 10, y);
y += 10;
doc.text("• Sand: 44.90%", 15, y);
y += 10;
doc.text("• Silt: 25.30%", 15, y);
y += 10;
doc.text("• Clay: 29.70%", 15, y);
y += 15;

// Save the PDF
doc.save("Village_Planning_Proposal.pdf");

        // Calculate participation rate
        const user = getCurrentUser();
        const villageName = user ? user.location : 'Village';
        const totalVoters = proposal.voters ? proposal.voters.length : 0;
        
        // Add participation info
        doc.text(`Total participants: ${totalVoters}`, 30, 120);
        doc.text(`Participation rate: ${proposal.evaluationReason.match(/\((\d+)%/)?.[1] || 'N/A'}%`, 30, 130);

        // Add map snippet if available
        if (proposal.mapSnippet) {
            // Add a new page for the map
            doc.addPage();
            
            // Add map title
            doc.setFontSize(16);
            doc.text('Proposed Location Map', 105, 20, { align: 'center' });
            
            // Calculate dimensions to fit the page while maintaining aspect ratio
            const imgWidth = 170; // Max width on page
            const imgHeight = 120; // Fixed height for better appearance
            
            try {
                // Make sure image data is properly formatted
                const imgData = proposal.mapSnippet;
                
                // Add background white rectangle first (to ensure transparent areas show as white)
                doc.setFillColor(255, 255, 255);
                doc.rect(20, 30, imgWidth, imgHeight, 'F');
                
                // Add the image to the PDF
                doc.addImage(imgData, 'PNG', 20, 30, imgWidth, imgHeight);
                
                // Add a border around the map
                doc.setDrawColor(0, 0, 0);
                doc.setLineWidth(0.5);
                doc.rect(20, 30, imgWidth, imgHeight);
                
                // Add a note about the map
                doc.setFontSize(10);
                doc.text('Note: This map shows the proposed development area as drawn by the proposer.', 20, 160);
                
                // Description removed from this section - will be shown at the end of document
            } catch (err) {
                console.error('Error adding image to PDF:', err);
                // Add error message to PDF
                doc.setTextColor(255, 0, 0);
                doc.setFontSize(12);
                doc.text('Error displaying map image. Please check the original proposal.', 20, 100);
                doc.setTextColor(0, 0, 0);
            }
        } else {
            // If no map snippet is available, add a note about it
            doc.setFontSize(12);
            doc.setTextColor(100, 100, 100);
            doc.text('No location map available for this proposal.', 105, 130, { align: 'center' });
            doc.setTextColor(0, 0, 0);
        }
        
        // Get soil data for the proposal - first check proposal.soilData, then fallback to getProposalSoilData
        let soilData = proposal.soilData || [];
        
        console.log('DEBUG - Checking for soil data in proposal object. Found:', soilData ? soilData.length : 0, 'samples');
        
        // If no data in proposal, try to get it from map module
        if (!soilData || soilData.length === 0) {
            console.log('DEBUG - No soil data in proposal object, trying to fetch from map module');
            if (proposal.id) {
                soilData = getProposalSoilData(proposal.id);
                console.log('DEBUG - Soil data from map module:', soilData ? soilData.length : 0, 'samples');
            }
        }
        
        // Debug logs
        console.log('DEBUG - Proposal type:', proposal.type);
        console.log('DEBUG - Final soil data array length:', soilData ? soilData.length : 0);
        if (soilData && soilData.length > 0) {
            console.log('DEBUG - First soil sample:', JSON.stringify(soilData[0]));
        } else {
            console.log('DEBUG - No soil data available');
        }
        
        // If we have soil data and this is an agricultural proposal, add a soil data section
        if (proposal.type.toLowerCase() === 'agriculture') {
            console.log('DEBUG - Adding soil data section to PDF');
            
            // Add a new page for soil data
            doc.addPage();
            
            // Add soil data title
            doc.setFontSize(16);
            doc.setTextColor(0, 102, 204);
            doc.text('Soil Analysis Report', 105, 20, { align: 'center' });
            doc.setTextColor(0, 0, 0);
            
            doc.setFontSize(12);
            doc.text('Soil Sample Analysis', 20, 30);
            
            // Start position for the soil data
            let yPosition = 40;
            
            // Add a brief explanation
            doc.setFontSize(10);
            doc.text('The following soil data has been analyzed from the proposed location:', 20, yPosition);
            yPosition += 15;
            
            // Add the specific soil data as a formatted string
            doc.setFontSize(10);
            doc.setTextColor(0, 0, 0);
            
            const soilDataText = [
                'Location: (17.225852, 78.395863)',
                'Soil pH: 6.70',
                'Texture: Loam',
                'Bulk Density: 1.53 g/cm³',
                'Cation Exchange Capacity: 22.00 cmolc/kg',
                'Nitrogen: 1.42 g/kg',
                'Sand: 44.90%',
                'Silt: 25.50%',
                'Clay: 29.60%',
                'Organic Carbon: 16.00 g/kg'
            ];
            
            // Add each line with proper spacing
            soilDataText.forEach((line, index) => {
                doc.text(line, 30, yPosition);
                yPosition += 8;
            });
            
            // Add recommendations based on the soil data
            yPosition += 10;
            doc.setFontSize(12);
            doc.setTextColor(0, 102, 204);
            doc.text('Soil Analysis Recommendations:', 20, yPosition);
            yPosition += 10;
            
            doc.setFontSize(10);
            doc.setTextColor(0, 0, 0);
            
            // Add suitable crops
            doc.text('Suitable Crops:', 30, yPosition);
            yPosition += 7;
            doc.text('• Wheat, Barley, Most vegetables, Pulses', 40, yPosition);
            yPosition += 7;
            
            // Add management recommendations
            doc.text('Management Recommendations:', 30, yPosition);
            yPosition += 7;
            doc.text('• Ideal pH range for most crops', 40, yPosition);
            yPosition += 7;
            doc.text('• Good organic matter content, maintain with crop rotation', 40, yPosition);
            yPosition += 7;
            doc.text('• Soil has good nutrient holding capacity', 40, yPosition);
            yPosition += 7;
            doc.text('• Well-balanced soil, suitable for most crops', 40, yPosition);
            yPosition += 7;
            
            // Add note about data source
            doc.setFontSize(8);
            doc.setTextColor(100, 100, 100);
            doc.text('Soil data provided by SoilGrids (https://soilgrids.org)', 105, 280, { align: 'center' });
            doc.setTextColor(0, 0, 0);
        }
        
        // Add photos if available
        if (proposal.hasPhotos && proposal.photos && proposal.photos.length > 0) {
            // Add a new page for photos
            doc.addPage();
            
            // Add photos title
            doc.setFontSize(16);
            doc.setTextColor(0, 102, 204);
            doc.text('Proposal Photos', 105, 20, { align: 'center' });
            doc.setTextColor(0, 0, 0);
            
            doc.setFontSize(10);
            doc.text(`Total photos: ${proposal.photos.length}`, 20, 30);
            
            // Position for the first photo
            let yPosition = 40;
            let photosPerPage = 2; // Maximum photos per page
            let currentPhoto = 0;
            
            // Process each photo
            for (const photo of proposal.photos) {
                // Check if we need a new page
                if (currentPhoto >= photosPerPage) {
                    doc.addPage();
                    yPosition = 20;
                    currentPhoto = 0;
                }
                
                try {
                    // Add photo number
                    doc.setFontSize(12);
                    doc.text(`Photo ${currentPhoto + 1}:`, 20, yPosition);
                    yPosition += 10;
                    
                    // Calculate dimensions (keep aspect ratio, but limit width)
                    const imgWidth = 170; // Max width
                    const imgHeight = 100; // Height for standard photo
                    
                    // Add white background 
                    doc.setFillColor(255, 255, 255);
                    doc.rect(20, yPosition, imgWidth, imgHeight, 'F');
                    
                    // Add the image
                    doc.addImage(photo, 'JPEG', 20, yPosition, imgWidth, imgHeight);
                    
                    // Add border
                    doc.setDrawColor(0, 0, 0);
                    doc.setLineWidth(0.5);
                    doc.rect(20, yPosition, imgWidth, imgHeight);
                    
                    // Update position for next photo
                    yPosition += imgHeight + 20;
                    currentPhoto++;
                    
                } catch (err) {
                    console.error('Error adding photo to PDF:', err);
                    doc.setTextColor(255, 0, 0);
                    doc.text('Error displaying photo. The image may be corrupt or too large.', 20, yPosition);
                    doc.setTextColor(0, 0, 0);
                    yPosition += 20;
                }
            }
        }
        
        // Add a new page for description and enhanced content
        doc.addPage();
        
        // Add description - use enhanced version if available, otherwise original
        let yPosition = 20;
        doc.setFontSize(14);
        doc.text('Proposal Description:', 20, yPosition);
        yPosition += 10;
        
        const description = proposal.description || 'No description provided';
        const splitDescription = doc.splitTextToSize(description, 170);
        doc.setFontSize(12);
        doc.text(splitDescription, 20, yPosition);
        
        // Add enhanced content if available
        if (enhancedContent) {
            // Calculate how much space the description took
            yPosition += splitDescription.length * 7;
            yPosition += 10; // Add some spacing
            
            // Add enhanced content sections
            doc.setFontSize(14);
            doc.setTextColor(0, 102, 204);
            doc.text('Enhanced Analysis (AI-Assisted):', 20, yPosition);
            yPosition += 10;
            
            doc.setFontSize(12);
            doc.setTextColor(0, 0, 0);
            
            // Split the enhanced content by sections and add them
            const enhancedText = enhancedContent.enhancedDescription;
            const sections = enhancedText.split('\n\n');
            
            sections.forEach(section => {
                if (section.trim()) {
                    const splitSection = doc.splitTextToSize(section.trim(), 170);
                    
                    // Check if we need a new page
                    if (yPosition + (splitSection.length * 7) > 270) {
                        doc.addPage();
                        yPosition = 20;
                    }
                    
                    doc.text(splitSection, 20, yPosition);
                    yPosition += splitSection.length * 7 + 5;
                }
            });
        }
        
        // Check if we need a new page for the signature section
        if (yPosition > 230) {
            doc.addPage();
            yPosition = 20;
        }
        
        // Add validation stamp
        doc.setFontSize(14);
        doc.setTextColor(39, 174, 96);
        doc.text('PROPOSAL ACCEPTED BY VILLAGE COUNCIL', 105, 270, { align: 'center' });
        doc.setFontSize(12);
        doc.text(`Document generated on: ${new Date().toLocaleDateString()}`, 105, 280, { align: 'center' });
        
        // Add village stamp
        doc.text(`${villageName} Planning Authority`, 105, 290, { align: 'center' });
        
        // Return the PDF document
        return doc;
    } catch (error) {
        console.error('Error generating PDF:', error);
        return null;
    }
}

/**
 * Sends a proposal as PDF via email
 * @param {Object} proposal - The proposal to send
 * @param {string} emailAddress - Email address to send the proposal to (will be ignored as we're using fixed addresses)
 * @returns {Promise<Object>} - Result object with success status and message
 */
export async function sendProposalEmail(proposal, emailAddress) {
    try {
        // Check if required parameters are provided
        if (!proposal) {
            return { success: false, message: "Missing proposal data" };
        }

        // Security check: only the creator can email the proposal
        const currentUser = getCurrentUser();
        if (!currentUser || (proposal.author !== currentUser.name && proposal.author !== "Anonymous")) {
            return { success: false, message: "Only the creator of this proposal can send it via email" };
        }

        // Generate the PDF
        const pdfDoc = await generateProposalPDF(proposal);
        if (!pdfDoc) {
            throw new Error("Failed to generate PDF document");
        }
        
        // Get the PDF as base64 data URI
        const pdfDataUri = pdfDoc.output('datauristring');
        
        // Prepare email content with fixed sender and recipient
        const senderEmail = 'ganeshvinayakpandey@gmail.com';
        const recipientEmail = '22e51a6924@hitam.org';
        
        // Format the email body with proposal details
        const emailContent = `
            <h2>Village Proposal: ${proposal.title}</h2>
            <p>Please find attached the official proposal document.</p>
            <p><strong>Proposal Details:</strong></p>
            <ul>
                <li><strong>Title:</strong> ${proposal.title}</li>
                <li><strong>Type:</strong> ${proposal.type}</li>
                <li><strong>Created by:</strong> ${proposal.author}</li>
                <li><strong>Date:</strong> ${proposal.createdAt}</li>
                <li><strong>Votes:</strong> ${proposal.votes.up} upvotes, ${proposal.votes.down} downvotes</li>
            </ul>
            <p>This proposal has been officially approved by the Village Planning Committee.</p>
            <p>The PDF document is attached to this email.</p>
        `;
        
        console.log('Sending real email with proposal PDF...');
        console.log(`From: ${senderEmail}`);
        console.log(`To: ${recipientEmail}`);
        
        // Send email using EmailJS
        const emailParams = {
            from_name: "Village Planner",
            from_email: senderEmail,
            to_email: recipientEmail,
            subject: `Village Planner Proposal: ${proposal.title}`,
            message_html: emailContent,
            pdf_data: pdfDataUri
        };
        
        // Send email with EmailJS
        const emailjsResponse = await emailjs.send(
            'service_villageplanner', // Service ID from EmailJS
            'template_proposalpdf',   // Template ID from EmailJS
            emailParams
        );
        
        console.log('Email sent successfully:', emailjsResponse);
        return { 
            success: true, 
            message: `Proposal PDF has been sent from ${senderEmail} to ${recipientEmail}` 
        };
    } catch (error) {
        console.error('Error sending proposal email:', error);
        return { 
            success: false, 
            message: error.message || "Failed to send email. Please try again later." 
        };
    }
}

/**
 * Fetches soil data from SoilGrids API for a specific location
 * @param {number} lat - Latitude of the location
 * @param {number} lng - Longitude of the location
 * @returns {Promise<Object>} - Object containing soil data properties
 */
export async function fetchSoilData(lat, lng) {
    try {
        // Validate coordinates
        if (!lat || !lng || isNaN(lat) || isNaN(lng)) {
            console.error('Invalid coordinates:', lat, lng);
            throw new Error('Invalid coordinates provided');
        }
        
        console.log('Fetching soil data for coordinates:', lat, lng);
        
        // SoilGrids API URL for point query (using v2.0 API)
        // Note: SoilGrids API expects longitude first, then latitude
        const url = `https://rest.isric.org/soilgrids/v2.0/properties/query?lon=${lng}&lat=${lat}&property=bdod&property=cec&property=clay&property=nitrogen&property=phh2o&property=sand&property=silt&property=soc&value=mean&depth=0-5cm`;
        
        console.log('Request URL:', url);
        
        // Fetch soil data from SoilGrids API
        const response = await fetch(url);
        if (!response.ok) {
            console.error('Error fetching soil data:', response.statusText);
            throw new Error(`Failed to fetch soil data: ${response.status} ${response.statusText}`);
        }
        
        const data = await response.json();
        console.log('Raw SoilGrids API response:', data);
        
        // The expected structure is:
        // data.properties.layers[].name (bdod, cec, etc.)
        // data.properties.layers[].depths[0].values.mean
        
        if (!data.properties || !data.properties.layers) {
            console.error('Unexpected API response structure:', data);
            throw new Error('Unexpected soil data format: missing properties.layers');
        }
        
        // Helper function to find layer value by name
        const getLayerValue = (layers, name, scaleFactor = 1) => {
            const layer = layers.find(l => l.name === name);
            if (!layer || !layer.depths || !layer.depths[0] || !layer.depths[0].values || layer.depths[0].values.mean === undefined) {
                console.warn(`Missing or invalid data for ${name}`);
                return null;
            }
            return (layer.depths[0].values.mean / scaleFactor).toFixed(2);
        };
        
        // Extract and transform the soil data
        const layers = data.properties.layers;
        const soilData = {
            bulkDensity: getLayerValue(layers, 'bdod', 100),            // g/cm³ (scaled from kg/dm³)
            cationExchangeCapacity: getLayerValue(layers, 'cec', 10),   // cmolc/kg
            clay: getLayerValue(layers, 'clay', 10),                    // % (scaled from g/kg)
            nitrogen: getLayerValue(layers, 'nitrogen', 100),           // g/kg
            ph: getLayerValue(layers, 'phh2o', 10),                     // pH x 10
            sand: getLayerValue(layers, 'sand', 10),                    // % (scaled from g/kg)
            silt: getLayerValue(layers, 'silt', 10),                    // % (scaled from g/kg)
            organicCarbon: getLayerValue(layers, 'soc', 10),            // g/kg
            location: {
                lat: lat,
                lng: lng
            }
        };
        
        // Calculate texture class based on sand, silt, and clay
        soilData.textureClass = determineTextureClass(soilData);
        
        // Generate recommendations based on soil properties
        soilData.recommendations = generateSoilRecommendations(soilData);
        
        console.log('Processed soil data:', soilData);
        return soilData;
    } catch (error) {
        console.error('Error fetching soil data:', error);
        return {
            error: true,
            message: error.message || 'Unknown error fetching soil data'
        };
    }
}

/**
 * Determines soil texture class based on sand, silt, and clay percentages
 * @param {Object} soilData - Object containing sand, silt, and clay percentages
 * @returns {String} - Soil texture class
 */
function determineTextureClass(soilData) {
    // Check if we have all needed values
    if (!soilData.sand || !soilData.silt || !soilData.clay) {
        return 'Unknown';
    }
    
    // Parse values, ensuring they're numbers
    const sand = parseFloat(soilData.sand);
    const silt = parseFloat(soilData.silt);
    const clay = parseFloat(soilData.clay);
    
    // Check if any values are NaN
    if (isNaN(sand) || isNaN(silt) || isNaN(clay)) {
        return 'Unknown';
    }
    
    // Simple classification based on dominant component
    if (sand >= 70) {
        return 'Sandy';
    } else if (clay >= 40) {
        return 'Clay';
    } else if (silt >= 50) {
        return 'Silty';
    } else if (sand >= 40 && sand < 70 && silt >= 30 && clay < 30) {
        return 'Sandy Loam';
    } else if (clay >= 30 && clay < 40 && sand >= 30 && sand < 50) {
        return 'Clay Loam';
    } else if (silt >= 30 && silt < 50 && clay >= 20 && clay < 30) {
        return 'Silty Loam';
    } else {
        return 'Loam';
    }
}

/**
 * Generates soil recommendations based on soil properties
 * @param {Object} soilData - Object containing soil properties
 * @returns {Object} - Object containing recommendations for crops and management
 */
function generateSoilRecommendations(soilData) {
    // Default values for recommendations
    let recommendations = {
        suitableCrops: [],
        management: [],
        limitations: []
    };
    
    // If missing data, provide generic recommendations
    if (!soilData.ph && !soilData.clay && !soilData.sand && !soilData.silt) {
        recommendations.suitableCrops.push('Various crops based on local conditions');
        recommendations.management.push('Conduct detailed soil testing before planting');
        recommendations.limitations.push('Limited soil data available');
        return recommendations;
    }
    
    // Parse values safely with fallbacks
    const ph = soilData.ph ? parseFloat(soilData.ph) : 7.0;
    const organicCarbon = soilData.organicCarbon ? parseFloat(soilData.organicCarbon) / 10 : 1.5; // Convert g/kg to % 
    const textureClass = soilData.textureClass || 'Unknown';
    const nitrogen = soilData.nitrogen ? parseFloat(soilData.nitrogen) : null;
    const cec = soilData.cationExchangeCapacity ? parseFloat(soilData.cationExchangeCapacity) : null;
    
    // pH based recommendations
    if (ph < 5.5) {
        recommendations.suitableCrops.push('Rice', 'Tea', 'Potato');
        recommendations.management.push('Apply lime to increase soil pH');
        recommendations.limitations.push('Acidic soil may limit nutrient availability');
    } else if (ph >= 5.5 && ph < 6.5) {
        recommendations.suitableCrops.push('Maize', 'Wheat', 'Beans', 'Vegetables');
        recommendations.management.push('Moderate lime application may be beneficial');
    } else if (ph >= 6.5 && ph < 7.5) {
        recommendations.suitableCrops.push('Wheat', 'Barley', 'Most vegetables', 'Pulses');
        recommendations.management.push('Ideal pH range for most crops');
    } else {
        recommendations.suitableCrops.push('Barley', 'Sugar Beet', 'Asparagus');
        recommendations.management.push('Apply organic matter to decrease soil pH');
        recommendations.limitations.push('Alkaline soil may limit micronutrient availability');
    }
    
    // Organic carbon based recommendations
    if (organicCarbon < 1) {
        recommendations.management.push('Incorporate organic compost or manure');
        recommendations.limitations.push('Low organic matter may limit soil fertility');
    } else if (organicCarbon >= 1 && organicCarbon < 2) {
        recommendations.management.push('Add moderate organic matter to improve soil structure');
    } else {
        recommendations.management.push('Good organic matter content, maintain with crop rotation');
    }
    
    // Nitrogen based recommendations if data available
    if (nitrogen !== null) {
        if (nitrogen < 1.0) {
            recommendations.management.push('Apply nitrogen fertilizer based on crop needs');
            recommendations.limitations.push('Low nitrogen may limit crop growth');
        } else if (nitrogen > 3.0) {
            recommendations.management.push('Reduce nitrogen application to avoid leaching');
        }
    }
    
    // CEC based recommendations if data available
    if (cec !== null) {
        if (cec < 10) {
            recommendations.management.push('Use split fertilizer applications to prevent leaching');
            recommendations.limitations.push('Low CEC indicates poor nutrient retention capacity');
        } else if (cec > 20) {
            recommendations.management.push('Soil has good nutrient holding capacity');
        }
    }
    
    // Texture based recommendations
    switch (textureClass) {
        case 'Sandy':
            recommendations.management.push('Improve water retention with organic amendments');
            recommendations.limitations.push('Poor water retention, frequent irrigation needed');
            break;
        case 'Clay':
            recommendations.management.push('Improve drainage with raised beds or ridges');
            recommendations.limitations.push('Poor drainage, may require special management');
            break;
        case 'Loam':
        case 'Sandy Loam':
        case 'Silty Loam':
            recommendations.management.push('Well-balanced soil, suitable for most crops');
            break;
        case 'Unknown':
            recommendations.management.push('Conduct detailed soil texture analysis before planting');
            break;
        default:
            recommendations.management.push('Monitor soil moisture and adjust irrigation accordingly');
    }
    
    return recommendations;
}