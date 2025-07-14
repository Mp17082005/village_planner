// Proposals Module
import { editMode, currentProposalId, map, drawnItems } from './map.js';
import { totalVillagePopulation } from './navigation.js';
import { showVotingSection } from './navigation.js';
import { getCurrentUser, generateProposalPDF } from './utils.js';
import { saveMapData } from './database.js';

// Global array to store captured photos for the current proposal
export let capturedPhotos = [];

// Ensure initialization has happened
export function ensureInitialized() {
    if (!capturedPhotos) {
        capturedPhotos = [];
    }
    return true;
}

// Create and submit a new proposal
export function submitProposal() {
    console.log('DEBUG - Starting proposal submission');
    
    const title = document.getElementById('proposal-title').value;
    const type = document.getElementById('proposal-type').value;
    const description = document.getElementById('proposal-description').value;
    const shouldDrawLocation = document.getElementById('proposal-location').checked;
    const shouldTakePhotos = document.getElementById('proposal-take-photos').checked;
    
    console.log('DEBUG - Form values:', { title, type, description, shouldDrawLocation, shouldTakePhotos });
    
    if (!title || !type || !description) {
        console.error('DEBUG - Missing required fields');
        alert("Please fill in all required fields");
        return;
    }
    
    // Get current time for creation timestamp
    const creationTime = new Date();
    
    // Get the current user's data
    const currentUser = getCurrentUser();
    const authorName = currentUser ? currentUser.name : "Anonymous";
    
    console.log('DEBUG - Current user:', currentUser);
    
    const proposal = {
        id: 'prop_' + Date.now(),
        title: title,
        type: type,
        description: description,
        author: authorName,
        createdAt: creationTime.toISOString().split('T')[0],
        creationTimestamp: creationTime.getTime(),
        expirationTimestamp: null,
        isActive: false,
        votes: { up: 0, down: 0 },
        voters: [],
        isEvaluated: false,
        evaluationResult: null,
        evaluationReason: null,
        pdfGenerated: false,
        pdfUrl: null,
        mapSnippet: null,
        photos: [],
        hasPhotos: false,
        photoUploadRequired: shouldTakePhotos,
        mapDrawingRequired: shouldDrawLocation,
        uploadStatus: {
            photosUploaded: !shouldTakePhotos,
            mapDrawingUploaded: !shouldDrawLocation
        }
    };
    
    console.log('DEBUG - Created proposal object:', proposal);
    
    // Check if database is initialized
    if (!window.db) {
        console.error('DEBUG - Database not initialized');
        alert('Database not initialized. Please refresh the page and try again.');
        return;
    }
    
    // Save the proposal to the database
    window.db.get('proposals').then(function(doc) {
        console.log('DEBUG - Got existing proposals document');
        doc.items.push(proposal);
        return window.db.put(doc);
    }).catch(function(err) {
        console.log('DEBUG - Error getting proposals:', err);
        if (err.name === 'not_found') {
            console.log('DEBUG - Creating new proposals document');
            return window.db.put({
                _id: 'proposals',
                items: [proposal]
            });
        } else {
            console.error('DEBUG - Unexpected error:', err);
            throw err;
        }
    }).then(function() {
        console.log('DEBUG - Successfully saved proposal to database');
        
        // Close the modal
        const modal = bootstrap.Modal.getInstance(document.getElementById('proposal-modal'));
        if (modal) {
            modal.hide();
        }
        
        // Reset the form
        const form = document.getElementById('proposal-form');
        if (form) {
            form.reset();
        }
        
        // Clear previous drawings for the new proposal
        clearDrawingsForNewProposal(proposal.id);
        
        // Set edit mode and current proposal ID
        window.editMode = true;
        window.currentProposalId = proposal.id;
        
        // Reset captured photos array for the new proposal
        capturedPhotos = [];
        
        const voteBtn = document.getElementById('btn-vote');
        if (voteBtn) {
            voteBtn.disabled = false;
        }
        
        // Switch to map section if drawing is needed
        if (shouldDrawLocation) {
            const mapLink = document.querySelector('.nav-link[data-section="map-section"]');
            if (mapLink) {
                mapLink.click();
                alert("Please draw the proposal location on the map. Use the drawing tools to mark the area. After drawing, click 'Save Drawing' to capture the area.");
            }
        }
        
        // Open photo capture modal if photos are needed
        if (shouldTakePhotos) {
            // Initialize the photo capture modal
            initPhotoCapture(proposal.id);
            // Open the photo capture modal
            const photoCaptureModal = new bootstrap.Modal(document.getElementById('photo-capture-modal'));
            photoCaptureModal.show();
        }
        
        // If both photos and map drawing are not required, activate the proposal immediately
        if (!shouldTakePhotos && !shouldDrawLocation) {
            activateProposal(proposal.id);
        }
    }).catch(function(err) {
        console.error('DEBUG - Error saving proposal:', err);
        alert('Error saving proposal. Please try again. Error: ' + err.message);
    });
}

