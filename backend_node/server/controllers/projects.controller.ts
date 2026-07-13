import { Router } from 'express';
import { nanoid } from 'nanoid';
import db from '../db/postgres.js';
import { runDiscovery } from '../services/discovery.js';
import { encrypt, decrypt } from '../utils/crypto.js';

const router = Router();

// POST /api/projects - Create project (details + auth + browsers etc.)
router.post('/', async (req, res) => {
  const { name, url, description, environment, browsers, viewport, tags, owner, team, repository, notes, auth_type, auth_config } = req.body;
  if (!name || !url) {
    return res.status(400).json({ error: 'name and application_url parameters are required' });
  }

  const id = nanoid();
  try {
    await db.transaction(async () => {
      await db.prepare(`
        INSERT INTO projects (id, name, description, application_url, environment, browsers, viewport, tags, owner, team, repository, notes)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
      `).run(
        id, 
        name, 
        description ?? null, 
        url, 
        environment ?? null, 
        browsers ? JSON.stringify(browsers) : null, 
        viewport ? JSON.stringify(viewport) : null, 
        tags ? JSON.stringify(tags) : null, 
        owner ?? null, 
        team ?? null, 
        repository ?? null, 
        notes ?? null
      );

      if (auth_type && auth_config) {
        // Encrypt the config before storing
        const encryptedConfig = encrypt(JSON.stringify(auth_config));
        
        await db.prepare(`
          INSERT INTO project_auth_configs (id, project_id, auth_type, config)
          VALUES (?, ?, ?, ?)
        `).run(nanoid(), id, auth_type, encryptedConfig);
      }
    })();
    
    res.json({ id, name, application_url: url });
  } catch (err: any) {
    console.error('[API] Failed to create project:', err);
    res.status(500).json({ error: 'Failed to create project' });
  }
});

// GET /api/projects - List all projects
router.get('/', async (req, res) => {
  try {
    const projects = await db.prepare('SELECT * FROM projects ORDER BY created_at DESC').all();
    res.json(projects);
  } catch (err: any) {
    console.error('[API] Failed to list projects:', err);
    res.status(500).json({ error: 'Failed to list projects' });
  }
});

// GET /api/projects/:id
router.get('/:id', async (req, res) => {
  try {
    const project = await db.prepare('SELECT * FROM projects WHERE id = ?').get(req.params.id) as any;
    if (!project) return res.status(404).json({ error: 'Project not found' });

    // Parse JSON fields safely (PostgreSQL JSONB returns objects, SQLite returns strings)
    project.browsers = typeof project.browsers === 'string' ? JSON.parse(project.browsers) : project.browsers;
    project.viewport = typeof project.viewport === 'string' ? JSON.parse(project.viewport) : project.viewport;
    project.tags = typeof project.tags === 'string' ? JSON.parse(project.tags) : project.tags;
    project.discovery_model_json = typeof project.discovery_model_json === 'string' ? JSON.parse(project.discovery_model_json) : project.discovery_model_json;

    res.json(project);
  } catch (err: any) {
    res.status(500).json({ error: 'Failed to fetch project' });
  }
});

// PATCH /api/projects/:id
router.patch('/:id', async (req, res) => {
  const { name, description, application_url, environment, browsers, viewport, tags, owner, team, repository, notes } = req.body;
  
  try {
    const existing = await db.prepare('SELECT * FROM projects WHERE id = ?').get(req.params.id) as any;
    if (!existing) return res.status(404).json({ error: 'Project not found' });

    await db.prepare(`
      UPDATE projects SET 
        name = COALESCE(?, name),
        description = COALESCE(?, description),
        application_url = COALESCE(?, application_url),
        environment = COALESCE(?, environment),
        browsers = COALESCE(?, browsers),
        viewport = COALESCE(?, viewport),
        tags = COALESCE(?, tags),
        owner = COALESCE(?, owner),
        team = COALESCE(?, team),
        repository = COALESCE(?, repository),
        notes = COALESCE(?, notes),
        updated_at = CURRENT_TIMESTAMP
      WHERE id = ?
    `).run(
      name, description, application_url, environment,
      browsers ? JSON.stringify(browsers) : existing.browsers,
      viewport ? JSON.stringify(viewport) : existing.viewport,
      tags ? JSON.stringify(tags) : existing.tags,
      owner, team, repository, notes,
      req.params.id
    );

    res.json({ success: true });
  } catch (err: any) {
    res.status(500).json({ error: 'Failed to update project' });
  }
});

