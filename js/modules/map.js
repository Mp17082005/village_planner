// Map Module
import { saveMapData } from './database.js';
import { fetchSoilData } from './utils.js';

// Global map variables
let map, drawnItems, streetLayer, satelliteLayer;
export let landUseType = "Agriculture";
export let editMode = false;
export let currentProposalId = null;
let drawControl;

// Store collected soil data for the current proposal
export let collectedSoilData = [];

// Initialize the map
export function initMap() {
    // Create map centered on India
    map = L.map('map', {
        center: [22.3511, 78.6677], // Center of India
        zoom: 5,
        minZoom: 4,
        maxBounds: [
            [6.4627, 68.1097],  // Southwest
            [35.5133, 97.3956]  // Northeast
        ],
        maxBoundsViscosity: 1.0
    });

    // Add base map layers
    streetLayer = L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
        attribution: '&copy; OpenStreetMap contributors'
    }).addTo(map);

    satelliteLayer = L.tileLayer('https://api.maptiler.com/maps/satellite/{z}/{x}/{y}.jpg?key=osOHbrSxHe7lxPVwYQKw', {
        attribution: '&copy; MapTiler & OpenStreetMap contributors'
    });

    // Layer for drawings
    drawnItems = new L.FeatureGroup();
    map.addLayer(drawnItems);

    // Initialize Leaflet Draw control
    initDrawControl();

    // Handle draw creation event
    map.on(L.Draw.Event.CREATED, async function(event) {
        const layer = event.layer;
        drawnItems.addLayer(layer);

        // Assign colors based on land use type
        applyLandUseStyle(layer, landUseType);
        
        // Add a popup with land use type
        layer.bindPopup(`<b>Land Type:</b> ${landUseType}`);
        
        // If it's a marker and we're in agriculture mode, collect soil data
        if (event.layerType === 'marker' && landUseType === 'Agriculture' && window.currentProposalId) {
            const latlng = layer.getLatLng();
            
            // Validate coordinates
            if (!latlng || !latlng.lat || !latlng.lng) {
                console.error('Invalid latlng object:', latlng);
                layer.setPopupContent(`<b>Land Type:</b> ${landUseType}<br>Error: Invalid coordinates`);
                layer.openPopup();
                return;
            }

            console.log('DEBUG - Marker coordinates for soil data:', latlng.lat, latlng.lng);
            
            // Show loading popup
            layer.setPopupContent(`<b>Land Type:</b> ${landUseType}<br><i class="fas fa-spinner fa-spin"></i> Fetching soil data...`);
            layer.openPopup();
            
            try {
                // Fetch soil data for the marker location
                const soilData = await fetchSoilData(latlng.lat, latlng.lng);
                
                if (!soilData.error) {
                    // Validate soil data has required fields
                    if (!soilData.ph || !soilData.textureClass) {
                        console.warn('Incomplete soil data received:', soilData);
                    }
                    
                    // Store the soil data with the layer
                    layer.soilData = soilData;
                    
                    console.log('DEBUG - Soil data fetched successfully:', soilData);
                    
                    // Update the popup with soil information
                    const popupContent = `
                        <div class="soil-data-popup">
                            <h6>Agricultural Land Information</h6>
                            <div><b>Location:</b> (${latlng.lat.toFixed(6)}, ${latlng.lng.toFixed(6)})</div>
                            <div><b>Soil pH:</b> ${soilData.ph || 'N/A'}</div>
                            <div><b>Texture:</b> ${soilData.textureClass || 'N/A'}</div>
                            <div><b>Bulk Density:</b> ${soilData.bulkDensity || 'N/A'} g/cm³</div>
                            <div><b>Cation Exchange Capacity:</b> ${soilData.cationExchangeCapacity || 'N/A'} cmolc/kg</div>
                            <div><b>Nitrogen:</b> ${soilData.nitrogen || 'N/A'} g/kg</div>
                            <div><b>Sand:</b> ${soilData.sand || 'N/A'}%</div>
                            <div><b>Silt:</b> ${soilData.silt || 'N/A'}%</div>
                            <div><b>Clay:</b> ${soilData.clay || 'N/A'}%</div>
                            <div><b>Organic Carbon:</b> ${soilData.organicCarbon || 'N/A'} g/kg</div>
                            <div class="mt-2"><b>Suitable Crops:</b> ${soilData.recommendations && soilData.recommendations.suitableCrops ? soilData.recommendations.suitableCrops.join(', ') : 'N/A'}</div>
                        </div>
                    `;
                    layer.setPopupContent(popupContent);
                    
                    // Add the soil data to our collection for this proposal
                    addSoilDataToProposal(window.currentProposalId, soilData);
                } else {
                    console.error('SoilGrids API error:', soilData.message);
                    layer.setPopupContent(`<b>Land Type:</b> ${landUseType}<br>Could not fetch soil data: ${soilData.message}`);
                }
            } catch (error) {
                console.error('Error fetching soil data:', error);
                layer.setPopupContent(`<b>Land Type:</b> ${landUseType}<br>Error fetching soil data: ${error.message}`);
            }
        }
        
        // Save changes
        saveMapData();
        
        // If we're editing a proposal, associate this drawing with it
        if (window.editMode && window.currentProposalId) {
            layer._proposalId = window.currentProposalId;
            saveMapData();
        }
    });

    // Map edit events
    map.on(L.Draw.Event.EDITED, function() {
        saveMapData();
    });

    map.on(L.Draw.Event.DELETED, function() {
        saveMapData();
    });

    // Add comment marker on click
    document.getElementById('btn-comment').addEventListener('click', function() {
        map.once('click', function(e) {
            addCommentMarker(e.latlng);
        });
    });
    
    // Add event listeners for the drawing buttons
    initDrawButtonListeners();
    
    // Add event listener for tab changes to properly resize the map
    document.querySelectorAll('.nav-link').forEach(link => {
        link.addEventListener('click', function() {
            const targetSection = this.getAttribute('data-section');
            if (targetSection === 'map-section') {
                // Use setTimeout to ensure the map section is visible before invalidating size
                setTimeout(() => {
                    map.invalidateSize(true);
                    
                    // If not in edit mode, show all drawings
                    if (!window.editMode) {
                        restoreAllDrawings();
                    } else if (window.currentProposalId) {
                        // If in edit mode, only show current proposal's drawings
                        clearAllDrawingsExcept(window.currentProposalId);
                    }
                }, 100);
            } else {
                // When leaving map section, save the current state
                if (document.getElementById('map-section').classList.contains('active')) {
                    saveMapData();
                }
            }
        });
    });
    
    // Handle window resize events
    let resizeTimer;
    window.addEventListener('resize', function() {
        // Debounce the resize event
        clearTimeout(resizeTimer);
        resizeTimer = setTimeout(function() {
            // Only invalidate if map section is active
            if (document.getElementById('map-section').classList.contains('active')) {
                map.invalidateSize(true);
            }
        }, 250);
    });
    
    // Trigger an initial invalidateSize to ensure proper rendering
    setTimeout(() => {
        map.invalidateSize(true);
    }, 500);
    
    // Initialize the drawing properties modal
    initDrawingPropertiesModal();
}