// Function to activate a proposal after both map drawing and photos are uploaded
export function activateProposal(proposalId) {
    console.log('DEBUG - activateProposal called for:', proposalId);
    
    // Import the function to get soil data
    import('./map.js').then(({ getProposalSoilData }) => {
        window.db.get('proposals').then(function(doc) {
            const proposalIndex = doc.items.findIndex(p => p.id === proposalId);
            if (proposalIndex === -1) {
                throw new Error('Proposal not found');
            }

            const proposal = doc.items[proposalIndex];
            console.log('DEBUG - Found proposal:', proposal.title, 'Type:', proposal.type);
            
            // Check if both required uploads are complete
            const uploadComplete = (!proposal.photoUploadRequired || proposal.uploadStatus.photosUploaded) && 
                                (!proposal.mapDrawingRequired || proposal.uploadStatus.mapDrawingUploaded);
            
            if (uploadComplete) {
                // Set expiration time to 7 days from now
                const now = new Date();
                const expirationTime = new Date(now.getTime() + (60 * 1000)); // 7 days
                
                // For testing purposes, using 60 seconds
                // const expirationTime = new Date(now.getTime() + 60 * 1000);
                
                proposal.expirationTimestamp = expirationTime.getTime();
                proposal.isActive = true;
                
                // If this is an Agriculture proposal, include soil data
                if (proposal.type === 'Agriculture') {
                    // Get collected soil data
                    const soilData = getProposalSoilData(proposalId);
                    console.log('DEBUG - Got soil data for Agriculture proposal:', soilData ? soilData.length : 0, 'samples');
                    
                    if (soilData && soilData.length > 0) {
                        // Store the soil data directly in the proposal object
                        proposal.soilData = JSON.parse(JSON.stringify(soilData)); // Deep copy to ensure it's stored properly
                        console.log('DEBUG - Soil data added to proposal:', proposal.soilData);
                        
                        // Verify the soil data was properly copied
                        if (!proposal.soilData || proposal.soilData.length === 0) {
                            console.error('ERROR - Failed to copy soil data to proposal');
                        } else {
                            console.log('DEBUG - Successfully copied soil data to proposal');
                        }
                    } else {
                        console.warn('WARNING - No soil data found for agricultural proposal:', proposalId);
                    }
                }
                
                // Update the proposal in the database
                return window.db.put(doc).then(() => {
                    console.log('DEBUG - Proposal activated and saved to database');
                    alert(`Your proposal "${proposal.title}" is now active and open for voting until ${expirationTime.toLocaleDateString()} ${expirationTime.toLocaleTimeString()}.`);
                    // Switch to home section
                    document.querySelector('.nav-link[data-section="home-section"]').click();
                });
            } else {
                console.log('DEBUG - Proposal not yet complete:', 
                    proposal.photoUploadRequired ? (proposal.uploadStatus.photosUploaded ? 'Photos ✅' : 'Photos ❌') : 'Photos not required',
                    proposal.mapDrawingRequired ? (proposal.uploadStatus.mapDrawingUploaded ? 'Map ✅' : 'Map ❌') : 'Map not required');
            }
            return Promise.resolve();
        }).catch(function(err) {
            console.error('Error activating proposal:', err);
        });
    }).catch(function(err) {
        console.error('Error importing map module:', err);
    });
}

