const express = require('express');
const cors = require('cors');
const { MongoClient, ObjectId } = require('mongodb');
const QRCode = require('qrcode');
const { v4: uuidv4 } = require('uuid');
require('dotenv').config();

const app = express();
const PORT = 8001;

// Middleware
app.use(cors());
app.use(express.json());

// MongoDB connection
const mongoUrl = process.env.MONGO_URL || 'mongodb://localhost:27017';
const dbName = process.env.DB_NAME || 'test_database';
let db;

MongoClient.connect(mongoUrl)
  .then(client => {
    console.log('Connected to MongoDB');
    db = client.db(dbName);
  })
  .catch(error => console.error('MongoDB connection error:', error));

// Helper function to calculate trust level
function calculateTrustLevel(signalsCount, daysSinceRegistration) {
  if (signalsCount >= 50 && daysSinceRegistration >= 90) return 'Community Pillar';
  if (signalsCount >= 20 && daysSinceRegistration >= 30) return 'Regular';
  return 'Newcomer';
}

// Routes
app.get('/api/', (req, res) => {
  res.json({ message: 'StreetCred API - Street Vendor Legitimacy Platform' });
});

// Register a new vendor
app.post('/api/vendors', async (req, res) => {
  try {
    const { name, businessType, location: rawLocation, phone, description } = req.body;

    // Basic validation
    if (!name || typeof name !== 'string' || name.trim() === '') {
      return res.status(400).json({ error: 'Vendor name is required' });
    }

    const location = rawLocation || { address: '', coordinates: { lat: 0, lng: 0 } };

    if (!location.address || location.address.trim() === '') {
      return res.status(400).json({ error: 'Location address is required' });
    }

    if (!db) {
      return res.status(503).json({ error: 'Database not ready' });
    }

    const vendorId = uuidv4();
    const qrCodeData = await QRCode.toDataURL(vendorId);

    const vendor = {
      id: vendorId,
      name: name.trim(),
      businessType: businessType || 'Other',
      location,
      phone: phone || '',
      description: description || '',
      qrCode: qrCodeData,
      registrationDate: new Date(),
      communitySignalsCount: 0,
      trustLevel: 'Newcomer',
      coordinates: (location && location.coordinates) || { lat: 0, lng: 0 }
    };

    await db.collection('vendors').insertOne(vendor);

    const { _id, ...vendorWithoutId } = vendor;
    res.status(201).json(vendorWithoutId);
  } catch (error) {
    console.error('Error registering vendor:', error);
    res.status(500).json({ error: 'Failed to register vendor' });
  }
});

// Get all vendors with pagination
app.get('/api/vendors', async (req, res) => {
  try {
    const page = parseInt(req.query.page) || 1;
    const limit = parseInt(req.query.limit) || 12;
    const skip = (page - 1) * limit;
    
    const vendors = await db.collection('vendors')
      .find({}, { projection: { _id: 0 } })
      .sort({ registrationDate: -1 })
      .skip(skip)
      .limit(limit)
      .toArray();
    
    const total = await db.collection('vendors').countDocuments();
    
    res.json({
      vendors,
      pagination: {
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit)
      }
    });
  } catch (error) {
    console.error('Error fetching vendors:', error);
    res.status(500).json({ error: 'Failed to fetch vendors' });
  }
});

// Search vendors
app.get('/api/vendors/search', async (req, res) => {
  try {
    const { q } = req.query;
    
    if (!q) {
      return res.status(400).json({ error: 'Search query is required' });
    }
    
    const vendors = await db.collection('vendors')
      .find({
        $or: [
          { name: { $regex: q, $options: 'i' } },
          { businessType: { $regex: q, $options: 'i' } },
          { 'location.address': { $regex: q, $options: 'i' } }
        ]
      }, { projection: { _id: 0 } })
      .limit(20)
      .toArray();
    
    res.json({ vendors });
  } catch (error) {
    console.error('Error searching vendors:', error);
    res.status(500).json({ error: 'Failed to search vendors' });
  }
});

