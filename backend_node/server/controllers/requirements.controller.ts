import { Router } from 'express';
import multer from 'multer';
import path from 'path';
import fs from 'fs';
import { nanoid } from 'nanoid';
import db from '../db/sqlite.js';
import { analyzeRequirements } from '../services/requirementAnalyzer.js';
import { buildRequirementsCatalog } from '../services/requirementCatalog.js';
import { extractDocumentText, resolveMimeType, isSupportedDocument } from '../services/documentExtractor.js';

const router = Router();

const documentsDir = path.resolve(__dirname, '../..', process.env.DOCUMENTS_DIR ?? 'data/documents');
fs.mkdirSync(documentsDir, { recursive: true });

const upload = multer({
  storage: multer.diskStorage({
    destination: (_req, _file, cb) => cb(null, documentsDir),
    filename: (_req, file, cb) => {
      const ext = path.extname(file.originalname).toLowerCase();
      cb(null, `${nanoid()}${ext}`);
    }
  }),
  limits: { fileSize: 25 * 1024 * 1024 }, // 25MB
  fileFilter: (_req, file, cb) => {
    const mimeType = resolveMimeType(file.originalname, file.mimetype);
    if (!isSupportedDocument(mimeType)) {
      return cb(new Error(`Unsupported file type: ${file.originalname}`));
    }
    cb(null, true);
  }
});

// POST /api/projects/:id/requirements
router.post('/projects/:id/requirements', async (req, res) => {
  const { raw_content, source_type = 'text' } = req.body;
  if (!raw_content) return res.status(400).json({ error: 'raw_content is required' });

  const id = nanoid();
  try {
    await db.prepare(`
      INSERT INTO project_requirements (id, project_id, source_type, raw_content, status)
      VALUES (?, ?, ?, ?, 'uploaded')
    `).run(id, req.params.id, source_type, raw_content);

    res.json({ id, status: 'uploaded' });
  } catch (err: any) {
    console.error('[API] Failed to save requirements:', err);
    res.status(500).json({ error: 'Failed to save requirements' });
  }
});

// POST /api/projects/:id/requirements/upload  (multipart/form-data, field name "file")
router.post('/projects/:id/requirements/upload', (req, res, next) => {
  upload.single('file')(req, res, (err: any) => {
    if (err) return res.status(400).json({ error: err.message || 'Upload failed' });
    next();
  });
}, async (req, res) => {
  const file = (req as any).file as Express.Multer.File | undefined;
  if (!file) return res.status(400).json({ error: 'file is required' });

  const projectId = req.params.id;
  const mimeType = resolveMimeType(file.originalname, file.mimetype);
  const uploadId = nanoid();
  const requirementId = nanoid();

  try {
    const { text, charCount } = await extractDocumentText(file.path, mimeType);

    await db.transaction(async () => {
      await db.prepare(`
        INSERT INTO project_requirements
          (id, project_id, source_type, raw_content, file_path, parsed_content, original_filename, mime_type, status)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, 'uploaded')
      `).run(requirementId, projectId, mimeType.includes('pdf') ? 'pdf' : mimeType.includes('word') ? 'docx' : 'text',
        text, file.path, text, file.originalname, mimeType);

      await db.prepare(`
        INSERT INTO document_uploads
          (id, project_id, requirement_id, original_filename, stored_path, mime_type, file_size, extraction_status, extracted_chars)
        VALUES (?, ?, ?, ?, ?, ?, ?, 'success', ?)
      `).run(uploadId, projectId, requirementId, file.originalname, file.path, mimeType, file.size, charCount);
    })();

    res.json({ id: requirementId, status: 'uploaded', extracted_chars: charCount });
  } catch (err: any) {
    console.error('[API] Document extraction failed:', err);
    await db.prepare(`
      INSERT INTO document_uploads
        (id, project_id, requirement_id, original_filename, stored_path, mime_type, file_size, extraction_status, extraction_error)
      VALUES (?, ?, NULL, ?, ?, ?, ?, 'failed', ?)
    `).run(uploadId, projectId, file.originalname, file.path, mimeType, file.size, err.message || 'Extraction failed').catch(() => {});
    res.status(422).json({ error: `Failed to extract text from document: ${err.message || 'unknown error'}` });
  }
});

