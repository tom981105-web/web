/* eslint-disable */
// Version: 1.0.2 - Force Update

const functions = require('firebase-functions');
const admin = require('firebase-admin');
const express = require('express');
const cors = require('cors');
const multer = require('multer');

if (admin.apps.length === 0) {
    admin.initializeApp();
}

const app = express();
app.use(cors({ origin: true }));
app.use(express.json({ limit: '50mb' }));

const upload = multer({ storage: multer.memoryStorage() });

app.get('/api/health', (req, res) => res.send('API v2026-FINAL is Online!'));

app.get('/api/sync', async (req, res) => {
    try {
        const snapshot = await admin.database().ref('our_agit_db').once('value');
        res.json(snapshot.val() || {});
    } catch (e) {
        res.status(500).json({ error: e.message });
    }
});

app.post('/api/sync', async (req, res) => {
    const { key, value } = req.body;
    try {
        if (key && key !== 'current_user') {
            const ref = admin.database().ref('our_agit_db').child(key);
            if (value === null) {
                await ref.remove();
            } else {
                await ref.set(value);
            }
        }
        res.json({ success: true });
    } catch (e) {
        res.status(500).json({ error: e.message });
    }
});

app.post('/api/upload', upload.single('file'), async (req, res) => {
    if (!req.file) return res.status(400).send('No file.');

    try {
        const bucket = admin.storage().bucket();
        const filename = `uploads/${Date.now()}_${req.file.originalname}`;
        const blob = bucket.file(filename);

        const blobStream = blob.createWriteStream({
            metadata: { contentType: req.file.mimetype }
        });

        blobStream.on('error', (err) => {
            console.error("Stream Error:", err);
            res.status(500).json({ error: err.message });
        });

        blobStream.on('finish', async () => {
            // Simply return the persistent URL format for Firebase Storage
            // This works if the bucket is "Test Mode" (Publicly readable)
            const publicUrl = `https://firebasestorage.googleapis.com/v0/b/${bucket.name}/o/${encodeURIComponent(filename)}?alt=media`;
            res.json({ success: true, url: publicUrl });
        });

        blobStream.end(req.file.buffer);
    } catch (e) {
        res.status(500).json({ error: e.message });
    }
});

exports.app = functions.https.onRequest(app);
