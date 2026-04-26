const express = require('express');
const cors = require('cors');
const dotenv = require('dotenv');

dotenv.config();

const app = express();
const PORT = process.env.PORT || 3001;

// Middleware
app.use(cors());
app.use(express.json());

// Import Routes
const authRoutes = require('./routes/authRoutes');
const adminRoutes = require('./routes/adminRoutes');
const participantRoutes = require('./routes/participantRoutes');
const publicRoutes = require('./routes/publicRoutes');
const { verifyJWT, requireRole } = require('./middleware/auth');

// Routes
app.use('/api/auth', authRoutes);
app.use('/api', publicRoutes); // Public endpoints (e.g., scoreboard)

// Protected Participant Routes
app.use('/api', verifyJWT, requireRole(['participant', 'admin', 'superadmin']), participantRoutes);

// Protected Admin Routes
app.use('/api/admin', verifyJWT, requireRole(['admin', 'superadmin']), adminRoutes);

app.get('/health', (req, res) => {
  res.send('Hack-Era API is running...');
});

// Start Server
app.listen(PORT, () => {
  console.log(`Server started on http://localhost:${PORT}`);
});
