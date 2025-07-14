# Ganesh and Riyan Village Planner - Participatory Mapping Tool

A digital tool designed to help villagers participate in planning their village's development through interactive maps and collaborative planning features.

## Overview

Village Planner is a web-based application that enables community members to actively engage in the village development planning process. It provides an intuitive interface for:

- Visualizing the village layout using interactive maps
- Drawing and proposing development plans
- Providing feedback on proposed plans
- Capturing local knowledge and traditional practices
- Collecting community input through comments and voting

## Features

- **User Authentication**: Secure login system where each villager has a unique ID and password
- **Interactive Map**: Search for locations, draw on maps, and mark areas for different land uses
- **Land Use Planning**: Mark areas for agriculture, housing, community centers, schools, and more
- **Proposal System**: Create, view, and vote on development proposals
- **Resource Management**: Document water sources, infrastructure, and agricultural lands
- **Community Input**: Capture feedback and local knowledge from community members
- **Offline Capability**: Works without internet connection with data synchronization when online
- **Single Device Login**: Each user can only be logged in on one device at a time

## Getting Started

### Option 1: Running with the Node.js Server (Recommended)

1. Install dependencies: `npm install`
2. Start the server: `npm start`
3. Open your browser and navigate to `http://localhost:3000`

### Option 2: Running with a Static File Server

1. **Open the application**: Open `login.html` in a web browser
2. **Login with your credentials**: Use your Village ID and password (e.g., VLG1001 / 031519851001)
3. After logging in, the map will automatically load your village location

## User Authentication

- Each villager has a unique ID (format: VLG####) and password
- The system automatically loads their village location after login
- Users can only be logged in on one device at a time
- Session management prevents unauthorized access

## Using the Drawing Tools

1. Select a land use type from the dropdown menu (Agriculture, Housing, etc.)
2. Click on one of the drawing tools:
   - Polygon: For irregular shapes
   - Rectangle: For regular rectangular areas
   - Marker: For specific points
   - Line: For roads or paths
3. Draw on the map by clicking and dragging
4. After drawing, a popup will show the land use type

## Creating Proposals

1. Go to the Proposals tab
2. Click "Create New Proposal"
3. Fill in the title, type, and description
4. Optionally select "Draw on map" to mark the proposal location
5. Submit the proposal for community feedback

## Working Offline

Village Planner works offline by:
- Storing all data locally on your device
- Allowing you to continue working without internet
- Providing synchronization when internet connection is available

## Technical Details

The application uses:
- HTML5, CSS3, and JavaScript
- Leaflet.js for interactive maps
- Leaflet Draw for drawing tools
- PouchDB for local data storage and offline functionality
- Bootstrap for responsive design
- Express.js for server-side functionality

## Contributing

This is an open-source project aimed at helping rural communities. Contributions are welcome!

## License

This project is released under the MIT License. 