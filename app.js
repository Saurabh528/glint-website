(() => {
  const PRODUCTS = window.PRODUCTS;
  const byId = Object.fromEntries(PRODUCTS.map(p => [p.id, p]));
  const $ = (s, el = document) => el.querySelector(s);
  const app = $('#app');
  const inr = n => '₹' + n.toLocaleString('en-IN');
  const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const STYLE_LABEL = { glam: 'Bold & glamorous', dainty: 'Dainty everyday', office: 'Office edit', playful: 'Playful charms' };
  $('#year').textContent = new Date().getFullYear();

  /* ---------------- tracking ---------------- */
  const sid = localStorage.getItem('sid') || (crypto.randomUUID ? crypto.randomUUID() : String(Math.random()).slice(2));
  localStorage.setItem('sid', sid);
  let queue = [];
  const track = (type, data = {}) => { queue.push({ type, ...data }); if (queue.length >= 10) flush(); };
  function flush(useBeacon) {
    if (!queue.length) return;
    const payload = JSON.stringify({ sid, events: queue.splice(0) });
    if (useBeacon && navigator.sendBeacon) navigator.sendBeacon('/api/events', new Blob([payload], { type: 'application/json' }));
    else fetch('/api/events', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: payload, keepalive: true }).catch(() => {});
  }
  setInterval(flush, 5000);

  // time spent on a product page (pauses when the tab is hidden)
  let viewing = null;
  const startView = pid => { stopView(); viewing = { pid, since: Date.now(), ms: 0 }; };
  function stopView() {
    if (!viewing) return;
    const ms = viewing.ms + (viewing.since ? Date.now() - viewing.since : 0);
    if (ms > 500) track('product_time', { pid: viewing.pid, ms });
    viewing = null;
  }
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) {
      if (viewing && viewing.since) { viewing.ms += Date.now() - viewing.since; viewing.since = null; }
      if (viewing) { const pid = viewing.pid; stopView(); viewing = { pid, since: null, ms: 0 }; }
      flush(true);
    } else if (viewing) viewing.since = Date.now();
  });
  window.addEventListener('pagehide', () => { stopView(); flush(true); });

  /* ---------------- cart & wishlist ---------------- */
  let cart = JSON.parse(localStorage.getItem('cart') || '[]').filter(i => byId[i.id]);
  let wish = new Set(JSON.parse(localStorage.getItem('wish') || '[]'));
  const saveCart = () => { localStorage.setItem('cart', JSON.stringify(cart)); renderCart(); };
  const cartCount = () => cart.reduce((s, i) => s + i.qty, 0);
  const cartTotal = () => cart.reduce((s, i) => s + byId[i.id].price * i.qty, 0);

  function addToCart(id, qty = 1) {
    const line = cart.find(i => i.id === id);
    line ? line.qty += qty : cart.push({ id, qty });
    track('add_to_cart', { pid: id });
    saveCart();
    const c = $('.cart-count'); c.classList.remove('bump'); void c.offsetWidth; c.classList.add('bump');
    toast(`${byId[id].name} added to your bag`);
  }
  function setQty(id, qty) {
    const line = cart.find(i => i.id === id);
    if (!line) return;
    if (qty <= 0) { cart = cart.filter(i => i.id !== id); track('remove_from_cart', { pid: id }); }
    else line.qty = qty;
    saveCart();
  }
  function toggleWish(id) {
    const on = !wish.has(id);
    on ? wish.add(id) : wish.delete(id);
    localStorage.setItem('wish', JSON.stringify([...wish]));
    track('wishlist', { pid: id, on });
    document.querySelectorAll(`[data-wish="${id}"]`).forEach(b => { b.textContent = on ? '♥' : '♡'; if (b.classList.contains('wish-btn')) b.textContent = on ? '♥ Saved to wishlist' : '♡ Add to wishlist'; });
    toast(on ? 'Saved to your wishlist' : 'Removed from wishlist');
  }

  function renderCart() {
    $('.cart-count').textContent = cartCount();
    const body = $('.drawer-body'), foot = $('.drawer-foot');
    if (!cart.length) {
      body.innerHTML = `<div class="empty"><p>Your bag is empty — for now.</p><a class="btn" href="#/shop" data-action="close-all">Start shopping</a></div>`;
      foot.innerHTML = ''; return;
    }
    body.innerHTML = cart.map(({ id, qty }) => {
      const p = byId[id];
      return `<div class="line">
        <a href="#/product/${id}" data-action="close-all"><img src="${p.images[0]}" alt=""></a>
        <div><h4>${esc(p.name)}</h4><div class="sub">${esc(p.category)}</div>
          <div class="qty"><button data-dec="${id}" aria-label="Decrease">−</button><span>${qty}</span><button data-inc="${id}" aria-label="Increase">+</button></div>
          <button class="remove" data-remove="${id}">Remove</button></div>
        <div class="price">${inr(p.price * qty)}</div></div>`;
    }).join('');
    foot.innerHTML = `<div class="subtotal"><span>Subtotal</span><strong>${inr(cartTotal())}</strong></div>
      <p class="ship-note">Free shipping on every order at launch.</p>
      <button class="btn block" data-action="checkout">Checkout</button>`;
  }

  /* ---------------- UI helpers ---------------- */
  let toastTimer;
  function toast(msg) { const t = $('.toast'); t.textContent = msg; t.classList.add('show'); clearTimeout(toastTimer); toastTimer = setTimeout(() => t.classList.remove('show'), 2200); }
  const closeAll = () => document.body.classList.remove('cart-open', 'modal-open', 'menu-open');

  function card(p) {
    const alt = p.images[1] ? `<img class="alt" src="${p.images[1]}" alt="" loading="lazy">` : '';
    return `<article class="card">
      <a href="#/product/${p.id}" class="card-img">
        ${p.featured ? '<span class="badge">Most loved</span>' : ''}
        <img src="${p.images[0]}" alt="${esc(p.name)}" loading="lazy">${alt}
      </a>
      <button class="heart" data-wish="${p.id}" aria-label="Wishlist">${wish.has(p.id) ? '♥' : '♡'}</button>
      <button class="quick-add" data-add="${p.id}">Add to bag</button>
      <div class="card-info"><div><a href="#/product/${p.id}"><h3>${esc(p.name)}</h3></a><div class="sub">${STYLE_LABEL[p.style]}</div></div>
        <div class="price">${inr(p.price)}</div></div>
    </article>`;
  }

  /* ---------------- pages ---------------- */
  const img = id => byId[id].images[0];

  function home() {
    const loved = PRODUCTS.filter(p => p.featured).slice(0, 8);
    const cats = [['Earrings', 'E23'], ['Bracelets', 'B11'], ['Rings', 'R02'], ['Necklaces', 'N05'], ['Charms & Keychains', 'C06']];
    return `
    <section class="hero">
      <div class="hero-text fade-in">
        <div class="eyebrow">Semi-precious · Coated · Anti-tarnish</div>
        <h1>Jewellery that makes them ask, <em>“where did you get that?”</em></h1>
        <p>Cute, everyday pieces that go from the boardroom to brunch to the dance floor — dainty when you want quiet, bold when you want the room.</p>
        <div class="hero-actions"><a class="btn" href="#/shop">Shop the collection</a><a class="btn ghost" href="#/about">Our story</a></div>
      </div>
      <div class="hero-mosaic"><img src="${img('E35')}" alt=""><img src="${img('B12')}" alt=""><img src="${img('E19')}" alt=""></div>
    </section>
    <div class="perks">
      <div><strong>Anti-tarnish</strong>Wear it in the shower, we won't tell</div>
      <div><strong>Coated to last</strong>Shine that stays put</div>
      <div><strong>Semi-precious</strong>Crystals, pearls &amp; stones</div>
      <div><strong>Everyday prices</strong>Treat yourself, often</div>
    </div>
    <section class="section">
      <div class="section-head"><h2>Shop by category</h2><a href="#/shop">View all ${PRODUCTS.length}</a></div>
      <div class="cats">${cats.map(([c, id]) => `<a class="cat" href="#/shop?cat=${encodeURIComponent(c)}"><img src="${img(id)}" alt="" loading="lazy"><span>${c}</span></a>`).join('')}</div>
    </section>
    <section class="section" style="padding-top:0">
      <div class="section-head"><h2>Most loved</h2><a href="#/shop">Shop all</a></div>
      <div class="grid">${loved.map(card).join('')}</div>
    </section>
    <section class="section" style="padding-top:0">
      <div class="vibes">
        <div class="vibe dark"><div class="vibe-text"><div class="eyebrow" style="color:#e9c3b4">For the spotlight</div><h3>Bold &amp; glamorous</h3><p>Stacked bangles, statement hoops and molten crystals for nights you want to be remembered.</p><a class="btn ghost" href="#/shop?style=glam">Shop glam</a></div><img src="${img('B14')}" alt="" loading="lazy"></div>
        <div class="vibe"><div class="vibe-text"><div class="eyebrow">Nine to forever</div><h3>The office edit</h3><p>Dainty studs, sleek huggies and fine chains that quietly upgrade every look.</p><a class="btn ghost" href="#/shop?style=office">Shop office</a></div><img src="${img('E17')}" alt="" loading="lazy"></div>
      </div>
    </section>
    ${band()}`;
  }

  function band() {
    return `<section class="band"><h2>Be the first to know</h2><p>We're launching soon. Join the list for first dibs on every piece.</p>
      <form class="soon-form band-form"><input type="email" placeholder="you@email.com" required aria-label="Email"><button class="btn" type="submit">Join</button></form>
      <p class="soon-msg band-msg" aria-live="polite"></p></section>`;
  }

  function shop(params) {
    const cat = params.get('cat') || 'All', style = params.get('style') || 'all', sort = params.get('sort') || 'featured';
    let list = PRODUCTS.filter(p => (cat === 'All' || p.category === cat) && (style === 'all' || p.style === style));
    if (sort === 'low') list = [...list].sort((a, b) => a.price - b.price);
    if (sort === 'high') list = [...list].sort((a, b) => b.price - a.price);
    if (sort === 'featured') list = [...list].sort((a, b) => b.featured - a.featured);
    const link = (k, v) => { const q = new URLSearchParams(params); v === 'All' || v === 'all' ? q.delete(k) : q.set(k, v); const s = q.toString(); return '#/shop' + (s ? '?' + s : ''); };
    const cats = ['All', 'Earrings', 'Bracelets', 'Rings', 'Necklaces', 'Charms & Keychains'];
    const styles = [['all', 'Every vibe'], ['glam', 'Bold & glam'], ['dainty', 'Dainty'], ['office', 'Office'], ['playful', 'Playful']];
    return `
    <div class="shop-head"><h1>${cat === 'All' ? 'The Collection' : esc(cat)}</h1><p>Semi-precious, coated &amp; anti-tarnish — made for every day.</p></div>
    <div class="filters">
      <div class="chips">${cats.map(c => `<a class="chip ${c === cat ? 'on' : ''}" href="${link('cat', c)}">${c}</a>`).join('')}</div>
      <div class="chips">${styles.map(([k, l]) => `<a class="chip ${k === style ? 'on' : ''}" href="${link('style', k)}">${l}</a>`).join('')}
        <select data-sort aria-label="Sort"><option value="featured" ${sort === 'featured' ? 'selected' : ''}>Most loved</option><option value="low" ${sort === 'low' ? 'selected' : ''}>Price: low to high</option><option value="high" ${sort === 'high' ? 'selected' : ''}>Price: high to low</option></select></div>
    </div>
    <section class="section" style="padding-top:28px">
      <div class="result-count">${list.length} piece${list.length === 1 ? '' : 's'}</div>
      <div class="grid">${list.map(card).join('') || '<p>No pieces match — try another filter.</p>'}</div>
    </section>`;
  }

  function product(id) {
    const p = byId[id];
    if (!p) return `<div class="section"><h2>We couldn't find that piece.</h2><p><a class="btn" href="#/shop">Back to shop</a></p></div>`;
    const related = PRODUCTS.filter(x => x.id !== id && (x.category === p.category || x.style === p.style)).sort(() => Math.random() - .5).slice(0, 4);
    return `
    <div class="pdp fade-in">
      <div class="gallery">
        <div class="thumbs">${p.images.map((src, i) => `<button class="${i ? '' : 'on'}" data-thumb="${src}"><img src="${src}" alt=""></button>`).join('')}</div>
        <div class="main-img"><img src="${p.images[0]}" alt="${esc(p.name)}"></div>
      </div>
      <div class="pdp-info">
        <div class="crumbs"><a href="#/shop">Shop</a> / <a href="#/shop?cat=${encodeURIComponent(p.category)}">${esc(p.category)}</a></div>
        <span class="pdp-tag">${STYLE_LABEL[p.style]}</span>
        <h1>${esc(p.name)}</h1>
        <div class="pdp-price">${inr(p.price)}</div>
        <p class="pdp-desc">${p.story ? esc(p.story) : esc(p.desc) + '. Coated and anti-tarnish, so it keeps its glow through every commute, coffee run and celebration.'}</p>
        <div class="buy-row">
          <div class="qty"><button data-pq="-1" aria-label="Decrease">−</button><span id="pq">1</span><button data-pq="1" aria-label="Increase">+</button></div>
          <button class="btn" data-add-pdp="${p.id}">Add to bag — ${inr(p.price)}</button>
        </div>
        <button class="btn ghost wish-btn" data-wish="${p.id}">${wish.has(p.id) ? '♥ Saved to wishlist' : '♡ Add to wishlist'}</button>
        <div class="details">
          <details open><summary>Details</summary><ul>${(p.details || [p.desc]).map(d => `<li>${esc(d)}</li>`).join('')}${p.category === 'Charms & Keychains' ? '' : '<li>Coated finish with anti-tarnish protection</li><li>Nickel- and lead-free</li>'}</ul></details>
          <details><summary>Care</summary><p>Anti-tarnish means low-maintenance — but to keep the sparkle, avoid perfume directly on the piece, wipe with a soft cloth and store in the pouch it comes in.</p></details>
          <details><summary>Shipping</summary><p>We're launching soon! Add it to your bag and join the list at checkout to be first in line.</p></details>
        </div>
      </div>
    </div>
    <section class="section" style="padding-top:0"><div class="section-head"><h2>You may also love</h2></div><div class="grid">${related.map(card).join('')}</div></section>`;
  }

  function about() {
    return `
    <section class="about-hero">
      <div class="hero-text fade-in"><div class="eyebrow">Our story</div><h1>Built on a dream — and a question.</h1>
        <p>“Wait… where did you buy this from?”</p></div>
      <img src="${img('E23')}" alt="">
    </section>
    <article class="story">
      <h2>How Glint began</h2>
      <p>Glint started with a little dream: to bring beautiful jewellery into everyday life — the kind that turns heads in a meeting room, at brunch, at a wedding, or on a quiet walk to the café. Not pieces you save for “someday”, but pieces you reach for every morning.</p>
      <p>We fell in love with jewellery that felt special without feeling precious. So we went looking for designs that are cute, semi-precious, coated to last and anti-tarnish — from dainty studs that sharpen your office look to bold, glamorous stacks made for the spotlight.</p>
      <p>Every piece in our collection is chosen with one test in mind: will it make someone stop you and ask, <em>“where did you get that from?”</em> If the answer is yes, it makes the cut.</p>
      <div class="quote">“Jewellery that turns heads, and makes everyone ask where you got it from.”</div>
      <p>We're a small brand with a big heart, and we're building this one beautiful piece at a time. Thank you for being here at the very beginning.</p>
    </article>
    <div class="gatekeep">
      <div class="stamp">A tiny favour</div>
      <h3>Please don't gatekeep us!</h3>
      <p>Our stock is limited (we like to keep things special), but when someone asks where your earrings are from — tell them. Share the love, tag your friends, spill the secret. We promise we're worth it. ✦</p>
    </div>
    <div class="values">
      <div><strong>Made for every day</strong><span>Coated, anti-tarnish pieces that keep up with real life.</span></div>
      <div><strong>Small batches</strong><span>Limited stock, so your favourites stay a little bit rare.</span></div>
      <div><strong>For every version of you</strong><span>Office-ready and dainty, or bold and glamorous — or both.</span></div>
    </div>
    ${band()}`;
  }

  /* ---------------- router ---------------- */
  function route() {
    stopView(); closeAll();
    const [path, qs] = (location.hash.slice(1) || '/').split('?');
    const params = new URLSearchParams(qs || '');
    const parts = path.split('/').filter(Boolean);
    let html;
    if (parts[0] === 'shop') html = shop(params);
    else if (parts[0] === 'product') { html = product(parts[1]); if (byId[parts[1]]) { track('product_view', { pid: parts[1] }); startView(parts[1]); } }
    else if (parts[0] === 'about') html = about();
    else html = home();
    app.innerHTML = html;
    track('page_view', { page: path + (qs ? '?' + qs : '') });
    const keepScroll = parts[0] === 'shop' && route.last === 'shop';
    if (!keepScroll) window.scrollTo(0, 0);
    route.last = parts[0];
  }
  window.addEventListener('hashchange', route);

  /* ---------------- events ---------------- */
  document.addEventListener('click', e => {
    const t = e.target.closest('[data-action],[data-add],[data-add-pdp],[data-wish],[data-inc],[data-dec],[data-remove],[data-thumb],[data-pq]');
    if (!t) return;
    const d = t.dataset;
    if (d.add) addToCart(d.add);
    else if (d.addPdp) addToCart(d.addPdp, Number($('#pq').textContent));
    else if (d.wish) toggleWish(d.wish);
    else if (d.inc) setQty(d.inc, cart.find(i => i.id === d.inc).qty + 1);
    else if (d.dec) setQty(d.dec, cart.find(i => i.id === d.dec).qty - 1);
    else if (d.remove) setQty(d.remove, 0);
    else if (d.pq) { const el = $('#pq'); el.textContent = Math.max(1, Math.min(10, Number(el.textContent) + Number(d.pq))); }
    else if (d.thumb) { $('.main-img img').src = d.thumb; document.querySelectorAll('.thumbs button').forEach(b => b.classList.toggle('on', b === t)); }
    else if (d.action === 'open-cart') { closeAll(); document.body.classList.add('cart-open'); }
    else if (d.action === 'close-all') closeAll();
    else if (d.action === 'menu') document.body.classList.toggle('menu-open');
    else if (d.action === 'checkout') {
      track('checkout_click', { items: cart.map(i => ({ id: i.id, qty: i.qty })), total: cartTotal() });
      flush();
      document.body.classList.remove('cart-open');
      document.body.classList.add('modal-open');
      $('.modal .soon-msg').textContent = '';
      setTimeout(() => $('#soon-email').focus(), 300);
    }
  });
  document.addEventListener('change', e => {
    if (e.target.matches('[data-sort]')) {
      const [path, qs] = location.hash.slice(1).split('?');
      const q = new URLSearchParams(qs || ''); q.set('sort', e.target.value);
      location.hash = (path || '/shop') + '?' + q;
    }
  });
  document.addEventListener('keydown', e => { if (e.key === 'Escape') closeAll(); });
  document.addEventListener('submit', async e => {
    if (!e.target.matches('.soon-form')) return;
    e.preventDefault();
    const form = e.target, input = $('input', form);
    const msg = form.classList.contains('band-form') ? $('.band-msg') : $('.soon-msg', form);
    const btn = $('button', form); btn.disabled = true;
    try {
      const r = await fetch('/api/subscribe', { method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: input.value, sid, items: cart.map(i => ({ id: i.id, qty: i.qty })) }) });
      // On a plain static host there is no /api: say so honestly instead of pretending it worked.
      if (r.status === 404 || r.status === 405) throw new Error("Our sign-up list isn't open yet — please check back soon. ✦");
      const j = await r.json().catch(() => ({}));
      if (!r.ok) throw new Error(j.error || 'Something went wrong — please try again.');
      track('email_signup');
      msg.textContent = "You're on the list! We'll email you the moment we launch. ✦";
      input.value = '';
    } catch (err) { msg.textContent = err.message || 'Something went wrong — please try again.'; }
    btn.disabled = false;
  });

  renderCart();
  route();
})();
