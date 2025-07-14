// Navigation Module
import { showProposalOnMap } from './map.js';
import { updateProposalStatus, voteOnProposal, commentOnProposal } from './proposals.js';
import { generateProposalPDF, sendProposalEmail, getCurrentUser } from './utils.js';

// Global variable to track total village population
let totalVillagePopulation = 0;

// Initialize the navigation
export function initNavigation() {
    // Section navigation
    document.querySelectorAll('.navbar-nav .nav-link').forEach(link => {
        link.addEventListener('click', function(e) {
            e.preventDefault();
            
            // Deactivate all links and sections
            document.querySelectorAll('.navbar-nav .nav-link').forEach(l => {
                l.classList.remove('active');
            });
            document.querySelectorAll('.content-section').forEach(s => {
                s.classList.remove('active');
            });
            
            // Activate clicked link and corresponding section
            this.classList.add('active');
            const targetSection = this.getAttribute('data-section');
            document.getElementById(targetSection).classList.add('active');
        });
    });
}

// Show the voting section with proposals
export function showVotingSection() {
    // Create a temporary container for voting if it doesn't exist
    let votingSection = document.getElementById('voting-section');
    
    if (!votingSection) {
        votingSection = document.createElement('div');
        votingSection.id = 'voting-section';
        votingSection.className = 'content-section';
        
        // Create the content with tabs for active and past proposals
        votingSection.innerHTML = `
            <div class="container">
                <h3><i class="fas fa-vote-yea"></i> Vote on Proposals</h3>
                <div class="alert alert-info">
                    <i class="fas fa-info-circle"></i> Review and vote on community proposals below.
                </div>
                
                <!-- Tabs for Active and Past proposals -->
                <ul class="nav nav-tabs mb-3" id="proposalTabs" role="tablist">
                    <li class="nav-item" role="presentation">
                        <button class="nav-link active" id="active-tab" data-bs-toggle="tab" 
                                data-bs-target="#active-proposals" type="button" role="tab" 
                                aria-controls="active-proposals" aria-selected="true">
                            <i class="fas fa-hourglass-half"></i> Active Proposals
                        </button>
                    </li>
                    <li class="nav-item" role="presentation">
                        <button class="nav-link" id="past-tab" data-bs-toggle="tab" 
                                data-bs-target="#past-proposals" type="button" role="tab" 
                                aria-controls="past-proposals" aria-selected="false">
                            <i class="fas fa-history"></i> Past Proposals
                        </button>
                    </li>
                </ul>
                
                <!-- Tab Content -->
                <div class="tab-content" id="proposalTabsContent">
                    <!-- Active Proposals Tab -->
                    <div class="tab-pane fade show active" id="active-proposals" role="tabpanel" aria-labelledby="active-tab">
                        <div id="active-proposals-list" class="row">
                            <!-- Active proposals will be loaded here -->
                        </div>
                    </div>
                    
                    <!-- Past Proposals Tab -->
                    <div class="tab-pane fade" id="past-proposals" role="tabpanel" aria-labelledby="past-tab">
                        <div id="past-proposals-list" class="row">
                            <!-- Past proposals will be loaded here -->
                        </div>
                    </div>
                </div>
                
                <button class="btn btn-primary mt-3" id="back-to-home">
                    <i class="fas fa-arrow-left"></i> Back to Home
                </button>
            </div>
        `;
        
        // Add to the content container
        document.querySelector('.content-container').appendChild(votingSection);
        
        // Add event listener for back button
        document.getElementById('back-to-home').addEventListener('click', function() {
            document.querySelector('.nav-link[data-section="home-section"]').click();
        });
    }
    
    // Clear any existing proposals
    document.getElementById('active-proposals-list').innerHTML = '';
    document.getElementById('past-proposals-list').innerHTML = '';
    
    // Show loading indicators
    document.getElementById('active-proposals-list').innerHTML = 
        '<div class="col-12"><div class="alert alert-info">Loading active proposals...</div></div>';
    document.getElementById('past-proposals-list').innerHTML = 
        '<div class="col-12"><div class="alert alert-info">Loading past proposals...</div></div>';
    
    // Check and verify database connection
    if (!window.db) {
        console.error('Database not initialized');
        document.getElementById('active-proposals-list').innerHTML = 
            '<div class="col-12"><div class="alert alert-danger">Database not initialized. Please refresh the page.</div></div>';
        document.getElementById('past-proposals-list').innerHTML = 
            '<div class="col-12"><div class="alert alert-danger">Database not initialized. Please refresh the page.</div></div>';
        return;
    }
    
    // Check for and update proposal active status
    updateProposalStatus().then(() => {
        // Load proposals from database
        window.db.get('proposals').then(function(doc) {
            console.log('Fetched proposals successfully:', doc);
            
            if (doc.items && doc.items.length > 0) {
                // Only show active proposals that have an expirationTimestamp and isActive=true
                const activeProposals = doc.items.filter(p => p.isActive && p.expirationTimestamp);
                const pastProposals = doc.items.filter(p => !p.isActive && p.expirationTimestamp);
                
                console.log(`Found ${activeProposals.length} active and ${pastProposals.length} past proposals`);
                
                // Handle active proposals
                if (activeProposals.length > 0) {
                    document.getElementById('active-proposals-list').innerHTML = '';
                    activeProposals.forEach(proposal => {
                        addProposalToVotingUI(proposal, 'active');
                    });
                } else {
                    document.getElementById('active-proposals-list').innerHTML = 
                        '<div class="col-12"><div class="alert alert-warning">No active proposals available for voting.</div></div>';
                }
                
                // Handle past proposals
                if (pastProposals.length > 0) {
                    document.getElementById('past-proposals-list').innerHTML = '';
                    pastProposals.forEach(proposal => {
                        addProposalToVotingUI(proposal, 'past');
                    });
                } else {
                    document.getElementById('past-proposals-list').innerHTML = 
                        '<div class="col-12"><div class="alert alert-warning">No past proposals available to view.</div></div>';
                }
            } else {
                console.log('No proposals found in database');
                document.getElementById('active-proposals-list').innerHTML = 
                    '<div class="col-12"><div class="alert alert-warning">No proposals available for voting.</div></div>';
                document.getElementById('past-proposals-list').innerHTML = 
                    '<div class="col-12"><div class="alert alert-warning">No past proposals available to view.</div></div>';
            }
        }).catch(function(err) {
            if (err.name === 'not_found') {
                console.log('Proposal database not found, creating empty list');
                document.getElementById('active-proposals-list').innerHTML = 
                    '<div class="col-12"><div class="alert alert-warning">No proposals available for voting.</div></div>';
                document.getElementById('past-proposals-list').innerHTML = 
                    '<div class="col-12"><div class="alert alert-warning">No past proposals available to view.</div></div>';
                
                // Initialize an empty proposal list
                return window.db.put({
                    _id: 'proposals',
                    items: []
                }).then(() => {
                    console.log('Created empty proposals database');
                }).catch(initErr => {
                    console.error('Error creating empty proposals list:', initErr);
                });
            } else {
                console.error('Error loading proposals:', err);
                document.getElementById('active-proposals-list').innerHTML = 
                    `<div class="col-12"><div class="alert alert-danger">Error loading proposals: ${err.message || err}</div></div>`;
                document.getElementById('past-proposals-list').innerHTML = 
                    `<div class="col-12"><div class="alert alert-danger">Error loading proposals: ${err.message || err}</div></div>`;
            }
        });
    }).catch(err => {
        console.error('Error during proposal status update:', err);
        document.getElementById('active-proposals-list').innerHTML = 
            `<div class="col-12"><div class="alert alert-danger">Error updating proposal status: ${err.message || err}</div></div>`;
        document.getElementById('past-proposals-list').innerHTML = 
            `<div class="col-12"><div class="alert alert-danger">Error updating proposal status: ${err.message || err}</div></div>`;
    });
    
    // Show the voting section
    document.querySelectorAll('.content-section').forEach(s => {
        s.classList.remove('active');
    });
    votingSection.classList.add('active');
}

