const menu = document.querySelector('.menu-toggle');
const navigation = document.querySelector('#main-nav');
menu?.addEventListener('click', () => {
  const open = menu.getAttribute('aria-expanded') !== 'true';
  menu.setAttribute('aria-expanded', String(open));
  menu.setAttribute('aria-label', open ? 'Close navigation' : 'Open navigation');
  navigation.classList.toggle('open', open);
});
document.addEventListener('keydown', e => {
  if (e.key === 'Escape' && menu?.getAttribute('aria-expanded') === 'true') {
    menu.click(); menu.focus();
  }
});
if ('IntersectionObserver' in window && !matchMedia('(prefers-reduced-motion: reduce)').matches) {
  document.documentElement.classList.add('motion');
  const observer = new IntersectionObserver(entries => {
    for (const entry of entries) if (entry.isIntersecting) {
      entry.target.classList.add('visible'); observer.unobserve(entry.target);
    }
  }, {threshold: .09});
  document.querySelectorAll('.reveal').forEach(el => observer.observe(el));
}
const filters = document.querySelectorAll('.filter');
filters.forEach(button => button.addEventListener('click', () => {
  filters.forEach(other => {
    const active = other === button;
    other.classList.toggle('active', active);
    other.setAttribute('aria-pressed', String(active));
  });
  document.querySelectorAll('.filter-target [data-type]').forEach(card => {
    card.hidden = button.dataset.filter !== 'all' && card.dataset.type !== button.dataset.filter;
  });
}));
const finder = document.querySelector('#assessment-next');
finder?.addEventListener('click', () => {
  const pest = document.querySelector('#pest-choice');
  const property = document.querySelector('#property-choice');
  const result = document.querySelector('#assessment-result');
  result.replaceChildren();
  if (!pest.value) {
    result.textContent = 'Please choose a concern to continue.';
    pest.focus(); return;
  }
  const message = document.createElement('p');
  message.textContent = pest.value === 'unknown' ? 'Start with a property assessment.' : 'Recommended starting point: ' + pest.selectedOptions[0].textContent + '.';
  const link = document.createElement('a');
  link.className = 'button secondary'; link.textContent = 'Continue to assessment';
  link.href = '/contact.html?' + new URLSearchParams({service:pest.value, property:property.value});
  result.append(message, link);
});
const form = document.querySelector('#quote-form');
if (form) {
  const qs = new URLSearchParams(location.search);
  for (const name of ['service', 'property']) {
    const value = qs.get(name), field = form.elements[name];
    if (value && Array.from(field.options).some(option => option.value === value)) field.value = value;
  }
  let live = false;
  try {
    const response = await fetch('/api/status', {headers:{Accept:'application/json'}});
    if (response.ok && response.headers.get('content-type')?.includes('application/json')) live = (await response.json()).acceptsRequests === true;
  } catch {}
  if (live) document.querySelector('#form-mode').textContent = 'Fields marked * are required. Your enquiry will be saved for review by the site operator.';
  form.addEventListener('submit', async e => {
    e.preventDefault();
    if (!form.reportValidity()) return;
    const status = form.querySelector('.form-status');
    status.classList.remove('error'); status.replaceChildren();
    const payload = Object.fromEntries(new FormData(form));
    payload.consent = form.elements.consent.checked;
    const button = form.querySelector('button[type=submit]');
    button.disabled = true; button.textContent = 'Preparing request…';
    try {
      if (!live) {
        const draft = {reference:'PREVIEW-'+Date.now().toString(36).toUpperCase(), ...payload};
        status.textContent = 'Preview request prepared. Nothing was sent. Download the example request to review the data.';
        const download = document.createElement('button');
        download.type = 'button'; download.className = 'button secondary'; download.textContent = 'Download example request';
        download.addEventListener('click', () => {
          const url = URL.createObjectURL(new Blob([JSON.stringify(draft,null,2)],{type:'application/json'}));
          const a = document.createElement('a'); a.href = url; a.download = 'nestward-assessment-example.json'; a.click();
          setTimeout(() => URL.revokeObjectURL(url),1000);
        });
        status.append(document.createElement('br'),download);
      } else {
        const response = await fetch('/api/requests',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(payload)});
        const result = await response.json();
        if (!response.ok) throw new Error(result.error || 'Please try again.');
        status.textContent='Request received. Reference: '+result.reference+'.'; form.reset();
      }
    } catch (error) {
      status.classList.add('error'); status.textContent=error.message === 'Failed to fetch' ? 'Could not connect. Please try again.' : error.message;
    } finally {button.disabled=false;button.textContent='Submit assessment request';}
  });
}

const signChecks = [...document.querySelectorAll('.sign-check')];
for (const checkbox of signChecks) checkbox.addEventListener('change',()=>{
  const selected = signChecks.filter(item=>item.checked);
  document.querySelector('#sign-count').textContent=selected.length+' '+(selected.length===1?'sign':'signs')+' selected';
  const guidance = document.querySelector('#sign-guidance');
  guidance.textContent = selected.length ? 'Include the signs you selected when describing your concern. An assessment can help explain the next steps.' : 'Record what you have noticed and discuss it with a professional.';
});
