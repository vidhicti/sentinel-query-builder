# 🛡️ Sentinel Hunting Query ARM Template Generator

A lightweight, dependency-free web tool for security analysts to quickly build and download ready-to-deploy **Azure Sentinel ARM templates** for threat hunting queries.

**Live site:** https://&lt;your-username&gt;.github.io/sentinel-query-builder

---

## What It Does

Fills the gap between writing a KQL hunting query and deploying it to Microsoft Sentinel. Instead of hand-crafting ARM JSON, fill in a form and get a deployment-ready `.json` file in seconds.

Each generated file follows the `Microsoft.OperationalInsights/workspaces/savedSearches` ARM resource schema and can be committed to a repository and deployed via Azure CLI, Portal, or CI/CD pipeline.

---

## How to Use

### 1. Open the tool

Open the live site above, or run locally by opening `index.html` directly in any modern browser — no server, no install, no build step required.

### 2. Fill in the form

| Field | Required | Notes |
|---|---|---|
| **Query Name** | ✅ | Used as the filename and ARM resource name. Spaces are auto-stripped as you type. |
| **Display Name** | ✅ | Human-readable title shown in Sentinel. |
| **Description** | ✅ | What the query detects and why it matters. |
| **KQL Query** | ✅ | The full Kusto query. Monospace editor for readability. |
| **MITRE Techniques** | optional | Comma-separated IDs, e.g. `T1078,T1110`. |
| **Tactics** | optional | Click to toggle one or more MITRE ATT&CK tactic pills. |

### 3. Preview → Download → Commit

1. Click **Preview JSON** to validate and inspect the generated ARM template.
2. Click **Download JSON** to save `<QueryName>.json` to your machine.
3. Move the file into the `queries/` folder and commit it:

```bash
mv ~/Downloads/DetectSuspiciousLogin.json queries/
git add queries/DetectSuspiciousLogin.json
git commit -m "Add DetectSuspiciousLogin hunting query"
git push
```

### 4. Deploy to Azure Sentinel

**Azure CLI:**
```bash
az deployment group create \
  --resource-group <your-rg> \
  --template-file queries/DetectSuspiciousLogin.json \
  --parameters workspace=<your-workspace-name>
```

**Azure Portal:** Navigate to **Deploy a custom template** → upload the `.json` file → set the `workspace` parameter.

---

## How to Deploy This Tool (GitHub Pages)

Pushing to `main` automatically deploys the site via GitHub Actions.

1. Fork or clone this repo.
2. In your repo settings, ensure **GitHub Pages** is set to serve from the `gh-pages` branch (Actions will create it on first push).
3. Push any change to `main` — the workflow in `.github/workflows/deploy.yml` handles the rest.
4. Your live URL will be: `https://<your-username>.github.io/sentinel-query-builder`

The workflow uses [`peaceiris/actions-gh-pages@v3`](https://github.com/peaceiris/actions-gh-pages) and only needs the built-in `GITHUB_TOKEN` — no extra secrets required.

---

## Output Format

```json
{
  "$schema": "https://schema.management.azure.com/schemas/2019-04-01/deploymentTemplate.json#",
  "contentVersion": "1.0.0.0",
  "parameters": {
    "workspace": { "type": "String" }
  },
  "resources": [
    {
      "type": "Microsoft.OperationalInsights/workspaces/savedSearches",
      "apiVersion": "2020-08-01",
      "name": "[concat(parameters('workspace'), '/QueryName')]",
      "location": "[resourceGroup().location]",
      "properties": {
        "eTag": "*",
        "displayName": "Human Readable Title",
        "category": "Hunting Queries",
        "query": "\n<KQL here>\n",
        "version": 1,
        "tags": [
          { "name": "description", "value": "..." },
          { "name": "tactics", "value": "Persistence,Execution" },
          { "name": "relevantTechniques", "value": "T1078,T1110" }
        ]
      }
    }
  ]
}
```

> `tactics` and `relevantTechniques` tags are only included when those fields are populated.

---

## No Dependencies

- Plain HTML + CSS + JavaScript
- No npm, no bundler, no framework
- Works offline and locally via `file://`
- Compatible with all modern browsers (Chrome, Firefox, Edge, Safari)

---

## Project Structure

```
sentinel-query-builder/
├── .github/
│   └── workflows/
│       └── deploy.yml   ← GitHub Actions → GitHub Pages
├── queries/             ← Commit your downloaded .json files here
├── index.html           ← The app
├── style.css            ← Styling
├── app.js               ← Logic
├── .gitignore
└── README.md
```
