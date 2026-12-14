'use strict';
const express = require('express');
const { getDb } = require('../db');
const projects = require('../services/projects');

// «صُنع في SD GENESIS» — public, read-only (cached by the micro-cache + CDN, see middleware/cache.js)
const router = express.Router();

// GET /api/projects — visible projects, in the owner's order
router.get('/', async (req, res, next) => {
  try { res.json(await projects.listPublic(getDb())); } catch (e) { next(e); }
});

// GET /api/projects/:slug — one visible project (used by the app install page /get/:slug)
router.get('/:slug', async (req, res, next) => {
  try {
    const p = await projects.getPublic(getDb(), req.params.slug);
    if (!p) return res.status(404).json({ error: 'المشروع غير موجود' });
    res.json(p);
  } catch (e) { next(e); }
});

module.exports = router;