// Function to add a proposal to the voting UI
export function addProposalToVotingUI(proposal, status) {
    if (!proposal || !status) {
        console.error('Invalid proposal or status passed to addProposalToVotingUI', { proposal, status });
        return;
    }
    
    // Ensure required fields exist
    if (!proposal.id) proposal.id = 'prop_' + Date.now();
    if (!proposal.title) proposal.title = 'Untitled Proposal';
    if (!proposal.type) proposal.type = 'General';
    if (!proposal.description) proposal.description = 'No description provided.';
    if (!proposal.author) proposal.author = 'Anonymous';
    if (!proposal.createdAt) proposal.createdAt = new Date().toISOString().split('T')[0];
    if (!proposal.votes) proposal.votes = { up: 0, down: 0 };
    if (!proposal.voters) proposal.voters = [];
    
    const proposalsList = document.getElementById(`${status}-proposals-list`);
    if (!proposalsList) {
        console.error(`Element with ID "${status}-proposals-list" not found`);
        return;
    }
    
    // Check if this is a past/expired proposal
    const isPast = status === 'past';
    
    // Calculate time remaining for active proposals
    let timeRemainingDisplay = '';
    if (!isPast && proposal.expirationTimestamp) {
        const timeRemaining = Math.max(0, proposal.expirationTimestamp - Date.now());
        const daysRemaining = Math.floor(timeRemaining / (24 * 60 * 60 * 1000));
        const hoursRemaining = Math.floor((timeRemaining % (24 * 60 * 60 * 1000)) / (60 * 60 * 1000));
        const minutesRemaining = Math.floor((timeRemaining % (60 * 60 * 1000)) / (60 * 1000));
        timeRemainingDisplay = `<div class="proposal-time-remaining text-primary">
            <i class="fas fa-clock"></i> Time remaining: ${daysRemaining}d ${hoursRemaining}h ${minutesRemaining}m
        </div>`;
    }
    
    // Validate totalVillagePopulation
    if (!totalVillagePopulation || totalVillagePopulation <= 0) {
        console.warn('Village population not properly loaded, using default of 10');
        totalVillagePopulation = 10;
    }
    
    // Calculate participation percentage
    const participationPercentage = Math.round((proposal.voters.length / totalVillagePopulation) * 100);
    const isParticipationSufficient = participationPercentage >= 51;
    const meterFillClass = isParticipationSufficient ? 'sufficient' : 'insufficient';
    
    // Create participation meter
    const participationMeter = `
        <div class="participation-info mt-2">
            <small>Participation: ${proposal.voters.length} voters (${participationPercentage}% of population)</small>
            <div class="participation-meter">
                <div class="participation-meter-fill ${meterFillClass}" style="width: ${Math.min(participationPercentage, 100)}%"></div>
            </div>
            <small class="text-muted">51% participation required for acceptance</small>
        </div>
    `;
    
    // Prepare the evaluation display
    let evaluationDisplay = '';
    if (isPast && proposal.isEvaluated) {
        evaluationDisplay = `
            <div class="proposal-evaluation mt-3">
                <div class="alert ${proposal.evaluationResult === 'accepted' ? 'alert-success' : 'alert-danger'}">
                    <i class="${proposal.evaluationResult === 'accepted' ? 'fas fa-check-circle' : 'fas fa-times-circle'}"></i> 
                    <strong>${proposal.evaluationResult === 'accepted' ? 'ACCEPTED' : 'REJECTED'}</strong>: ${proposal.evaluationReason}
                </div>
            </div>
        `;
        
        // For accepted proposals, add PDF options
        if (proposal.evaluationResult === 'accepted') {
            // Get current user to check if they are the author
            const currentUser = getCurrentUser();
            const isAuthor = currentUser && currentUser.name === proposal.author;
            
            evaluationDisplay += `
                <div class="proposal-pdf-section mt-3">
                    <div class="card">
                        <div class="card-header bg-light">
                            <h6 class="mb-0"><i class="fas fa-file-pdf text-danger"></i> Proposal PDF Document</h6>
                        </div>
                        <div class="card-body">
                            <p class="small">Download the official proposal document for your records${isAuthor ? ' or share via email' : ''}.</p>
                            <div class="d-flex flex-wrap gap-2">
                                <button class="btn btn-sm btn-outline-danger btn-download-pdf" data-proposal-id="${proposal.id}">
                                    <i class="fas fa-download"></i> Download PDF
                                </button>
                                ${isAuthor ? `
                                <button class="btn btn-sm btn-outline-primary btn-email-pdf" data-proposal-id="${proposal.id}">
                                    <i class="fas fa-envelope"></i> Email PDF
                                </button>
                                ` : ''}
                            </div>
                            <div id="pdf-preview-${proposal.id}" class="pdf-preview mt-3" style="display: none;">
                                <iframe class="pdf-iframe" style="width:100%; height:300px; border:1px solid #ddd;"></iframe>
                            </div>
                        </div>
                    </div>
                </div>
            `;
        }
    } else if (isPast && !proposal.isEvaluated) {
        evaluationDisplay = `
            <div class="proposal-evaluation mt-3">
                <div class="alert alert-warning">
                    <i class="fas fa-exclamation-triangle"></i> <strong>PENDING EVALUATION</strong>
                </div>
            </div>
        `;
    }
    
    try {
        const proposalCard = document.createElement('div');
        proposalCard.className = 'col-md-6 mb-4';
        proposalCard.innerHTML = `
            <div class="card proposal-card ${isPast ? 'past-proposal' : 'active-proposal'}" data-proposal-id="${proposal.id}">
                <div class="card-header">
                    <h5>${proposal.title}</h5>
                    <span class="badge bg-primary">${proposal.type}</span>
                    ${isPast ? '<span class="badge bg-secondary ms-2">Expired</span>' : ''}
                </div>
                <div class="card-body">
                    <p>${proposal.description}</p>
                    <div class="proposal-meta">
                        <small>Proposed by: ${proposal.author} | Created: ${proposal.createdAt}</small>
                    </div>
                    ${timeRemainingDisplay}
                    
                    <!-- Add photos section if the proposal has photos -->
                    ${proposal.hasPhotos && proposal.photos && proposal.photos.length > 0 ? `
                    <div class="proposal-photos mt-3">
                        <h6><i class="fas fa-images"></i> Photos (${proposal.photos.length}):</h6>
                        <div class="photo-container-voting">
                            ${proposal.photos.map((photo, index) => `
                                <img src="${photo}" alt="Proposal Photo ${index + 1}" 
                                class="proposal-photo-thumbnail" onclick="showPhotoFullsize('${photo}')">
                            `).join('')}
                        </div>
                    </div>` : ''}
                    
                    <!-- Add map section if available -->
                    ${proposal.mapSnippet ? `
                    <div class="proposal-map mt-3">
                        <h6><i class="fas fa-map-marked-alt"></i> Proposed Location:</h6>
                        <div class="text-center">
                            <img src="${proposal.mapSnippet}" alt="Proposal Location" 
                                class="proposal-map-preview img-fluid border rounded" 
                                style="max-height: 150px; cursor: pointer;" 
                                onclick="showProposalOnMap('${proposal.id}')">
                        </div>
                    </div>` : ''}
                    
                    <div class="proposal-votes mt-3">
                        <span class="text-success"><i class="fas fa-thumbs-up"></i> ${proposal.votes.up}</span>
                        <span class="text-danger ms-3"><i class="fas fa-thumbs-down"></i> ${proposal.votes.down}</span>
                    </div>
                    ${participationMeter}
                    ${evaluationDisplay}
                </div>
                <div class="card-footer">
                    <button class="btn btn-sm btn-outline-primary btn-view-on-map">View on Map</button>
                    ${!isPast ? `
                    <button class="btn btn-sm btn-outline-success btn-vote-up">
                        <i class="fas fa-thumbs-up"></i> Vote Up
                    </button>
                    <button class="btn btn-sm btn-outline-danger btn-vote-down">
                        <i class="fas fa-thumbs-down"></i> Vote Down
                    </button>
                    ` : ''}
                    <button class="btn btn-sm btn-outline-info btn-comment">Comment</button>
                </div>
            </div>
        `;
        
        // Add to the list
        proposalsList.appendChild(proposalCard);
        
        // Add event listeners
        const card = proposalCard.querySelector('.proposal-card');
        
        card.querySelector('.btn-view-on-map').addEventListener('click', function() {
            showProposalOnMap(proposal.id);
            document.querySelector('.nav-link[data-section="map-section"]').click();
        });
        
        // Add voting functionality only for active proposals
        if (!isPast) {
            card.querySelector('.btn-vote-up').addEventListener('click', function() {
                voteOnProposal(proposal.id, 'up');
                this.disabled = true;
                card.querySelector('.btn-vote-down').disabled = true;
            });
            
            card.querySelector('.btn-vote-down').addEventListener('click', function() {
                voteOnProposal(proposal.id, 'down');
                this.disabled = true;
                card.querySelector('.btn-vote-up').disabled = true;
            });
        }
        
        card.querySelector('.btn-comment').addEventListener('click', function() {
            commentOnProposal(proposal.id);
        });

        // Add event listeners for the PDF buttons
        if (isPast && proposal.evaluationResult === 'accepted') {
            const downloadPdfBtn = card.querySelector('.btn-download-pdf');
            const emailPdfBtn = card.querySelector('.btn-email-pdf');
            const pdfPreview = card.querySelector(`#pdf-preview-${proposal.id}`);
            
            // Download PDF button
            if (downloadPdfBtn) {
                downloadPdfBtn.addEventListener('click', async function() {
                    try {
                        // Show loading indicator
                        this.innerHTML = '<i class="fas fa-spinner fa-spin"></i> Generating...';
                        this.disabled = true;
                        
                        // Check if we already have a PDF URL stored
                        if (proposal.pdfUrl && proposal.pdfGenerated) {
                            // Use the stored PDF
                            const link = document.createElement('a');
                            link.href = proposal.pdfUrl;
                            link.download = `proposal_${proposal.id}.pdf`;
                            link.click();
                            
                            // Show the preview
                            if (pdfPreview) {
                                const iframe = pdfPreview.querySelector('.pdf-iframe');
                                iframe.src = proposal.pdfUrl;
                                pdfPreview.style.display = 'block';
                            }
                        } else {
                            // Generate a new PDF
                            const pdfDoc = await generateProposalPDF(proposal);
                            if (pdfDoc) {
                                // Save the PDF
                                const pdfUrl = pdfDoc.output('datauristring');
                                const link = document.createElement('a');
                                link.href = pdfUrl;
                                link.download = `proposal_${proposal.id}.pdf`;
                                link.click();
                                
                                // Show the preview
                                if (pdfPreview) {
                                    const iframe = pdfPreview.querySelector('.pdf-iframe');
                                    iframe.src = pdfUrl;
                                    pdfPreview.style.display = 'block';
                                }
                                
                                // Update the proposal object with the PDF URL
                                proposal.pdfUrl = pdfUrl;
                                proposal.pdfGenerated = true;
                                
                                // Save to database
                                window.db.get('proposals').then(function(doc) {
                                    const index = doc.items.findIndex(p => p.id === proposal.id);
                                    if (index !== -1) {
                                        doc.items[index].pdfUrl = pdfUrl;
                                        doc.items[index].pdfGenerated = true;
                                        return window.db.put(doc);
                                    }
                                }).catch(err => console.error('Error saving proposal with PDF:', err));
                            }
                        }
                        
                        // Reset button
                        this.innerHTML = '<i class="fas fa-download"></i> Download PDF';
                        this.disabled = false;
                    } catch (error) {
                        console.error('Error generating/downloading PDF:', error);
                        this.innerHTML = '<i class="fas fa-download"></i> Download PDF';
                        this.disabled = false;
                        alert('Error generating PDF. Please try again.');
                    }
                });
            }
            
            // Email PDF button
            if (emailPdfBtn) {
                emailPdfBtn.addEventListener('click', async function() {
                    try {
                        // Show loading indicator
                        this.innerHTML = '<i class="fas fa-spinner fa-spin"></i> Processing...';
                        this.disabled = true;
                        
                        // Confirm sending email to fixed address
                        if (!confirm(`This will send the proposal PDF to a fixed email address (22e51a6924@hitam.org) from ganeshvinayakpandey@gmail.com. Continue?`)) {
                            this.innerHTML = '<i class="fas fa-envelope"></i> Email PDF';
                            this.disabled = false;
                            return; // User cancelled
                        }
                        
                        // Show processing message
                        const statusMsg = document.createElement('div');
                        statusMsg.className = 'alert alert-info mt-2';
                        statusMsg.innerHTML = '<small><i class="fas fa-spinner fa-spin"></i> Sending email to 22e51a6924@hitam.org...</small>';
                        this.parentNode.appendChild(statusMsg);
                        
                        // Send the email with fixed addresses
                        const result = await sendProposalEmail(proposal);
                        
                        // Remove processing message
                        if (statusMsg.parentNode) {
                            statusMsg.parentNode.removeChild(statusMsg);
                        }
                        
                        if (result.success) {
                            const successMsg = document.createElement('div');
                            successMsg.className = 'alert alert-success mt-2';
                            successMsg.innerHTML = '<small><i class="fas fa-check-circle"></i> Email sent successfully!</small>';
                            this.parentNode.appendChild(successMsg);
                            
                            // Remove success message after 5 seconds
                            setTimeout(() => {
                                if (successMsg.parentNode) {
                                    successMsg.parentNode.removeChild(successMsg);
                                }
                            }, 5000);
                            
                            alert(`Success! Proposal PDF has been sent to 22e51a6924@hitam.org`);
                        } else {
                            // Handle error messages
                            const errorMsg = document.createElement('div');
                            errorMsg.className = 'alert alert-danger mt-2';
                            errorMsg.innerHTML = `<small><i class="fas fa-exclamation-circle"></i> ${result.message}</small>`;
                            this.parentNode.appendChild(errorMsg);
                            
                            // Remove error message after 5 seconds
                            setTimeout(() => {
                                if (errorMsg.parentNode) {
                                    errorMsg.parentNode.removeChild(errorMsg);
                                }
                            }, 5000);
                            
                            if (result.message.includes('Only the creator')) {
                                alert('Permission denied: Only the creator of this proposal can send it via email.');
                            } else {
                                alert(`Failed to send email: ${result.message}`);
                            }
                        }
                        
                        // Reset button
                        this.innerHTML = '<i class="fas fa-envelope"></i> Email PDF';
                        this.disabled = false;
                    } catch (error) {
                        console.error('Error sending PDF email:', error);
                        this.innerHTML = '<i class="fas fa-envelope"></i> Email PDF';
                        this.disabled = false;
                        alert('Error sending email. Please try again.');
                    }
                });
            }
        }
    } catch (error) {
        console.error('Error creating proposal card:', error, proposal);
    }
}

