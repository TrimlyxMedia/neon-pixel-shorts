// Install before the first module, so even import failures reach the terminal.
if (location.search.includes('mode=')) {
  const report = (message) => fetch('/log', { method: 'POST', body: String(message) }).catch(() => {});
  addEventListener(
    'error',
    (e) =>
      report(
        e.message
          ? e.message + ' ' + e.filename + ' line ' + e.lineno
          : 'Failed to load ' + (e.target.src || e.target.href || 'a page module'),
      ),
    true,
  );
  addEventListener('unhandledrejection', (e) => report(e.reason?.stack || e.reason));
  const original = console.error;
  console.error = (...parts) => {
    original(...parts);
    report(parts.join(' '));
  };
}