// Function to add soil data to the current proposal
function addSoilDataToProposal(proposalId, soilData) {
    console.log('DEBUG - Adding soil data to proposal:', proposalId);
    
    // If this is a new proposal, initialize the array
    if (!collectedSoilData[proposalId]) {
        collectedSoilData[proposalId] = [];
    }
    
    // Add the soil data to the collection
    collectedSoilData[proposalId].push(soilData);
    
    // Log the collected data
    console.log(`Soil data collected for proposal ${proposalId}:`, collectedSoilData[proposalId]);
}

// Get the collected soil data for a proposal
export function getProposalSoilData(proposalId) {
    console.log('DEBUG - getProposalSoilData called for proposal:', proposalId);
    const data = collectedSoilData[proposalId] || [];
    console.log('DEBUG - Soil data found:', data.length, 'samples');
    return data;
}

// Initialize the Leaflet Draw control with default options
function initDrawControl() {
    const colors = getLandUseColors();
    
    // Create draw options
    const drawOptions = {
        polyline: { 
            shapeOptions: { 
                color: colors[landUseType],
                weight: 4,
                opacity: 0.7
            } 
        },
        polygon: { 
            allowIntersection: false,
            shapeOptions: { 
                color: colors[landUseType],
                fillColor: colors[landUseType],
                fillOpacity: 0.3
            } 
        },
        rectangle: { 
            shapeOptions: { 
                color: colors[landUseType],
                fillColor: colors[landUseType],
                fillOpacity: 0.3
            } 
        },
        circle: false,
        circlemarker: false,
        marker: {
            icon: new L.Icon.Default()
        }
    };
    
    // Create the DrawControl
    drawControl = new L.Control.Draw({
        edit: { featureGroup: drawnItems },
        draw: drawOptions
    });
    
    // Add the control to the map
    map.addControl(drawControl);
}