// Function to initialize the photo capture modal
export function initPhotoCapture(proposalId) {
    const videoElement = document.getElementById('camera-preview');
    const canvasElement = document.getElementById('captured-photo');
    const startCameraBtn = document.getElementById('start-camera');
    const takePhotoBtn = document.getElementById('take-photo');
    const retakePhotoBtn = document.getElementById('retake-photo');
    const savePhotosBtn = document.getElementById('save-photos');
    const photoGalleryContainer = document.getElementById('photo-gallery-container');
    const noPhotosMessage = document.getElementById('no-photos-message');
    
    let stream = null;
    let photoMode = 'preview'; // 'preview' or 'review'
    
    // Clear the gallery and reset the message
    photoGalleryContainer.innerHTML = '';
    photoGalleryContainer.appendChild(noPhotosMessage);
    
    // Initialize with existing photos if any
    updatePhotoGallery();
    
    // Start camera button
    startCameraBtn.addEventListener('click', async function() {
        try {
            stream = await navigator.mediaDevices.getUserMedia({
                video: { 
                    facingMode: { ideal: 'environment' }, // Prefer back camera
                    width: { ideal: 1280 },
                    height: { ideal: 720 }
                }
            });
            
            videoElement.srcObject = stream;
            videoElement.play();
            
            // Update button states
            startCameraBtn.disabled = true;
            takePhotoBtn.disabled = false;
            photoMode = 'preview';
            
            // Show video and hide canvas
            videoElement.classList.remove('d-none');
            canvasElement.classList.add('d-none');
            
        } catch (err) {
            console.error('Error accessing camera:', err);
            alert('Could not access camera. Please make sure you have granted camera permissions and try again.');
        }
    });
    
    // Take photo button
    takePhotoBtn.addEventListener('click', function() {
        if (!stream) return;
        
        const context = canvasElement.getContext('2d');
        
        // Set canvas dimensions to match video dimensions
        canvasElement.width = videoElement.videoWidth;
        canvasElement.height = videoElement.videoHeight;
        
        // Draw the video frame to the canvas
        context.drawImage(videoElement, 0, 0, canvasElement.width, canvasElement.height);
        
        // Hide video and show canvas
        videoElement.classList.add('d-none');
        canvasElement.classList.remove('d-none');
        
        // Update button states
        takePhotoBtn.disabled = true;
        retakePhotoBtn.disabled = false;
        photoMode = 'review';
    });
    
    // Retake photo button
    retakePhotoBtn.addEventListener('click', function() {
        // Hide canvas and show video
        canvasElement.classList.add('d-none');
        videoElement.classList.remove('d-none');
        
        // Update button states
        takePhotoBtn.disabled = false;
        retakePhotoBtn.disabled = true;
        photoMode = 'preview';
    });
    
    // Save photo button
    savePhotosBtn.addEventListener('click', function() {
        // If we're in review mode, save the current photo
        if (photoMode === 'review' && !canvasElement.classList.contains('d-none')) {
            // Get the photo data URL
            const photoDataUrl = canvasElement.toDataURL('image/jpeg', 0.85);
            
            // Add to captured photos array
            capturedPhotos.push(photoDataUrl);
            
            // Update the gallery
            updatePhotoGallery();
            
            // Reset to preview mode
            canvasElement.classList.add('d-none');
            videoElement.classList.remove('d-none');
            takePhotoBtn.disabled = false;
            retakePhotoBtn.disabled = true;
            photoMode = 'preview';
        }
        
        // Save all photos to the proposal
        savePhotosToProposal(proposalId);
        
        // Close the camera stream
        if (stream) {
            stream.getTracks().forEach(track => track.stop());
        }
        
        // Close the modal
        bootstrap.Modal.getInstance(document.getElementById('photo-capture-modal')).hide();
    });
    
    // Update the photo gallery display
    function updatePhotoGallery() {
        photoGalleryContainer.innerHTML = '';
        
        if (capturedPhotos.length === 0) {
            photoGalleryContainer.appendChild(noPhotosMessage);
            return;
        }
        
        capturedPhotos.forEach((photoUrl, index) => {
            const photoCol = document.createElement('div');
            photoCol.className = 'col-md-3 col-sm-4 col-6 photo-item';
            
            const removeBtn = document.createElement('div');
            removeBtn.className = 'remove-photo';
            removeBtn.innerHTML = '<i class="fas fa-times"></i>';
            removeBtn.addEventListener('click', function() {
                capturedPhotos.splice(index, 1);
                updatePhotoGallery();
            });
            
            const img = document.createElement('img');
            img.src = photoUrl;
            img.className = 'photo-thumbnail mb-2';
            img.alt = `Photo ${index + 1}`;
            img.addEventListener('click', function() {
                document.getElementById('fullsize-photo').src = photoUrl;
                const fullsizeModal = new bootstrap.Modal(document.getElementById('photo-fullsize-modal'));
                fullsizeModal.show();
            });
            
            photoCol.appendChild(removeBtn);
            photoCol.appendChild(img);
            photoGalleryContainer.appendChild(photoCol);
        });
    }
    
    // Function to save the photos to the proposal
    function savePhotosToProposal(proposalId) {
        if (capturedPhotos.length === 0) return;
        
        window.db.get('proposals').then(function(doc) {
            const proposal = doc.items.find(p => p.id === proposalId);
            if (proposal) {
                proposal.photos = capturedPhotos.slice(); // Create a copy of the array
                proposal.hasPhotos = true;
                
                // Mark photos as uploaded
                proposal.uploadStatus.photosUploaded = true;
                
                return window.db.put(doc);
            }
        }).then(function() {
            console.log(`Saved ${capturedPhotos.length} photos to proposal ${proposalId}`);
            alert(`${capturedPhotos.length} photos have been saved to your proposal.`);
            
            // Check if the proposal should be activated
            activateProposal(proposalId);
        }).catch(function(err) {
            console.error('Error saving photos to proposal:', err);
            alert('Error saving photos. Please try again.');
        });
    }
    
    // Close photo capture modal handler - stop camera stream
    document.getElementById('photo-capture-modal').addEventListener('hidden.bs.modal', function() {
        if (stream) {
            stream.getTracks().forEach(track => track.stop());
        }
    });
}

