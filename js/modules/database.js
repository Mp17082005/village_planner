// Database Module
import { setVillagePopulation } from './navigation.js';
import { drawnItems } from './map.js';

// Initialize the database
export function initDatabase() {
    // Initialize PouchDB
    window.db = new PouchDB('village-planner-db');
    
    // Load village population data first
    loadVillagePopulation()
        .then(() => {
            // Then load existing data
            return Promise.all([
                loadMapData(),
                loadProposals()
            ]);
        })
        .then(() => {
            console.log('Database initialization complete');
        })
        .catch(err => {
            console.error('Error during database initialization:', err);
        });
}

// Load village population data
export function loadVillagePopulation() {
    // Set a default value in case fetch fails
    let totalVillagePopulation = 10;
    
    return fetch('village.json')
        .then(response => {
            if (!response.ok) {
                throw new Error(`Failed to fetch village data: ${response.status} ${response.statusText}`);
            }
            return response.json();
        })
        .then(data => {
            if (data && data.users && Array.isArray(data.users)) {
                totalVillagePopulation = data.users.length;
                console.log(`Total village population: ${totalVillagePopulation}`);
                // Update the population in the navigation module
                setVillagePopulation(totalVillagePopulation);
                return totalVillagePopulation;
            } else {
                console.error('Invalid village data format');
                throw new Error('Invalid village data format');
            }
        })
        .catch(error => {
            console.error('Error loading village population data:', error);
            // Keep using the default value
            console.log(`Using default population value: ${totalVillagePopulation}`);
            // Update the navigation module with default value
            setVillagePopulation(totalVillagePopulation);
            return totalVillagePopulation;
        });
}

// Save map data to PouchDB
export function saveMapData() {
    const geojsonData = drawnItems.toGeoJSON();
    
    window.db.get('mapData').then(function(doc) {
        doc.data = geojsonData;
        return window.db.put(doc);
    }).catch(function(err) {
        if (err.name === 'not_found') {
            return window.db.put({
                _id: 'mapData',
                data: geojsonData
            });
        } else {
            throw err;
        }
    }).then(function() {
        console.log('Map data saved successfully');
    }).catch(function(err) {
        console.error('Error saving map data:', err);
    });
}

// Load map data from PouchDB
export function loadMapData() {
    return window.db.get('mapData')
        .then(function(doc) {
            // Clear existing layers from the map but keep them in drawnItems
            drawnItems.eachLayer(layer => {
                if (map.hasLayer(layer)) {
                    map.removeLayer(layer);
                }
            });
            
            // Add saved layers
            L.geoJSON(doc.data, {
                onEachFeature: function(feature, layer) {
                    // Recreate popups and styles
                    if (feature.properties && feature.properties.landUseType) {
                        const landUseType = feature.properties.landUseType;
                        layer.bindPopup(`<b>Land Type:</b> ${landUseType}`);
                        
                        const colors = { 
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
                        
                        if (layer.setStyle && colors[landUseType]) {
                            layer.setStyle({ color: colors[landUseType], fillOpacity: 0.3 });
                        }
                    }
                    
                    // Restore proposal associations
                    if (feature.properties && feature.properties.proposalId) {
                        layer._proposalId = feature.properties.proposalId;
                    }
                    
                    // Add to drawnItems but don't show on map yet
                    drawnItems.addLayer(layer);
                    map.removeLayer(layer);
                }
            });
            
            // Now show all layers if we're not in edit mode
            if (!window.editMode) {
                drawnItems.eachLayer(layer => {
                    map.addLayer(layer);
                });
            } else if (window.currentProposalId) {
                // If in edit mode, only show layers for current proposal
                drawnItems.eachLayer(layer => {
                    if (layer._proposalId === window.currentProposalId) {
                        map.addLayer(layer);
                    }
                });
            }
            
            console.log('Map data loaded successfully');
            return doc;
        })
        .catch(function(err) {
            if (err.name === 'not_found') {
                console.log('No map data found, creating new document');
                return window.db.put({
                    _id: 'mapData',
                    data: { type: 'FeatureCollection', features: [] }
                });
            } else {
                console.error('Error loading map data:', err);
                throw err;
            }
        });
}

// Load proposals from PouchDB
export function loadProposals() {
    // This function now just loads the proposals for the voting view
    return window.db.get('proposals').then(function(doc) {
        console.log('Proposals loaded successfully');
        return doc.items;
    }).catch(function(err) {
        if (err.name !== 'not_found') {
            console.error('Error loading proposals:', err);
        }
        return [];
    });
}

// Export map data as GeoJSON
export function exportGeoJSON() {
    const geojsonData = drawnItems.toGeoJSON();
    const dataStr = "data:text/json;charset=utf-8," + encodeURIComponent(JSON.stringify(geojsonData, null, 2));
    
    const downloadLink = document.createElement('a');
    downloadLink.setAttribute("href", dataStr);
    downloadLink.setAttribute("download", "village_plan_" + new Date().toISOString().split('T')[0] + ".geojson");
    downloadLink.click();
}

// Import GeoJSON data
export function importGeoJSON(event) {
    const file = event.target.files[0];
    if (!file) return;
    
    const reader = new FileReader();
    reader.onload = function() {
        try {
            const data = JSON.parse(reader.result);
            
            // Clear existing layers
            drawnItems.clearLayers();
            
            // Add imported layers
            L.geoJSON(data, {
                onEachFeature: function(feature, layer) {
                    drawnItems.addLayer(layer);
                }
            });
            
            // Save the imported data
            saveMapData();
            
            console.log('GeoJSON data imported successfully');
        } catch (err) {
            console.error('Error parsing GeoJSON:', err);
            alert('Error importing GeoJSON file. The file may be invalid.');
        }
    };
    
    reader.readAsText(file);
}

// Sync with remote CouchDB (for demonstration - would require actual CouchDB server)
export function syncData() {
    const remoteCouchURL = prompt("Enter remote CouchDB URL for syncing:", "https://example.com/village-planner");
    
    if (remoteCouchURL) {
        alert("Syncing functionality would connect to: " + remoteCouchURL + "\n\nThis is a placeholder for actual CouchDB syncing.");
        
        // In a real implementation, you would use:
        // db.sync(remoteCouchURL, { live: true, retry: true })
        //   .on('complete', function() { alert('Sync completed!'); })
        //   .on('error', function(err) { alert('Sync error: ' + err); });
    }
} 