// Initialize event listeners for the custom draw buttons
function initDrawButtonListeners() {
    // Draw button - activate polygon drawing
    document.getElementById('btn-draw').addEventListener('click', function() {
        new L.Draw.Polygon(map, drawControl.options.draw.polygon).enable();
    });
    
    // Rectangle button - activate rectangle drawing
    document.getElementById('btn-rectangle').addEventListener('click', function() {
        new L.Draw.Rectangle(map, drawControl.options.draw.rectangle).enable();
    });
    
    // Line button - activate polyline drawing
    document.getElementById('btn-line').addEventListener('click', function() {
        new L.Draw.Polyline(map, drawControl.options.draw.polyline).enable();
    });
    
    // Marker button - activate marker drawing
    document.getElementById('btn-marker').addEventListener('click', function() {
        new L.Draw.Marker(map, drawControl.options.draw.marker).enable();
    });
    
    // Edit button - activate edit mode
    document.getElementById('btn-edit').addEventListener('click', function() {
        // First make sure all layers are visible
        drawnItems.eachLayer(layer => {
            if (!map.hasLayer(layer)) {
                map.addLayer(layer);
            }
        });
        
        const editHandler = new L.EditToolbar.Edit(map, {
            featureGroup: drawnItems
        });
        editHandler.enable();
    });
    
    // Delete button - activate delete mode
    document.getElementById('btn-delete').addEventListener('click', function() {
        const deleteHandler = new L.EditToolbar.Delete(map, {
            featureGroup: drawnItems
        });
        deleteHandler.enable();
    });
    
    // Properties button - open the drawing properties modal
    document.getElementById('btn-properties').addEventListener('click', function() {
        const drawingPropertiesModal = new bootstrap.Modal(document.getElementById('drawing-properties-modal'));
        drawingPropertiesModal.show();
    });
    
    // Drawing properties apply button
    document.getElementById('btn-apply-properties').addEventListener('click', function() {
        applyDrawingProperties();
    });
}

// Initialize the drawing properties modal functionality
function initDrawingPropertiesModal() {
    const drawingColorInput = document.getElementById('drawing-color');
    const drawingOpacityInput = document.getElementById('drawing-opacity');
    
    // Set default values
    drawingColorInput.value = '#3388ff';
    drawingOpacityInput.value = 0.5;
}

// Apply drawing properties to selected layers
function applyDrawingProperties() {
    const color = document.getElementById('drawing-color').value;
    const opacity = parseFloat(document.getElementById('drawing-opacity').value);
    const fill = document.getElementById('drawing-fill').checked;
    
    drawnItems.eachLayer(layer => {
        if (layer.setStyle) {
            layer.setStyle({
                color: color,
                fillColor: color,
                fillOpacity: fill ? opacity : 0,
                opacity: 1
            });
        }
    });
    
    // Close the modal
    const modal = bootstrap.Modal.getInstance(document.getElementById('drawing-properties-modal'));
    if (modal) modal.hide();
    
    // Save changes
    saveMapData();
}