// Function to clear drawings for a new proposal
function clearDrawingsForNewProposal(newProposalId) {
    // Check if drawnItems exists
    if (!drawnItems) {
        console.error('drawnItems not initialized');
        return;
    }
    
    // Hide all existing layers but keep them in drawnItems
    drawnItems.eachLayer(layer => {
        if (map.hasLayer(layer)) {
            map.removeLayer(layer);
        }
    });
    
    // Save the changes to the map data
    if (saveMapData && typeof saveMapData === 'function') {
        saveMapData();
    }
}

// Vote on a proposal
export function voteOnProposal(proposalId, voteType) {
    window.db.get('proposals').then(function(doc) {
        const proposal = doc.items.find(p => p.id === proposalId);
        
        if (!proposal) {
            alert("Proposal not found!");
            return Promise.reject(new Error("Proposal not found"));
        }
        
        // Check if the proposal is still active
        const currentTime = Date.now();
        if (proposal.expirationTimestamp < currentTime || !proposal.isActive) {
            alert("Voting period for this proposal has ended!");
            return Promise.reject(new Error("Proposal voting period ended"));
        }
        
        // Get current user ID
        const userData = localStorage.getItem('village_user');
        if (!userData) {
            alert("You must be logged in to vote!");
            return Promise.reject(new Error("User not logged in"));
        }
        
        const user = JSON.parse(userData);
        const userId = user.unique_no;
        
        // Check if this user has already voted
        if (proposal.voters.includes(userId)) {
            alert("You have already voted on this proposal!");
            return Promise.reject(new Error("User already voted"));
        }
        
        // Add user to voters array
        proposal.voters.push(userId);
        
        // Update the vote
        if (voteType === 'up') {
            proposal.votes.up += 1;
        } else {
            proposal.votes.down += 1;
        }
        
        return window.db.put(doc);
    }).then(function() {
        // Update the UI - find all instances of this proposal
        document.querySelectorAll(`.proposal-card[data-proposal-id="${proposalId}"]`).forEach(card => {
            window.db.get('proposals').then(function(doc) {
                const proposal = doc.items.find(p => p.id === proposalId);
                if (proposal) {
                    const upVoteElement = card.querySelector('.text-success');
                    const downVoteElement = card.querySelector('.text-danger');
                    
                    if (upVoteElement) {
                        upVoteElement.innerHTML = `<i class="fas fa-thumbs-up"></i> ${proposal.votes.up}`;
                    }
                    
                    if (downVoteElement) {
                        downVoteElement.innerHTML = `<i class="fas fa-thumbs-down"></i> ${proposal.votes.down}`;
                    }
                }
            });
        });
        
        alert(`Your vote has been recorded!`);
    }).catch(function(err) {
        // Skip showing error for rejected promises due to inactive proposals or already voted
        if (err.message !== "Proposal voting period ended" && 
            err.message !== "Proposal not found" &&
            err.message !== "User already voted" &&
            err.message !== "User not logged in") {
            console.error('Error updating vote:', err);
            alert('Error updating vote. Please try again.');
        }
    });
}

