import { useEffect, useState } from "react";
import { StudioVersionHistory } from "../../core/studio/StudioVersionHistory";

function formatDate(value) {
  return new Intl.DateTimeFormat(undefined, {
    dateStyle: "medium",
    timeStyle: "short"
  }).format(new Date(value));
}

export default function StudioVersionPanel({ project, onRestore }) {
  const [versions, setVersions] = useState([]);
  const [label, setLabel] = useState("");
  const [notice, setNotice] = useState("");
  const [busy, setBusy] = useState(false);

  async function refresh() {
    try {
      setVersions(await StudioVersionHistory.list(project.id));
    } catch {
      setNotice("Version history is unavailable in this browser. Your current project remains unchanged.");
    }
  }

  useEffect(() => {
    let active = true;
    StudioVersionHistory.list(project.id)
      .then(items => { if (active) setVersions(items); })
      .catch(() => { if (active) setNotice("Version history is unavailable in this browser."); });
    return () => { active = false; };
  }, [project.id]);

  async function saveVersion(event) {
    event.preventDefault();
    setBusy(true);
    setNotice("");
    try {
      await StudioVersionHistory.create(project, label || "Creative checkpoint");
      setLabel("");
      await refresh();
      setNotice("Checkpoint saved on this device. Your current working version has not changed.");
    } catch (error) {
      setNotice(error.message || "The checkpoint could not be saved.");
    } finally {
      setBusy(false);
    }
  }

  async function restoreVersion(version) {
    if (!window.confirm(`Restore “${version.label}”? A safety checkpoint of your current work will be saved first.`)) return;
    setBusy(true);
    setNotice("");
    try {
      const snapshot = await StudioVersionHistory.restore(project, version.id);
      const saved = onRestore(snapshot);
      if (saved === false) {
        setNotice("The restored version could not be saved to your project. Your checkpoint remains available in version history.");
      } else {
        await refresh();
        setNotice(`Restored “${version.label}”. A safety checkpoint was saved before the restore.`);
      }
    } catch (error) {
      setNotice(error.message || "This version could not be restored.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <details className="studio-version-panel">
      <summary>
        <span>VERSION HISTORY</span>
        <span className="studio-version-panel-summary-note">Save checkpoints · restore earlier work · stored on this device</span>
      </summary>
      <div className="studio-version-panel-content">
        <form className="studio-version-create" onSubmit={saveVersion}>
          <input value={label} onChange={event => setLabel(event.target.value)} maxLength={100} placeholder="Name this checkpoint (e.g. First complete draft)" aria-label="Checkpoint name" />
          <button type="submit" className="studio-primary-button" disabled={busy}>SAVE CHECKPOINT</button>
        </form>
        {versions.length ? (
          <div className="studio-version-list">
            {versions.map(version => (
              <div className="studio-version-item" key={version.id}>
                <div className="studio-version-item-copy">
                  <strong>{version.label}</strong>
                  <small>{formatDate(version.createdAt)} · {(version.snapshotBytes / 1024).toFixed(1)} KB</small>
                </div>
                <button type="button" className="studio-version-restore" onClick={() => restoreVersion(version)} disabled={busy}>RESTORE THIS VERSION</button>
              </div>
            ))}
          </div>
        ) : (
          <p className="studio-version-empty">No checkpoints yet. Save one before a major edit, milestone or publishing step.</p>
        )}
        {notice && <p className="studio-version-notice" role="status">{notice}</p>}
      </div>
    </details>
  );
}