// Apply land use style to a layer
function applyLandUseStyle(layer, landUseType) {
    const colors = getLandUseColors();
    
    if (layer.setStyle) {
        if (layer instanceof L.Polygon || layer instanceof L.Rectangle) {
            layer.setStyle({ 
                color: colors[landUseType], 
                fillColor: colors[landUseType],
                fillOpacity: 0.3 
            });
        } else if (layer instanceof L.Polyline) {
            layer.setStyle({ color: colors[landUseType], weight: 4 });
        }
    }
}

// Get land use colors
function getLandUseColors() {
    return { 
        "Agriculture": "#4CAF50", 
        "Housing": "#2196F3", 
        "Community": "#FF9800",
        "Commercial": "#795548",
        "School": "#9C27B0",
        "Health": "#F44336",
        "Water": "#00BCD4",
        "Park": "#8BC34A",
        "Road": "#607D8B"
    };
}

// Search for locations
export function searchLocation() {
    const address = document.getElementById('search-box').value.trim();
    if (address === "") {
        alert("Please enter a location to search!");
        return;
    }

    // Show a loading indicator
    const searchButton = document.getElementById('search-button');
    const originalButtonContent = searchButton.innerHTML;
    searchButton.innerHTML = '<i class="fas fa-spinner fa-spin"></i> Searching...';
    searchButton.disabled = true;

    // Auto-correct address format
    let searchAddress = address.replace(/\s*,\s*/g, ", ");
    if (!searchAddress.toLowerCase().includes("india")) {
        searchAddress += ", India";
    }

    const apiUrl = `https://nominatim.openstreetmap.org/search?format=json&q=${encodeURIComponent(searchAddress)}`;

    fetch(apiUrl)
        .then(response => response.json())
        .then(data => {
            const resultsContainer = document.getElementById("results");
            resultsContainer.innerHTML = "";
            
            // Reset the search button
            searchButton.innerHTML = originalButtonContent;
            searchButton.disabled = false;
            
            if (data.length === 0) {
                alert("No results found! Try refining your search.");
                return;
            }

            // If there's only one result, use it directly
            if (data.length === 1) {
                setMapLocation(data[0].lat, data[0].lon, data[0].display_name);
                return;
            }

            // Otherwise show the results list
            resultsContainer.style.display = "block";

            data.forEach(place => {
                const resultItem = document.createElement("div");
                resultItem.className = "result-item";
                resultItem.textContent = place.display_name;
                resultItem.onclick = function() {
                    setMapLocation(place.lat, place.lon, place.display_name);
                    resultsContainer.style.display = "none";
                };
                resultsContainer.appendChild(resultItem);
            });
        })
        .catch(error => {
            console.error("Error fetching location:", error);
            alert("Error searching for location. Please try again.");
            searchButton.innerHTML = originalButtonContent;
            searchButton.disabled = false;
        });
}

// Set map view to a specific location
export function setMapLocation(lat, lon, placeName) {
    // First invalidate the map size to ensure proper rendering
    map.invalidateSize(true);
    
    // Set the view with animation
    map.setView([lat, lon], 14, {
        animate: true,
        duration: 1
    });
    
    // Clear existing markers first (optional, but helps prevent clutter)
    map.eachLayer(function(layer) {
        if (layer instanceof L.Marker && !drawnItems.hasLayer(layer)) {
            map.removeLayer(layer);
        }
    });
    
    // Add a marker for the searched location
    const locationMarker = L.marker([lat, lon]).addTo(map)
        .bindPopup(`<b>${placeName}</b><br><i class="fas fa-home"></i> Your village location`)
        .openPopup();
    
    // Customize marker appearance
    locationMarker._icon.classList.add('home-location-marker');
    
    // Make sure the tiles are properly loaded
    streetLayer.redraw();
    if (map.hasLayer(satelliteLayer)) {
        satelliteLayer.redraw();
    }
}