// Comment on a proposal
export function commentOnProposal(proposalId) {
    const comment = prompt("Enter your comment on this proposal:");
    if (comment && comment.trim() !== "") {
        // Here you would save the comment to the database
        // For this example, we'll just show an alert
        alert(`Comment "${comment}" added to proposal ${proposalId}`);
    }
}

// Check and update proposal status based on expiration time
export async function updateProposalStatus() {
    if (!window.db) {
        console.error('Database not initialized in updateProposalStatus');
        return [];
    }
    
    try {
        // Get the current proposals
        const doc = await window.db.get('proposals')
            .catch(err => {
                if (err.name === 'not_found') {
                    console.log('Creating new proposals document');
                    return { _id: 'proposals', items: [] };
                }
                throw err;
            });
        
        let needsUpdate = false;
        
        // Ensure doc.items exists
        if (!doc.items) {
            doc.items = [];
        }
        
        // Check each proposal's expiration time
        if (doc.items.length > 0) {
            const currentTime = Date.now();
            
            doc.items.forEach(proposal => {
                // Ensure proposal has all required fields
                if (!proposal.voters) proposal.voters = [];
                if (!proposal.votes) proposal.votes = { up: 0, down: 0 };
                
                // Skip proposals that haven't been activated yet (no expirationTimestamp)
                if (!proposal.expirationTimestamp) {
                    return;
                }
                
                // If a proposal has passed its expiration time but is still marked active
                if (proposal.expirationTimestamp && proposal.expirationTimestamp < currentTime && proposal.isActive) {
                    proposal.isActive = false;
                    
                    // Evaluate the proposal based on voting results
                    if (evaluateProposal(proposal)) {
                        console.log(`Proposal ${proposal.id} has been evaluated as ${proposal.evaluationResult}`);
                    }
                    
                    needsUpdate = true;
                }
            });
            
            // Save changes if any proposal status was updated
            if (needsUpdate) {
                await window.db.put(doc);
                console.log('Updated proposal statuses and evaluations');
            }
        }
        
        return doc.items;
    } catch (err) {
        console.error('Error updating proposal status:', err);
        return [];
    }
}

