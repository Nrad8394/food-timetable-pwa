/**
 * Android Chrome only shares some file types (text/plain yes, application/json no),
 * so shared files go out as .txt. Downloads stay .json. Import accepts both.
 */
export function fileFor(baseName, text, mode) {
  return mode === 'share'
    ? new File([text], `${baseName}.txt`, { type: 'text/plain' })
    : new File([text], `${baseName}.json`, { type: 'application/json' });
}

export function canShareFiles() {
  try {
    const f = fileFor('x', '{}', 'share');
    return !!navigator.canShare?.({ files: [f] });
  } catch {
    return false;
  }
}

/** Share a JSON file through the phone's share menu, or download it. */
export async function shareOrDownload(baseName, text, mode = 'auto') {
  const shareable = fileFor(baseName, text, 'share');
  if (mode === 'auto' && navigator.canShare?.({ files: [shareable] })) {
    await navigator.share({ files: [shareable], title: baseName });
    return 'shared';
  }
  const file = fileFor(baseName, text, 'download');
  const url = URL.createObjectURL(file);
  const a = Object.assign(document.createElement('a'), { href: url, download: file.name });
  document.body.append(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
  return 'downloaded';
}

/** Let the user pick a file and return its text. Rejects if they cancel. */
export function pickFile(accept = '.json,.txt,application/json,text/plain') {
  return new Promise((resolve, reject) => {
    // The input must be in the page: iPhone Safari ignores detached file inputs.
    const input = Object.assign(document.createElement('input'), { type: 'file', accept, hidden: true, id: 'filepick' });
    document.getElementById('filepick')?.remove();
    document.body.append(input);
    const done = () => input.remove();
    input.addEventListener('change', () => {
      const f = input.files?.[0];
      done();
      if (!f) return reject(new Error('No file chosen.'));
      f.text().then(resolve, reject);
    });
    input.addEventListener('cancel', () => { done(); reject(new Error('No file chosen.')); });
    input.click();
  });
}