// GET /api/projects/:id/documents  (ingestion audit trail)
router.get('/projects/:id/documents', async (req, res) => {
  try {
    const docs = await db.prepare(
      'SELECT * FROM document_uploads WHERE project_id = ? ORDER BY created_at DESC'
    ).all(req.params.id);
    res.json(docs);
  } catch (err: any) {
    res.status(500).json({ error: 'Failed to fetch document uploads' });
  }
});

// GET /api/projects/:id/requirements
router.get('/projects/:id/requirements', async (req, res) => {
  try {
    const reqs = await db.prepare('SELECT * FROM project_requirements WHERE project_id = ? ORDER BY created_at DESC').all(req.params.id);
    res.json(reqs);
  } catch (err: any) {
    res.status(500).json({ error: 'Failed to fetch requirements' });
  }
});

// POST /api/projects/:id/requirements/analyze
router.post('/projects/:id/requirements/analyze', async (req, res) => {
  try {
    // 1. Fetch all text requirements for this project to build a complete text body
    // In a full implementation we would merge PDFs etc, but here we just concat raw text.
    const reqs = await db.prepare('SELECT raw_content FROM project_requirements WHERE project_id = ?').all(req.params.id) as any[];
    if (reqs.length === 0) return res.status(400).json({ error: 'No requirements found to analyze' });

    const combinedText = reqs.map(r => r.raw_content).join('\n\n');

    // 2. Call OpenAI
    const analysis = await analyzeRequirements(combinedText);

    // 3. Save to requirement_analysis table
    const id = nanoid();
    await db.prepare(`
      INSERT INTO requirement_analysis (
        id, project_id, modules, features, actors, roles, permissions,
        business_rules, edge_cases, dependencies, integrations, validations, error_scenarios
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `).run(
      id, req.params.id,
      JSON.stringify(analysis.modules || []),
      JSON.stringify(analysis.features || []),
      JSON.stringify(analysis.actors || []),
      JSON.stringify(analysis.roles || []),
      JSON.stringify(analysis.permissions || []),
      JSON.stringify(analysis.business_rules || []),
      JSON.stringify(analysis.edge_cases || []),
      JSON.stringify(analysis.dependencies || []),
      JSON.stringify(analysis.integrations || []),
      JSON.stringify(analysis.validations || []),
      JSON.stringify(analysis.error_scenarios || [])
    );

    // Build the RTM's addressable requirement units from this analysis.
    const { created } = await buildRequirementsCatalog(req.params.id, id, analysis);

    res.json({ id, status: 'analyzed', requirements_cataloged: created });
  } catch (err: any) {
    console.error('[API] Analysis failed:', err);
    res.status(500).json({ error: 'Analysis failed' });
  }
});

// GET /api/projects/:id/requirements/analysis
router.get('/projects/:id/requirements/analysis', async (req, res) => {
  try {
    const analysis = await db.prepare('SELECT * FROM requirement_analysis WHERE project_id = ? ORDER BY generated_at DESC LIMIT 1').get(req.params.id) as any;
    if (!analysis) return res.status(404).json({ error: 'Analysis not found' });

    const safeParse = (val: any) => typeof val === 'string' ? JSON.parse(val) : (val || []);

    // Parse JSON fields
    const parsed = {
      id: analysis.id,
      generated_at: analysis.generated_at,
      modules: safeParse(analysis.modules),
      features: safeParse(analysis.features),
      actors: safeParse(analysis.actors),
      roles: safeParse(analysis.roles),
      permissions: safeParse(analysis.permissions),
      business_rules: safeParse(analysis.business_rules),
      edge_cases: safeParse(analysis.edge_cases),
      dependencies: safeParse(analysis.dependencies),
      integrations: safeParse(analysis.integrations),
      validations: safeParse(analysis.validations),
      error_scenarios: safeParse(analysis.error_scenarios)
    };

    res.json(parsed);
  } catch (err: any) {
    res.status(500).json({ error: 'Failed to fetch analysis' });
  }
});

export default router;