// Evaluate a proposal based on voting results
export function evaluateProposal(proposal) {
    // Only evaluate if the proposal is not active and hasn't been evaluated yet
    if (!proposal.isActive && !proposal.isEvaluated) {
        const totalVotes = proposal.voters ? proposal.voters.length : 0;
        
        // Validate totalVillagePopulation
        // let villagePopulation = totalVillagePopulation;
        let villagePopulation = 1; // Set a default value if not loaded
        if (!villagePopulation || villagePopulation <= 0) {
            console.warn('Village population not loaded correctly, using default value of 10');
            villagePopulation = 1; // Set a default value if not loaded
        }
        
        const requiredVotes = Math.ceil(villagePopulation * 0.51); // 51% participation required
        
        // Mark as evaluated
        proposal.isEvaluated = true;
        
        if (totalVotes < requiredVotes) {
            // Case 1: Insufficient participation (less than 51%)
            proposal.evaluationResult = "rejected";
            proposal.evaluationReason = `Insufficient participation: ${totalVotes} voters (${Math.round(totalVotes/villagePopulation*100)}% of population). At least 51% participation required.`;
            console.log(`Proposal ${proposal.id} rejected due to insufficient participation: ${totalVotes}/${requiredVotes} votes`);
        } else {
            // Case 2: Sufficient participation, check voting outcome
            if (proposal.votes && proposal.votes.up > (proposal.votes.down || 0)) {
                proposal.evaluationResult = "accepted";
                proposal.evaluationReason = `Accepted with ${proposal.votes.up} upvotes vs ${proposal.votes.down || 0} downvotes (${Math.round(totalVotes/villagePopulation*100)}% participation).`;
                console.log(`Proposal ${proposal.id} accepted with ${proposal.votes.up} upvotes vs ${proposal.votes.down || 0} downvotes`);
                
                // For accepted proposals, generate PDF
                proposal.pdfGenerated = false; // Initialize the flag (the PDF will be generated on demand)
                proposal.pdfUrl = null;
                
                // Try to generate the PDF immediately for better user experience
                try {
                    generateProposalPDF(proposal).then(doc => {
                        if (doc) {
                            // Store the PDF data URL in the proposal object
                            proposal.pdfUrl = doc.output('datauristring');
                            proposal.pdfGenerated = true;
                            
                            // Save the updated proposal with PDF URL back to the database
                            window.db.get('proposals').then(function(docObj) {
                                const index = docObj.items.findIndex(p => p.id === proposal.id);
                                if (index !== -1) {
                                    docObj.items[index] = proposal;
                                    return window.db.put(docObj);
                                }
                            }).catch(err => console.error('Error saving proposal with PDF:', err));
                            
                            console.log(`Generated PDF for accepted proposal: ${proposal.id}`);
                        }
                    }).catch(err => console.error('Error in PDF generation:', err));
                } catch (e) {
                    console.error('Failed to generate PDF for accepted proposal:', e);
                }
            } else {
                proposal.evaluationResult = "rejected";
                proposal.evaluationReason = `Rejected with ${proposal.votes ? proposal.votes.up : 0} upvotes vs ${proposal.votes ? proposal.votes.down : 0} downvotes (${Math.round(totalVotes/villagePopulation*100)}% participation).`;
                console.log(`Proposal ${proposal.id} rejected with ${proposal.votes ? proposal.votes.up : 0} upvotes vs ${proposal.votes ? proposal.votes.down : 0} downvotes`);
            }
        }
        
        return true; // Indicates proposal was evaluated
    }
    
    return false; // No evaluation needed
}

