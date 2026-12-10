const database = new Promise((resolve, reject) => {
  const request = indexedDB.open('agua-alerta', 1);
  request.onupgradeneeded = () => {
    request.result.createObjectStore('reports', { keyPath: 'id', autoIncrement: true });
    request.result.createObjectStore('alerts', { keyPath: 'id', autoIncrement: true });
  };
  request.onsuccess = () => resolve(request.result);
  request.onerror = () => reject(request.error);
});

database.catch(() => {});

async function transaction(storeName, mode, run) {
  const db = await database;
  return new Promise((resolve, reject) => {
    const tx = db.transaction(storeName, mode);
    const request = run(tx.objectStore(storeName));
    tx.oncomplete = () => resolve(request.result);
    tx.onabort = () => reject(tx.error ?? new Error('Operação interrompida'));
  });
}

export function readAll(storeName) {
  return transaction(storeName, 'readonly', store => store.getAll());
}

export function insert(storeName, item) {
  return transaction(storeName, 'readwrite', store => store.add(item));
}

export function loadPlan() {
  try {
    const saved = JSON.parse(localStorage.getItem('agua-alerta-plan'));
    if (Array.isArray(saved) && saved.length === 6 && saved.every(value => typeof value === 'boolean')) return saved;
  } catch {
    // The sample remains available when browser storage is disabled.
  }
  return [true, true, true, false, false, false];
}

export function savePlan(plan) {
  localStorage.setItem('agua-alerta-plan', JSON.stringify(plan));
}
