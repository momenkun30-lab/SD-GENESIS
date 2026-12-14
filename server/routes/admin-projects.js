'use strict';
const express = require('express');
const { getDb } = require('../db');
const { requireAdmin } = require('../middleware/auth');
const projects = require('../services/projects');

// dashboard: manage the projects shown in «صُنع في SD GENESIS» (admin only)
const router = express.Router();
router.use(requireAdmin);

router.get('/', async (req, res, next) => {
  try { res.json(await projects.listAdmin(getDb())); } catch (e) { next(e); }
});

router.post('/', async (req, res, next) => {
  try {
    const r = await projects.create(getDb(), req.body || {});
    if (r.errors) return res.status(400).json({ error: r.errors.join(' — ') });
    res.status(201).json(r.project);
  } catch (e) { next(e); }
});

router.put('/:id', async (req, res, next) => {
  try {
    const r = await projects.update(getDb(), req.params.id, req.body || {});
    if (r.notFound) return res.status(404).json({ error: 'المشروع غير موجود' });
    if (r.errors) return res.status(400).json({ error: r.errors.join(' — ') });
    res.json(r.project);
  } catch (e) { next(e); }
});

router.delete('/:id', async (req, res, next) => {
  try {
    const r = await projects.remove(getDb(), req.params.id);
    res.status(r.deleted ? 200 : 404).json(r.deleted ? { ok: true } : { error: 'المشروع غير موجود' });
  } catch (e) { next(e); }
});

module.exports = router;