// New function to capture and save the map snippet
export function captureMapSnippet(proposalId) {
    if (!proposalId) {
        console.error('No proposal ID provided for map snippet capture');
        return;
    }

    // Check if map and drawnItems are initialized
    if (!map || !drawnItems) {
        alert('Map not initialized. Please refresh the page and try again.');
        return;
    }

    // Check if there are any items drawn for this proposal
    let hasProposalItems = false;
    drawnItems.eachLayer(layer => {
        if (layer._proposalId === proposalId) {
            hasProposalItems = true;
        }
    });

    if (!hasProposalItems) {
        alert('Please draw an area on the map first');
        return;
    }

    // Show loading message
    const loadingMsg = document.createElement('div');
    loadingMsg.style.position = 'fixed';
    loadingMsg.style.top = '50%';
    loadingMsg.style.left = '50%';
    loadingMsg.style.transform = 'translate(-50%, -50%)';
    loadingMsg.style.padding = '20px';
    loadingMsg.style.background = 'rgba(0,0,0,0.7)';
    loadingMsg.style.color = 'white';
    loadingMsg.style.borderRadius = '8px';
    loadingMsg.style.zIndex = '10000';
    loadingMsg.innerHTML = '<i class="fas fa-spinner fa-spin"></i> Capturing map area...';
    document.body.appendChild(loadingMsg);

    // Create a temporary div to render the map snippet
    const tempDiv = document.createElement('div');
    tempDiv.style.width = '1024px'; // Increased size for better quality
    tempDiv.style.height = '768px'; // Increased size for better quality
    tempDiv.style.position = 'absolute';
    tempDiv.style.left = '-9999px';
    tempDiv.style.backgroundColor = '#f0f0f0'; // Add background color
    document.body.appendChild(tempDiv);

    // Create a temporary map instance
    const tempMap = L.map(tempDiv, {
        preferCanvas: true, // Use canvas renderer for better performance
        attributionControl: false, // Hide attribution for cleaner image
        zoomControl: false, // Hide zoom control for cleaner image
        fadeAnimation: false, // Disable animations
        zoomAnimation: false // Disable animations
    }).setView(map.getCenter(), map.getZoom());

    // Add the base map layer with an event listener to know when tiles are loaded
    let tilesLoaded = false;
    let tileLoadingCount = 0;
    let totalTilesNeeded = 0;

    const baseLayer = L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
        attribution: '© OpenStreetMap contributors',
        className: 'map-tile'
    }).addTo(tempMap);

    // Listen for tile loading events
    baseLayer.on('loading', function(e) {
        // Reset the counter when new tiles start loading
        tileLoadingCount = 0;
        totalTilesNeeded = 0;
    });

    baseLayer.on('tileloadstart', function(e) {
        totalTilesNeeded++;
    });

    baseLayer.on('tileload', function(e) {
        tileLoadingCount++;
        
        // Update loading message with progress
        if (totalTilesNeeded > 0) {
            loadingMsg.innerHTML = `<i class="fas fa-spinner fa-spin"></i> Loading map tiles... (${Math.round((tileLoadingCount/totalTilesNeeded)*100)}%)`;
        }
        
        // Consider tiles loaded when all requested tiles have loaded
        if (tileLoadingCount >= totalTilesNeeded && totalTilesNeeded > 0) {
            tilesLoaded = true;
            loadingMsg.innerHTML = '<i class="fas fa-spinner fa-spin"></i> Tiles loaded, preparing capture...';
        }
    });

    // Add the drawn items to the temporary map
    const relevantLayers = new L.FeatureGroup();
    drawnItems.eachLayer(layer => {
        if (layer._proposalId === proposalId) {
            // Create a clone with highlighted styling for better visibility
            let clonedLayer;
            
            if (layer instanceof L.Polygon || layer instanceof L.Rectangle) {
                clonedLayer = L.polygon(layer.getLatLngs(), {
                    color: '#FF4500',
                    weight: 5,
                    opacity: 0.9,
                    fillColor: '#FFA07A',
                    fillOpacity: 0.4
                });
            } else if (layer instanceof L.Polyline) {
                clonedLayer = L.polyline(layer.getLatLngs(), {
                    color: '#FF4500',
                    weight: 7,
                    opacity: 0.9
                });
            } else if (layer instanceof L.Marker) {
                clonedLayer = L.marker(layer.getLatLng());
            } else {
                // Default case
                clonedLayer = layer.clone();
            }
            
            clonedLayer.addTo(tempMap);
            relevantLayers.addLayer(clonedLayer);
        }
    });

    // Fit the map to the drawn items bounds with some padding
    if (relevantLayers.getLayers().length > 0) {
        tempMap.fitBounds(relevantLayers.getBounds(), {
            padding: [50, 50]
        });
    } else {
        tempMap.fitBounds(drawnItems.getBounds(), {
            padding: [50, 50]
        });
    }

    // Add a title to the map
    const titleDiv = document.createElement('div');
    titleDiv.style.position = 'absolute';
    titleDiv.style.top = '10px';
    titleDiv.style.left = '50%';
    titleDiv.style.transform = 'translateX(-50%)';
    titleDiv.style.zIndex = '1000';
    titleDiv.style.backgroundColor = 'white';
    titleDiv.style.padding = '5px 10px';
    titleDiv.style.borderRadius = '4px';
    titleDiv.style.boxShadow = '0 1px 5px rgba(0,0,0,0.2)';
    titleDiv.style.fontSize = '16px';
    titleDiv.style.fontWeight = 'bold';
    titleDiv.innerHTML = 'Proposed Development Area';
    tempDiv.appendChild(titleDiv);

    // Import necessary modules
    import('./map.js').then(({ getProposalSoilData }) => {
        // Function to check if map is ready and capture it
        const captureMap = () => {
            if (tilesLoaded) {
                // Force a repaint before capture
                tempMap.invalidateSize(true);
                
                // Wait a bit more after tiles are loaded to ensure everything is rendered
                setTimeout(() => {
                    // Add a semi-transparent overlay to make sure the drawn area stands out
                    const overlayDiv = document.createElement('div');
                    overlayDiv.style.position = 'absolute';
                    overlayDiv.style.top = '0';
                    overlayDiv.style.left = '0';
                    overlayDiv.style.width = '100%';
                    overlayDiv.style.height = '100%';
                    overlayDiv.style.backgroundColor = 'rgba(255, 255, 255, 0.1)';
                    overlayDiv.style.pointerEvents = 'none';
                    overlayDiv.style.zIndex = '400'; // Between base map and drawings
                    tempDiv.appendChild(overlayDiv);
                    
                    // Use html2canvas with additional options for better rendering
                    html2canvas(tempDiv, { 
                        useCORS: true,
                        allowTaint: true,
                        backgroundColor: "#f5f5f5", // Light gray background as fallback
                        scale: 2, // Higher scale for better quality
                        logging: true, // Log rendering process
                        onclone: function(clonedDoc) {
                            // This gives us a chance to modify the cloned document before rendering
                            const clonedMap = clonedDoc.querySelector('div');
                            if (clonedMap) {
                                // Force visible overflow
                                clonedMap.style.overflow = 'visible';
                            }
                        }
                    }).then(canvas => {
                        // Convert canvas to data URL
                        const mapSnippet = canvas.toDataURL('image/png');

                        // Get soil data for agricultural proposals
                        const soilData = getProposalSoilData(proposalId);
                        console.log('DEBUG - Map snippet captured, soil data samples:', soilData ? soilData.length : 0);

                        // Update the proposal in the database with the map snippet
                        window.db.get('proposals').then(function(doc) {
                            const proposal = doc.items.find(p => p.id === proposalId);
                            if (proposal) {
                                proposal.mapSnippet = mapSnippet;
                                
                                // Add soil data if it's an agricultural proposal and data exists
                                if (proposal.type === 'Agriculture' && soilData && soilData.length > 0) {
                                    console.log('DEBUG - Adding soil data to proposal in captureMapSnippet');
                                    proposal.soilData = JSON.parse(JSON.stringify(soilData)); // Deep copy to ensure it's stored properly
                                    console.log('DEBUG - Soil data saved with map snippet, sample count:', proposal.soilData.length);
                                    console.log('DEBUG - First soil sample:', JSON.stringify(proposal.soilData[0]));
                                }
                                
                                // Mark map drawing as uploaded
                                proposal.uploadStatus.mapDrawingUploaded = true;
                                
                                return window.db.put(doc);
                            }
                        }).then(() => {
                            // Clean up
                            document.body.removeChild(tempDiv);
                            document.body.removeChild(loadingMsg);
                            tempMap.remove();
                            
                            // Exit edit mode
                            window.editMode = false;
                            window.currentProposalId = null;
                            
                            // Show success message
                            alert('Map area captured successfully!');
                            
                            // Check if the proposal should be activated now
                            activateProposal(proposalId);
                        }).catch(err => {
                            document.body.removeChild(loadingMsg);
                            console.error('Error saving map snippet:', err);
                            alert('Error saving map area. Please try again.');
                        });
                    }).catch(err => {
                        document.body.removeChild(loadingMsg);
                        console.error('Error capturing map:', err);
                        alert('Error capturing map area. Please try again.');
                    });
                }, 800); // Additional delay to ensure rendering
            } else {
                // Tiles aren't loaded yet, check again after a short delay
                setTimeout(captureMap, 500);
            }
        };

        // Initial setup to force tile loading
        tempMap.invalidateSize();
        setTimeout(() => {
            tempMap.invalidateSize();
            // Start checking if tiles are loaded
            captureMap();
        }, 500);
    }).catch(err => {
        document.body.removeChild(loadingMsg);
        console.error('Error importing map module:', err);
        alert('Error: Could not load required modules. Please try again.');
    });
} 