// POST /api/projects/:id/discover - Trigger authenticated crawl
router.post('/:id/discover', async (req, res) => {
  try {
    const project = await db.prepare('SELECT * FROM projects WHERE id = ?').get(req.params.id) as any;
    if (!project) return res.status(404).json({ error: 'Project not found' });

    // Fetch auth config if exists
    const authRecord = await db.prepare('SELECT * FROM project_auth_configs WHERE project_id = ?').get(req.params.id) as any;
    let authConfig: any = { mode: 'none' };
    
    if (authRecord && authRecord.config) {
      try {
        const decryptedStr = decrypt(authRecord.config);
        authConfig = JSON.parse(decryptedStr);
      } catch (err) {
        console.error('Failed to decrypt auth config:', err);
      }
    }

    // Run discovery asynchronously
    runDiscovery(req.params.id, project.application_url, authConfig)
      .then(async (discoveryResult) => {
        await db.prepare(`
          UPDATE projects
          SET discovery_model_json = ?, updated_at = CURRENT_TIMESTAMP
          WHERE id = ?
        `).run(JSON.stringify(discoveryResult), req.params.id);
        console.log(`[Discovery] Complete for project ${req.params.id}`);
      })
      .catch((err) => {
        console.error(`[Discovery] Failed for project ${req.params.id}:`, err);
      });

    res.json({ status: 'discovering' });
  } catch (err: any) {
    console.error('Error starting discovery:', err);
    res.status(500).json({ error: 'Failed to start discovery', details: err.message });
  }
});

// GET /api/projects/:id/discovery
router.get('/:id/discovery', async (req, res) => {
  try {
    const project = await db.prepare('SELECT discovery_model_json FROM projects WHERE id = ?').get(req.params.id) as any;
    if (!project) return res.status(404).json({ error: 'Project not found' });

    const discovery = typeof project.discovery_model_json === 'string' 
      ? JSON.parse(project.discovery_model_json) 
      : project.discovery_model_json;
    res.json(discovery || null);
  } catch (err: any) {
    res.status(500).json({ error: 'Failed to fetch discovery' });
  }
});

// POST /api/projects/:id/resync - Regression: re-crawl + diff
router.post('/:id/resync', async (req, res) => {
  try {
    const project = await db.prepare('SELECT * FROM projects WHERE id = ?').get(req.params.id) as any;
    if (!project) return res.status(404).json({ error: 'Project not found' });

    // Fetch auth config if exists
    const authRecord = await db.prepare('SELECT * FROM project_auth_configs WHERE project_id = ?').get(req.params.id) as any;
    let authConfig: any = { mode: 'none' };
    
    if (authRecord && authRecord.config) {
      try {
        const decryptedStr = decrypt(authRecord.config);
        authConfig = JSON.parse(decryptedStr);
      } catch (err) {}
    }

    // Run discovery asynchronously
    runDiscovery(req.params.id, project.application_url, authConfig)
      .then(async (newDiscoveryResult) => {
        // Compare with old discovery to find diffs (naively here, just store both or overwrite with a diff flag)
        // In a real app we'd deep compare `interactiveElements` and `elements`
        const oldDiscovery = typeof project.discovery_model_json === 'string'
          ? JSON.parse(project.discovery_model_json)
          : project.discovery_model_json;
        
        let diff = { newElements: 0, changedElements: 0, removedElements: 0 };
        if (oldDiscovery) {
          // Simple diff logic (placeholder)
          diff.newElements = Math.max(0, newDiscoveryResult.elements.length - oldDiscovery.elements.length);
        }
        
        // Add diff metadata to the result
        newDiscoveryResult._diff = diff;

        await db.prepare(`
          UPDATE projects
          SET discovery_model_json = ?, updated_at = CURRENT_TIMESTAMP
          WHERE id = ?
        `).run(JSON.stringify(newDiscoveryResult), req.params.id);
        
        console.log(`[Resync] Complete for project ${req.params.id}. Diff:`, diff);
      })
      .catch((err) => {
        console.error(`[Resync] Failed for project ${req.params.id}:`, err);
      });

    res.json({ status: 'resyncing' });
  } catch (err: any) {
    res.status(500).json({ error: 'Failed to start resync' });
  }
});

// DELETE /api/projects/:id
router.delete('/:id', async (req, res) => {
  try {
    const existing = await db.prepare('SELECT * FROM projects WHERE id = ?').get(req.params.id);
    if (!existing) return res.status(404).json({ error: 'Project not found' });

    // The ON DELETE CASCADE on foreign keys should automatically clean up related records
    // in test_plans, project_auth_configs, project_requirements, requirement_analysis, runs, etc.
    await db.prepare('DELETE FROM projects WHERE id = ?').run(req.params.id);

    res.json({ success: true });
  } catch (err: any) {
    console.error('[API] Failed to delete project:', err);
    res.status(500).json({ error: 'Failed to delete project' });
  }
});

export default router;