// Get vendor by ID
app.get('/api/vendors/:id', async (req, res) => {
  try {
    const { id } = req.params;
    
    const vendor = await db.collection('vendors').findOne(
      { id },
      { projection: { _id: 0 } }
    );
    
    if (!vendor) {
      return res.status(404).json({ error: 'Vendor not found' });
    }
    
    // Get recent community signals
    const signals = await db.collection('community_signals')
      .find({ vendorId: id }, { projection: { _id: 0 } })
      .sort({ timestamp: -1 })
      .limit(10)
      .toArray();
    
    res.json({ vendor, recentSignals: signals });
  } catch (error) {
    console.error('Error fetching vendor:', error);
    res.status(500).json({ error: 'Failed to fetch vendor' });
  }
});

// Add community signal (trust indicator)
app.post('/api/vendors/:id/signal', async (req, res) => {
  try {
    const { id } = req.params;
    const { signalType, comment } = req.body;
    
    const vendor = await db.collection('vendors').findOne({ id });
    
    if (!vendor) {
      return res.status(404).json({ error: 'Vendor not found' });
    }
    
    const signal = {
      id: uuidv4(),
      vendorId: id,
      signalType: signalType || 'verified_purchase',
      comment: comment || '',
      timestamp: new Date()
    };
    
    await db.collection('community_signals').insertOne(signal);
    
    // Update vendor's signal count and trust level
    const newSignalsCount = vendor.communitySignalsCount + 1;
    const daysSinceReg = Math.floor(
      (new Date() - new Date(vendor.registrationDate)) / (1000 * 60 * 60 * 24)
    );
    const newTrustLevel = calculateTrustLevel(newSignalsCount, daysSinceReg);
    
    await db.collection('vendors').updateOne(
      { id },
      {
        $set: {
          communitySignalsCount: newSignalsCount,
          trustLevel: newTrustLevel
        }
      }
    );
    
    const { _id, ...signalWithoutId } = signal;
    res.status(201).json({ signal: signalWithoutId, newTrustLevel });
  } catch (error) {
    console.error('Error adding signal:', error);
    res.status(500).json({ error: 'Failed to add community signal' });
  }
});

// Get vendors by business type
app.get('/api/vendors/type/:businessType', async (req, res) => {
  try {
    const { businessType } = req.params;
    
    const vendors = await db.collection('vendors')
      .find(
        { businessType: { $regex: businessType, $options: 'i' } },
        { projection: { _id: 0 } }
      )
      .sort({ communitySignalsCount: -1 })
      .limit(20)
      .toArray();
    
    res.json({ vendors });
  } catch (error) {
    console.error('Error fetching vendors by type:', error);
    res.status(500).json({ error: 'Failed to fetch vendors' });
  }
});

// Get statistics
app.get('/api/stats', async (req, res) => {
  try {
    const totalVendors = await db.collection('vendors').countDocuments();
    const totalSignals = await db.collection('community_signals').countDocuments();
    const communityPillars = await db.collection('vendors').countDocuments({ trustLevel: 'Community Pillar' });
    
    res.json({
      totalVendors,
      totalSignals,
      communityPillars
    });
  } catch (error) {
    console.error('Error fetching stats:', error);
    res.status(500).json({ error: 'Failed to fetch statistics' });
  }
});

// Status checks routes (converted from Python FastAPI)
//
// POST /api/status
app.post('/api/status', async (req, res) => {
  try {
    const { client_name } = req.body;
    if (!client_name || typeof client_name !== 'string' || client_name.trim() === '') {
      return res.status(400).json({ error: 'client_name is required' });
    }

    const status = {
      id: uuidv4(),
      client_name: client_name.trim(),
      timestamp: new Date().toISOString()
    };

    await db.collection('status_checks').insertOne(status);

    // Return the created object with timestamp as a Date
    res.status(201).json({ ...status, timestamp: new Date(status.timestamp) });
  } catch (error) {
    console.error('Error creating status check:', error);
    res.status(500).json({ error: 'Failed to create status check' });
  }
});

// GET /api/status
app.get('/api/status', async (req, res) => {
  try {
    const checks = await db.collection('status_checks')
      .find({}, { projection: { _id: 0 } })
      .limit(1000)
      .toArray();

    const normalized = checks.map(c => ({
      ...c,
      timestamp: c.timestamp && typeof c.timestamp === 'string' ? new Date(c.timestamp) : c.timestamp
    }));

    res.json(normalized);
  } catch (error) {
    console.error('Error fetching status checks:', error);
    res.status(500).json({ error: 'Failed to fetch status checks' });
  }
});

app.listen(PORT, '0.0.0.0', () => {
  console.log(`Server running on port ${PORT}`);
});