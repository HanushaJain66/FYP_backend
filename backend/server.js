const express = require('express');
const crypto = require('crypto');
const cors = require('cors');

const app = express();
app.use(cors());
app.use(express.json({ limit: '1mb' }));

// This is a simple in-memory database. 
// In a real application, you would use a proper database like PostgreSQL or MongoDB.
const db = [];

// --- Helper Functions for Fuzzy Commitment ---
// These are SIMPLIFIED versions. A real implementation would use a proper
// error-correcting code library (e.g., for Reed-Solomon codes).

const VECTOR_LENGTH = 128;

// XOR function for two arrays of numbers.
const xor = (a, b) => a.map((val, i) => val ^ b[i]);

// Function to calculate Hamming distance (number of differing bits).
// This is a stand-in for a proper ECC check.
const hammingDistance = (a, b) => {
    let dist = 0;
    for (let i = 0; i < a.length; i++) {
        // A simplified distance for floating point vectors
        if (Math.abs(a[i] - b[i]) > 0.1) { // A threshold for "difference"
            dist++;
        }
    }
    return dist;
};

// A very simple "error correction". In reality, this is the hardest part.
// If the error (distance) is small enough, we assume we recovered the original.
const correctErrors = (potentialCodeword, potentialSecret) => {
    // This is a placeholder for a real ECC decoding function.
    // For this simulation, we trust the `potentialSecret` if the hash matches.
    return potentialSecret;
};

// --- API Endpoints ---

app.post('/api/register', (req, res) => {
    // --- DEBUGGING ---
    // Log the incoming request body to see what the server is receiving.
    // If 'name' or 'descriptor' are missing here, the issue is in your React app's fetch request.
    console.log("Received /api/register request with body:", req.body);

    // --- FIX: Changed 'name' to 'studentName' to match the client ---
    const { studentName: name, descriptor } = req.body;
    if (!name || !descriptor) {
        return res.status(400).json({ success: false, message: 'Name and descriptor are required.' });
    }

    // 1. Generate a random secret key 'c'
    const secretKey = crypto.randomBytes(VECTOR_LENGTH * 4).toString('hex'); // A secure random value
    const secretKeyBuffer = Buffer.from(secretKey, 'hex');

    // 2. Create the witness
    const witness = crypto.createHash('sha256').update(secretKeyBuffer).digest('hex');

    // 3. Create a "codeword" from the secret key.
    // In a real ECC, this would be a structured, redundant codeword.
    // Here, we'll just hash it to create a pseudo-random but deterministic vector.
    const hashedSecret = crypto.createHash('sha256').update(secretKeyBuffer).digest();
    const codeword = Array.from(hashedSecret.slice(0, VECTOR_LENGTH)); // Simplified codeword

    // 4. Calculate the commitment (descriptor XOR codeword)
    const commitment = xor(descriptor, codeword);

    // 5. Store in the database
    // We also store the codeword for our verification simulation.
    db.push({ name, commitment, witness, codeword });
    console.log(`Registered ${name}. DB size: ${db.length}`);

    res.json({ success: true, message: 'Registration successful.' });
});

app.post('/api/verify', (req, res) => {
    const { descriptor: liveDescriptor } = req.body;
    if (!liveDescriptor) {
        return res.status(400).json({ success: false, message: 'Live descriptor is required.' });
    }

    const VERIFICATION_THRESHOLD = 15; // Max allowable "distance"

    for (const record of db) {
        // 1. Retrieve stored commitment and witness
        const { name, commitment, witness, codeword } = record;

        // --- FIX ---
        // The original code generated a new random secret here, which was incorrect.
        // We must use the 'codeword' stored during this user's registration
        // to reconstruct the original descriptor for our distance check.
        // C' = C ⊕ y  (where y is live descriptor)
        // This is a simulation and not cryptographically secure, but demonstrates the principle.
        
        const originalDescriptor = xor(commitment, codeword);
        const dist = hammingDistance(liveDescriptor, originalDescriptor);

        if (dist < VERIFICATION_THRESHOLD) {
            // If it's within the threshold, we declare it a match.
            // In a real system, the ECC would correct the errors and the witness hash would match.
            console.log(`Verified ${name} with distance ${dist}`);
            return res.json({ success: true, name: name });
        }
    }

    // If no record matches after checking all of them
    res.json({ success: false, message: 'Verification failed.' });
});

const PORT = 3001;
app.listen(PORT, () => {
    console.log(`Server running on http://localhost:${PORT}`);
});

