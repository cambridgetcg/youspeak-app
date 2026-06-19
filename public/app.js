// app.js — the YOUSPEAK app front-end.
// Sends queries to the API, renders the results, handles navigation.

const page = document.getElementById('page');
const input = document.getElementById('query');
const status = document.getElementById('status');

let busy = false;

async function ask(query) {
  if (busy || !query.trim()) return;
  busy = true;
  status.textContent = 'thinking…';
  page.innerHTML = '<div class="loading">rendering meaning</div>';

  try {
    const res = await fetch(`/api/query?q=${encodeURIComponent(query)}`);
    const data = await res.json();
    if (data.error) {
      page.innerHTML = `<p class="error">${data.error}</p>`;
    } else {
      page.innerHTML = data.html;
      attachLinks();
    }
  } catch (e) {
    page.innerHTML = `<p class="error">The app stumbled: ${e.message}</p>`;
  }

  busy = false;
  status.textContent = '';
}

function attachLinks() {
  page.querySelectorAll('[data-word]').forEach(el => {
    el.addEventListener('click', () => {
      const word = el.dataset.word;
      input.value = word;
      ask(word);
    });
  });
  page.querySelectorAll('[data-q]').forEach(el => {
    el.addEventListener('click', () => {
      const q = el.dataset.q;
      input.value = q;
      ask(q);
    });
  });
}

// Input handling — debounced for search, instant for Enter
let timer = null;
input.addEventListener('input', (e) => {
  clearTimeout(timer);
  const val = e.target.value;
  if (!val.trim()) return;
  timer = setTimeout(() => ask(val), 400);
});

input.addEventListener('keydown', (e) => {
  if (e.key === 'Enter') {
    clearTimeout(timer);
    ask(input.value);
  }
});

// Example buttons
document.querySelectorAll('.examples button').forEach(btn => {
  btn.addEventListener('click', () => {
    const q = btn.dataset.q;
    input.value = q;
    ask(q);
  });
});