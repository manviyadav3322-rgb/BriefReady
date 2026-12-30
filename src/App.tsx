import { useEffect, useRef, useState } from 'react';
import Landing from './components/Landing';
import Workspace from './components/Workspace';
import { empty, load, makeDraft, save } from './draft';
import { analyze } from './engine/analyze';
import { CloudError, createBrief, fetchBrief, payload, updateBrief } from './cloud';
export default function App() {
  const [draft, setDraft] = useState(load);
  const [toast, setToast] = useState('');
  useEffect(() => save(draft), [draft]);
  useEffect(() => { if (!toast) return; const t = setTimeout(() => setToast(''), 2500); return () => clearTimeout(t); }, [toast]);
  const [busy, setBusy] = useState(false);
  const [cooling, setCooling] = useState(false);
  const running = useRef(false);
  async function run(input: string) {
    const text = input.trim();
    if (!text || running.current || cooling) return;
    running.current = true; setBusy(true); setCooling(true); setTimeout(() => setCooling(false), 3000);
    try { const { audit, source } = await analyze(text); setDraft(makeDraft(text, audit, source)); window.scrollTo(0, 0); }
    finally { running.current = false; setBusy(false); }
  }
  // Shared links: ?brief=<slug>. Unsynced local edits to the same brief win over the server copy.
  const [wanted] = useState(() => new URLSearchParams(location.search).get('brief'));
  const [opening, setOpening] = useState(() => !!wanted && !(draft.slug === wanted && payload(draft) !== draft.synced));
  useEffect(() => {
    if (!wanted || !opening) return;
    fetchBrief(wanted).then(setDraft).catch(() => {
      if (draft.slug !== wanted) history.replaceState(null, '', location.pathname);
      setToast(draft.slug === wanted ? 'Offline: showing the copy on this device.' : 'That saved brief could not be opened.');
    }).finally(() => setOpening(false));
  }, []);
  useEffect(() => {
    if (opening || !draft.slug) return;
    const body = payload(draft);
    if (body === draft.synced) return;
    const t = setTimeout(() => updateBrief(draft)
      .then(() => setDraft(d => (d.slug === draft.slug ? { ...d, synced: body } : d)))
      .catch(() => setToast('Cloud sync failed. Changes are saved on this device.')), 1000);
    return () => clearTimeout(t);
  }, [draft, opening]);
  const [saving, setSaving] = useState(false);
  const [link, setLink] = useState('');
  async function share() {
    setSaving(true); setLink('');
    const current = draft, body = payload(current);
    const url = (current.slug ? updateBrief(current).then(() => current.slug) : createBrief(current)).then(slug => {
      setDraft(d => ({ ...d, slug, synced: body }));
      history.replaceState(null, '', `?brief=${slug}`);
      return `${location.origin}${location.pathname}?brief=${slug}`;
    });
    // Started before the save finishes so Safari still treats it as part of the tap.
    let write: Promise<boolean> = Promise.resolve(false);
    const blob = url.then(u => new Blob([u], { type: 'text/plain' }));
    blob.catch(() => {}); // a failed save is reported below
    try { write = navigator.clipboard.write([new ClipboardItem({ 'text/plain': blob })]).then(() => true, () => false); } catch { /* older browser */ }
    try {
      const u = await url;
      const copied = (await write) || (await navigator.clipboard.writeText(u).then(() => true, () => false));
      if (copied) setToast('Saved. Link copied.'); else setLink(u);
    } catch (e) {
      setToast(e instanceof CloudError && e.status === 503 ? 'Cloud save isn’t set up. Your brief is saved on this device.' : 'Couldn’t save a link. Your brief is safe on this device.');
    } finally { setSaving(false); }
  }
  function reset() {
    if (draft.slug && payload(draft) !== draft.synced) updateBrief(draft).catch(() => {});
    history.replaceState(null, '', location.pathname); setLink(''); setDraft(empty);
  }
  async function copy(text: string, done: string) {
    try { await navigator.clipboard.writeText(text); setToast(done); }
    catch { setToast('Copy failed. Allow clipboard access and try again.'); }
  }
  return (<>
    {opening ? <p className="p-10 text-center">Opening saved brief…</p> : draft.reviewed
      ? <Workspace onShare={share} saving={saving} link={link} draft={draft} setDraft={setDraft} copy={copy} onNew={() => { if (confirm('Start a new request? This clears the draft on this device.')) reset(); }} />
      : <Landing text={draft.raw} onText={raw => setDraft({ ...empty, raw })} busy={busy} locked={busy || cooling} onReview={() => run(draft.raw)} onExample={run} />}
    <div role="status" className="pointer-events-none fixed inset-x-0 bottom-6 flex justify-center">
      {toast && <p className="rounded-xl bg-ink px-4 py-2 text-sm text-white shadow-lg">{toast}</p>}
    </div>
  </>);
}
