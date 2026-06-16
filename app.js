/**
 * Sentinel Hunting Query ARM Template Generator
 * Plain HTML + CSS + JS — no dependencies, no build step.
 */

(function () {
  'use strict';

  // ── DOM refs ─────────────────────────────────────────────────────────────

  const form           = document.getElementById('queryForm');
  const fldQueryName   = document.getElementById('queryName');
  const fldDisplayName = document.getElementById('displayName');
  const fldDescription = document.getElementById('description');
  const fldKql         = document.getElementById('kqlQuery');
  const fldMitre       = document.getElementById('mitreTechniques');
  const tacticsGrid    = document.getElementById('tacticsGrid');

  const btnPreview     = document.getElementById('btnPreview');
  const btnDownload    = document.getElementById('btnDownload');
  const btnCopy        = document.getElementById('btnCopy');
  const btnClear       = document.getElementById('btnClear');

  const previewSection = document.getElementById('previewSection');
  const jsonPreview    = document.getElementById('jsonPreview');
  const previewFilename= document.getElementById('previewFilename');
  const toast          = document.getElementById('toast');

  // ── MITRE ATT&CK Tactics ─────────────────────────────────────────────────

  const TACTICS = [
    'Reconnaissance',
    'Resource Development',
    'Initial Access',
    'Execution',
    'Persistence',
    'Privilege Escalation',
    'Defense Evasion',
    'Credential Access',
    'Discovery',
    'Lateral Movement',
    'Collection',
    'Command and Control',
    'Exfiltration',
    'Impact'
  ];

  /** Render tactic pills into #tacticsGrid from the TACTICS array. */
  function renderTactics() {
    tacticsGrid.innerHTML = TACTICS.map(t =>
      `<button type="button" class="tactic-pill" data-tactic="${t}">${t}</button>`
    ).join('');
  }

  // ── State ─────────────────────────────────────────────────────────────────

  let lastGeneratedJson = null;   // caches the last built JSON string
  let toastTimer        = null;

  // ── Helpers ───────────────────────────────────────────────────────────────

  /** Remove all whitespace from a string (slug for the query name). */
  function slugify(str) {
    return str.replace(/\s+/g, '');
  }

  /** Return the set of selected tactic labels. */
  function getSelectedTactics() {
    return Array.from(tacticsGrid.querySelectorAll('.tactic-pill.selected'))
      .map(el => el.dataset.tactic);
  }

  /** Show a brief toast message. */
  function showToast(msg) {
    if (toastTimer) clearTimeout(toastTimer);
    toast.textContent = msg;
    toast.classList.add('show');
    toastTimer = setTimeout(() => toast.classList.remove('show'), 2600);
  }

  /** Mark or clear an error on a field. Returns true if valid. */
  function setError(fieldId, msg) {
    const errEl = document.getElementById('err-' + fieldId);
    const field = document.getElementById(fieldId);
    if (msg) {
      if (errEl) errEl.textContent = msg;
      if (field) field.classList.add('input-error');
      return false;
    } else {
      if (errEl) errEl.textContent = '';
      if (field) field.classList.remove('input-error');
      return true;
    }
  }

  /** Validate all required fields. Returns true if all valid. */
  function validate() {
    const name = fldQueryName.value.trim();
    const display = fldDisplayName.value.trim();
    const desc = fldDescription.value.trim();
    const kql = fldKql.value.trim();

    let valid = true;

    if (!name) {
      setError('queryName', 'Query Name is required.');
      valid = false;
    } else {
      setError('queryName', '');
    }

    if (!display) {
      setError('displayName', 'Display Name is required.');
      valid = false;
    } else {
      setError('displayName', '');
    }

    if (!desc) {
      setError('description', 'Description is required.');
      valid = false;
    } else {
      setError('description', '');
    }

    if (!kql) {
      setError('kqlQuery', 'KQL Query is required.');
      valid = false;
    } else {
      setError('kqlQuery', '');
    }

    return valid;
  }

  // ── ARM Template Builder ──────────────────────────────────────────────────

  /**
   * Builds the ARM template object from form values.
   * @returns {{ json: string, filename: string }}
   */
  function buildTemplate() {
    const queryName   = slugify(fldQueryName.value.trim());
    const displayName = fldDisplayName.value.trim();
    const description = fldDescription.value.trim();
    const kqlQuery    = fldKql.value.trim();
    const mitre       = fldMitre.value.trim();
    const tactics     = getSelectedTactics();

    // Build tags array conditionally
    const tags = [
      { name: 'description', value: description }
    ];

    if (tactics.length > 0) {
      tags.push({ name: 'tactics', value: tactics.join(',') });
    }

    if (mitre) {
      tags.push({ name: 'relevantTechniques', value: mitre });
    }

    const template = {
      '$schema': 'https://schema.management.azure.com/schemas/2019-04-01/deploymentTemplate.json#',
      contentVersion: '1.0.0.0',
      parameters: {
        workspace: { type: 'String' }
      },
      resources: [
        {
          type: 'Microsoft.OperationalInsights/workspaces/savedSearches',
          apiVersion: '2020-08-01',
          name: `[concat(parameters('workspace'), '/${queryName}')]`,
          location: '[resourceGroup().location]',
          properties: {
            eTag: '*',
            displayName: displayName,
            category: 'Hunting Queries',
            query: `\n${kqlQuery}\n`,
            version: 1,
            tags: tags
          }
        }
      ]
    };

    const json = JSON.stringify(template, null, 2);
    const filename = `${queryName}.json`;

    return { json, filename };
  }

  // ── Actions ───────────────────────────────────────────────────────────────

  function handlePreview() {
    if (!validate()) return;

    const { json, filename } = buildTemplate();
    lastGeneratedJson = json;

    jsonPreview.textContent = json;
    previewFilename.textContent = filename;
    previewSection.classList.remove('hidden');

    // Smooth scroll to preview
    previewSection.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }

  function handleDownload() {
    if (!validate()) return;

    const { json, filename } = buildTemplate();
    lastGeneratedJson = json;

    // Show preview as a side effect so user can see what was downloaded
    jsonPreview.textContent = json;
    previewFilename.textContent = filename;
    previewSection.classList.remove('hidden');

    const blob = new Blob([json], { type: 'application/json' });
    const url  = URL.createObjectURL(blob);
    const a    = document.createElement('a');
    a.href     = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);

    showToast(`✓ Downloaded ${filename}`);
  }

  function handleCopy() {
    // Build fresh if nothing cached, but still validate
    if (!validate()) return;

    const { json, filename } = buildTemplate();
    lastGeneratedJson = json;

    // Also update the preview
    jsonPreview.textContent = json;
    previewFilename.textContent = filename;
    previewSection.classList.remove('hidden');

    if (navigator.clipboard && window.isSecureContext) {
      navigator.clipboard.writeText(json)
        .then(() => showToast('✓ JSON copied to clipboard'))
        .catch(() => fallbackCopy(json));
    } else {
      fallbackCopy(json);
    }
  }

  function fallbackCopy(text) {
    const ta = document.createElement('textarea');
    ta.value = text;
    ta.style.cssText = 'position:fixed;top:-9999px;left:-9999px;opacity:0';
    document.body.appendChild(ta);
    ta.focus();
    ta.select();
    try {
      document.execCommand('copy');
      showToast('✓ JSON copied to clipboard');
    } catch {
      showToast('⚠ Copy failed — please copy manually from the preview.');
    }
    document.body.removeChild(ta);
  }

  function handleClear() {
    // Reset all inputs
    fldQueryName.value   = '';
    fldDisplayName.value = '';
    fldDescription.value = '';
    fldKql.value         = '';
    fldMitre.value       = '';

    // Deselect all tactics
    tacticsGrid.querySelectorAll('.tactic-pill.selected')
      .forEach(el => el.classList.remove('selected'));

    // Clear all errors
    ['queryName', 'displayName', 'description', 'kqlQuery'].forEach(id => setError(id, ''));

    // Hide preview
    previewSection.classList.add('hidden');
    jsonPreview.textContent = '';
    previewFilename.textContent = '';
    lastGeneratedJson = null;

    fldQueryName.focus();
  }

  // ── Event Wiring ──────────────────────────────────────────────────────────

  // Auto-strip spaces from Query Name as user types
  fldQueryName.addEventListener('input', () => {
    const pos = fldQueryName.selectionStart;
    const raw = fldQueryName.value;
    const cleaned = slugify(raw);
    if (raw !== cleaned) {
      fldQueryName.value = cleaned;
      // Restore cursor — removed chars were spaces, so just clamp
      fldQueryName.setSelectionRange(
        Math.min(pos, cleaned.length),
        Math.min(pos, cleaned.length)
      );
    }
    // Live-clear error once user starts typing
    if (cleaned) setError('queryName', '');
  });

  // Live-clear errors on other required fields
  fldDisplayName.addEventListener('input', () => { if (fldDisplayName.value.trim()) setError('displayName', ''); });
  fldDescription.addEventListener('input', () => { if (fldDescription.value.trim()) setError('description', ''); });
  fldKql.addEventListener('input',         () => { if (fldKql.value.trim())         setError('kqlQuery', ''); });

  // Tactic pill toggle
  tacticsGrid.addEventListener('click', (e) => {
    const pill = e.target.closest('.tactic-pill');
    if (!pill) return;
    pill.classList.toggle('selected');
  });

  // Button actions
  btnPreview.addEventListener('click',  handlePreview);
  btnDownload.addEventListener('click', handleDownload);
  btnCopy.addEventListener('click',     handleCopy);
  btnClear.addEventListener('click',    handleClear);

  // Prevent accidental form submit (e.g. Enter key)
  form.addEventListener('submit', (e) => e.preventDefault());

  // Render tactics pills on load
  renderTactics();

})();