// Toggle map layers
export function toggleMapLayer(layerType) {
    if (layerType === 'street') {
        map.removeLayer(satelliteLayer);
        map.addLayer(streetLayer);
    } else if (layerType === 'satellite') {
        map.removeLayer(streetLayer);
        map.addLayer(satelliteLayer);
    }
}

// Add a comment marker to the map
export function addCommentMarker(latlng) {
    const comment = prompt("Enter your comment or feedback:");
    if (comment && comment.trim() !== "") {
        const marker = L.marker(latlng).addTo(drawnItems)
            .bindPopup(`<b>Comment:</b> ${comment}`);
        
        saveMapData();
    }
}

// Associate a drawing with a proposal
export function associateDrawingWithProposal(layer, proposalId) {
    layer._proposalId = proposalId;
}

// Helper function to clear all drawings except for the specified proposal
function clearAllDrawingsExcept(proposalId) {
    if (!drawnItems) return;
    
    drawnItems.eachLayer(layer => {
        // If layer doesn't belong to the current proposal, hide it
        if (!layer._proposalId || layer._proposalId !== proposalId) {
            // Instead of removing, just hide the layer
            if (map.hasLayer(layer)) {
                map.removeLayer(layer);
            }
            // Keep the layer in drawnItems
        } else {
            // Make sure the current proposal's layer is visible
            if (!map.hasLayer(layer)) {
                map.addLayer(layer);
            }
        }
    });
}

// Function to restore all drawings
export function restoreAllDrawings() {
    if (!drawnItems) return;
    
    drawnItems.eachLayer(layer => {
        if (!map.hasLayer(layer)) {
            map.addLayer(layer);
        }
    });
    
    // Save the current state
    saveMapData();
}

// Function to show a specific proposal on the map
export function showProposalOnMap(proposalId) {
    if (!proposalId) return;
    
    // Switch to map view first
    document.querySelector('.nav-link[data-section="map-section"]').click();
    
    // Set the current proposal ID and edit mode
    window.currentProposalId = proposalId;
    window.editMode = true;
    
    // Wait for the map to be visible
    setTimeout(() => {
        // Clear all drawings except for the current proposal
        clearAllDrawingsExcept(proposalId);
        
        // Find drawings associated with this proposal and zoom to them
        let hasDrawings = false;
        let bounds = L.latLngBounds();
        
        drawnItems.eachLayer(layer => {
            if (layer._proposalId === proposalId) {
                // Ensure it's visible
                if (!map.hasLayer(layer)) {
                    map.addLayer(layer);
                }
                
                // Add to bounds if layer has bounds
                if (layer.getBounds) {
                    bounds.extend(layer.getBounds());
                    hasDrawings = true;
                } else if (layer.getLatLng) {
                    bounds.extend(layer.getLatLng());
                    hasDrawings = true;
                }
                
                // Highlight the layer temporarily
                if (layer.setStyle) {
                    const originalStyle = Object.assign({}, layer.options);
                    layer.setStyle({ 
                        weight: 5, 
                        color: '#FF4500', 
                        dashArray: '10, 10',
                        fillOpacity: 0.4
                    });
                    
                    // Reset style after 3 seconds
                    setTimeout(() => {
                        layer.setStyle(originalStyle);
                    }, 3000);
                }
                
                // Open popup if it has one
                if (layer.openPopup) {
                    layer.openPopup();
                }
            }
        });
        
        // Zoom to bounds if we found drawings
        if (hasDrawings) {
            map.fitBounds(bounds, { padding: [50, 50] });
        } else {
            // No drawings found for this proposal
            alert("This proposal doesn't have any drawings on the map yet.");
        }
        
        // Enable the vote button
        document.getElementById('btn-vote').disabled = false;
    }, 300);
}

// Export map-related objects
export { map, drawnItems };