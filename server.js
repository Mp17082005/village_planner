const express = require('express');
const path = require('path');
const fs = require('fs');
const app = express();
const port = process.env.PORT || 3000;

// Track active sessions to prevent multiple logins
const activeSessions = {};

// Serve static files
app.use(express.static(__dirname));
app.use(express.json());

// Login endpoint
app.post('/api/login', (req, res) => {
    const { uniqueId, password } = req.body;
    
    // Read the village.json file
    fs.readFile(path.join(__dirname, 'village.json'), 'utf8', (err, data) => {
        if (err) {
            return res.status(500).json({ success: false, message: 'Error reading user data' });
        }
        
        try {
            const userData = JSON.parse(data);
            const user = userData.users.find(u => u.unique_no === uniqueId && u.password === password);
            
            if (!user) {
                return res.status(401).json({ success: false, message: 'Invalid credentials' });
            }
            
            // Check if user is already logged in
            if (activeSessions[uniqueId]) {
                return res.status(403).json({ 
                    success: false, 
                    message: 'User is already logged in on another device'
                });
            }
            
            // Generate a session token (in a real app, use a more secure method)
            const sessionToken = Date.now().toString(36) + Math.random().toString(36).substr(2);
            
            // Record the session
            activeSessions[uniqueId] = {
                sessionToken,
                name: user.name,
                loginTime: new Date().toISOString()
            };
            
            // Return user data without password
            const safeUserData = {
                name: user.name,
                unique_no: user.unique_no,
                location: user.location,
                sessionToken
            };
            
            res.json({ success: true, user: safeUserData });
        } catch (err) {
            res.status(500).json({ success: false, message: 'Error processing user data' });
        }
    });
});

// Logout endpoint
app.post('/api/logout', (req, res) => {
    const { uniqueId, sessionToken } = req.body;
    
    // Validate the session
    if (activeSessions[uniqueId] && activeSessions[uniqueId].sessionToken === sessionToken) {
        delete activeSessions[uniqueId];
        res.json({ success: true, message: 'Logged out successfully' });
    } else {
        res.status(401).json({ success: false, message: 'Invalid session' });
    }
});

// Serve the login page as the default route
app.get('/', (req, res) => {
    res.sendFile(path.join(__dirname, 'login.html'));
});

// PDF generation endpoint
app.post('/api/generate-pdf', (req, res) => {
    const { proposalId } = req.body;
    
    // In a real implementation, we would generate the PDF server-side
    // For this demo, we're just acknowledging the request
    res.json({
        success: true,
        message: 'PDF generation request received',
        proposalId: proposalId,
        downloadUrl: `/api/download-pdf/${proposalId}` // This would be a real URL in production
    });
});

// Email sending endpoint
app.post('/api/send-email', (req, res) => {
    const { email, proposalId } = req.body;
    
    if (!email || !proposalId) {
        return res.status(400).json({ 
            success: false, 
            message: 'Email and proposalId are required' 
        });
    }
    
    // In a real implementation, we would handle the email sending server-side
    // For this demo, we're just acknowledging the request
    console.log(`Request to send proposal ${proposalId} to ${email}`);
    
    res.json({
        success: true,
        message: `Email would be sent to ${email} with proposal ${proposalId}`,
        emailSent: true
    });
});

// Start the server
app.listen(port, () => {
    console.log(`Server running at http://localhost:${port}`);
}); 