// Update countdown timers for active proposals
export function updateCountdownTimers() {
    const activeProposalCards = document.querySelectorAll('.active-proposal');
    
    activeProposalCards.forEach(card => {
        const proposalId = card.getAttribute('data-proposal-id');
        
        window.db.get('proposals').then(function(doc) {
            const proposal = doc.items.find(p => p.id === proposalId);
            
            if (proposal && proposal.isActive) {
                const timeRemaining = Math.max(0, proposal.expirationTimestamp - Date.now());
                
                // If time is up, refresh the voting section to move this to past proposals
                if (timeRemaining <= 0) {
                    updateProposalStatus().then(() => {
                        if (document.getElementById('voting-section').classList.contains('active')) {
                            // Re-fetch the proposal after evaluation
                            window.db.get('proposals').then(function(updatedDoc) {
                                const updatedProposal = updatedDoc.items.find(p => p.id === proposalId);
                                
                                if (updatedProposal && updatedProposal.isEvaluated) {
                                    const result = updatedProposal.evaluationResult.toUpperCase();
                                    alert(`Proposal "${updatedProposal.title}" has expired and been ${result}.\n\nReason: ${updatedProposal.evaluationReason}`);
                                }
                                
                                // Refresh the voting section
                                showVotingSection();
                            });
                        }
                    });
                    return;
                }
                
                // Update the countdown display
                const daysRemaining = Math.floor(timeRemaining / (24 * 60 * 60 * 1000));
                const hoursRemaining = Math.floor((timeRemaining % (24 * 60 * 60 * 1000)) / (60 * 60 * 1000));
                const minutesRemaining = Math.floor((timeRemaining % (60 * 60 * 1000)) / (60 * 1000));
                const secondsRemaining = Math.floor((timeRemaining % (60 * 1000)) / 1000);
                
                const timeDisplay = card.querySelector('.proposal-time-remaining');
                if (timeDisplay) {
                    timeDisplay.innerHTML = `<i class="fas fa-clock"></i> Time remaining: ${daysRemaining}d ${hoursRemaining}h ${minutesRemaining}m ${secondsRemaining}s`;
                    
                    // Add warning color when less than 1 day remains
                    if (daysRemaining < 1) {
                        timeDisplay.classList.remove('text-primary');
                        timeDisplay.classList.add('text-danger');
                    }
                }
            }
        }).catch(function(err) {
            console.error('Error updating timer:', err);
        });
    });
}

// Set the village population
export function setVillagePopulation(population) {
    totalVillagePopulation = population;
}

// Export village population for other modules
export { totalVillagePopulation }; 