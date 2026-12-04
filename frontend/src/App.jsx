import { useEffect, useState } from 'react';
import { api, API_BASE_URL } from './api';

const CATEGORIES = ['All', 'Appetizer', 'Main Course', 'Dessert', 'Beverage', 'Special'];

export default function App() {
  const [health, setHealth] = useState(null);
  const [user, setUser] = useState(() => {
    const saved = localStorage.getItem('restaurant_user');
    return saved ? JSON.parse(saved) : null;
  });

  // Auth form state
  const [authMode, setAuthMode] = useState('login');
  const [authForm, setAuthForm] = useState({ name: '', email: '', password: '' });

  // Menu state
  const [items, setItems] = useState([]);
  const [activeCategory, setActiveCategory] = useState('All');
  const [search, setSearch] = useState('');
  const [loadingMenu, setLoadingMenu] = useState(false);

  // Add item form state
  const [menuForm, setMenuForm] = useState({
    name: '',
    description: '',
    price: '',
    category: 'Main Course',
    imageUrl: '',
  });

  // Scraper state
  const [scrapeUrl, setScrapeUrl] = useState(`${API_BASE_URL}/sample-menu-page`);
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState(null);

  function showNotice(type, text) {
    setNotice({ type, text });
  }

  async function fetchHealth() {
    try {
      const { data } = await api.get('/api/health');
      setHealth(data);
    } catch {
      setHealth({ connected: false, database: 'food', collection: 'menu_data' });
    }
  }

  async function fetchMenu(cat = activeCategory, query = search) {
    setLoadingMenu(true);
    try {
      const params = {};
      if (cat && cat !== 'All') params.category = cat;
      if (query.trim()) params.search = query.trim();
      const { data } = await api.get('/api/menu', { params });
      setItems(data.items || []);
    } catch (err) {
      showNotice('error', err.response?.data?.error || 'Failed to load menu records');
    } finally {
      setLoadingMenu(false);
    }
  }

  useEffect(() => {
    fetchHealth();
    fetchMenu('All', '');
  }, []);

  async function handleAuthSubmit(e) {
    e.preventDefault();
    setBusy(true);
    setNotice(null);
    try {
      const endpoint = authMode === 'register' ? '/api/auth/register' : '/api/auth/login';
      const payload =
        authMode === 'register'
          ? authForm
          : { email: authForm.email, password: authForm.password };
      const { data } = await api.post(endpoint, payload);

      localStorage.setItem('restaurant_token', data.token);
      localStorage.setItem('restaurant_user', JSON.stringify(data.user));
      setUser(data.user);
      setAuthForm({ name: '', email: '', password: '' });
      showNotice('success', data.message);
    } catch (err) {
      showNotice('error', err.response?.data?.error || 'Authentication failed');
    } finally {
      setBusy(false);
    }
  }

  function handleLogout() {
    localStorage.removeItem('restaurant_token');
    localStorage.removeItem('restaurant_user');
    setUser(null);
    showNotice('success', 'Logged out');
  }

  async function handleAddMenuItem(e) {
    e.preventDefault();
    setBusy(true);
    setNotice(null);
    try {
      const { data } = await api.post('/api/menu', {
        ...menuForm,
        price: Number(menuForm.price),
      });
      setMenuForm({
        name: '',
        description: '',
        price: '',
        category: 'Main Course',
        imageUrl: '',
      });
      showNotice('success', data.message);
      await fetchMenu(activeCategory, search);
    } catch (err) {
      showNotice('error', err.response?.data?.error || 'Could not add menu item');
    } finally {
      setBusy(false);
    }
  }

  async function handleDelete(id) {
    setBusy(true);
    setNotice(null);
    try {
      const { data } = await api.delete(`/api/menu/${id}`);
      setItems((prev) => prev.filter((item) => item._id !== id));
      showNotice('success', data.message);
    } catch (err) {
      showNotice('error', err.response?.data?.error || 'Could not delete menu item');
    } finally {
      setBusy(false);
    }
  }

  async function handleScrape(e) {
    e.preventDefault();
    setBusy(true);
    setNotice(null);
    try {
      const { data } = await api.post('/api/scrape', { url: scrapeUrl });
      showNotice('success', data.message);
      await fetchMenu(activeCategory, search);
    } catch (err) {
      showNotice('error', err.response?.data?.error || 'Scraping failed');
    } finally {
      setBusy(false);
    }
  }

  return (
    <>
      <header className="topbar">
        <div className="topbar-inner">
          <div className="brand">
            <div className="brand-mark">S</div>
            <div>
              <h1>Spice &amp; Ember</h1>
              <small>Restaurant MERN Application (CSE 3395)</small>
            </div>
          </div>

          <div className="status-row">
            <span className={`pill ${health?.connected ? 'ok' : 'err'}`}>
              {health?.connected
                ? `MongoDB: ${health.database}.${health.collection}`
                : 'Backend / DB Offline'}
            </span>
            <span className="pill">API: {API_BASE_URL}</span>
            {user && (
              <>
                <span className="pill ok">Hi, {user.name}</span>
                <button type="button" className="btn btn-secondary" onClick={handleLogout}>
                  Logout
                </button>
              </>
            )}
          </div>
        </div>
      </header>

      <main className="container">
        <section className="hero">
          <div>
            <h2>Menu Management &amp; Scraper Dashboard</h2>
            <p>
              Connected to MongoDB database <strong>food</strong> and collection{' '}
              <strong>menu_data</strong> via Mongoose, Express.js, and React.
            </p>
          </div>
          <span className="pill">{items.length} Menu Item(s) Loaded</span>
        </section>

        {notice && <div className={`banner ${notice.type}`}>{notice.text}</div>}

        <div className="grid-layout">
          <aside className="stack">
            {!user ? (
              <section className="card">
                <h3>Account Access</h3>
                <div className="tabs">
                  <button
                    type="button"
                    className={`tab-btn ${authMode === 'login' ? 'active' : ''}`}
                    onClick={() => setAuthMode('login')}
                  >
                    Login
                  </button>
                  <button
                    type="button"
                    className={`tab-btn ${authMode === 'register' ? 'active' : ''}`}
                    onClick={() => setAuthMode('register')}
                  >
                    Register
                  </button>
                </div>

                <form onSubmit={handleAuthSubmit}>
                  {authMode === 'register' && (
                    <div className="field">
                      <label htmlFor="auth-name">Full Name</label>
                      <input
                        id="auth-name"
                        type="text"
                        required
                        minLength={2}
                        value={authForm.name}
                        onChange={(e) => setAuthForm({ ...authForm, name: e.target.value })}
                        placeholder="e.g. Aarav Sharma"
                      />
                    </div>
                  )}

                  <div className="field">
                    <label htmlFor="auth-email">Email</label>
                    <input
                      id="auth-email"
                      type="email"
                      required
                      value={authForm.email}
                      onChange={(e) => setAuthForm({ ...authForm, email: e.target.value })}
                      placeholder="chef@example.com"
                    />
                  </div>

                  <div className="field">
                    <label htmlFor="auth-password">Password</label>
                    <input
                      id="auth-password"
                      type="password"
                      required
                      minLength={6}
                      value={authForm.password}
                      onChange={(e) => setAuthForm({ ...authForm, password: e.target.value })}
                      placeholder="Minimum 6 characters"
                    />
                  </div>

                  <button type="submit" className="btn btn-primary" disabled={busy}>
                    {authMode === 'register' ? 'Create Account' : 'Sign In'}
                  </button>
                </form>
                <p className="hint">Log in or register to insert, scrape, or delete menu items.</p>
              </section>
            ) : (
              <>
                <section className="card">
                  <h3>Add Menu Record</h3>
                  <form onSubmit={handleAddMenuItem}>
                    <div className="field">
                      <label htmlFor="dish-name">Dish Name</label>
                      <input
                        id="dish-name"
                        type="text"
                        required
                        minLength={2}
                        value={menuForm.name}
                        onChange={(e) => setMenuForm({ ...menuForm, name: e.target.value })}
                        placeholder="e.g. Paneer Tikka Masala"
                      />
                    </div>

                    <div className="field">
                      <label htmlFor="dish-price">Price ($)</label>
                      <input
                        id="dish-price"
                        type="number"
                        step="0.01"
                        min="0.01"
                        required
                        value={menuForm.price}
                        onChange={(e) => setMenuForm({ ...menuForm, price: e.target.value })}
                        placeholder="14.99"
                      />
                    </div>

                    <div className="field">
                      <label htmlFor="dish-category">Category</label>
                      <select
                        id="dish-category"
                        value={menuForm.category}
                        onChange={(e) => setMenuForm({ ...menuForm, category: e.target.value })}
                      >
                        {CATEGORIES.filter((c) => c !== 'All').map((cat) => (
                          <option key={cat} value={cat}>
                            {cat}
                          </option>
                        ))}
                      </select>
                    </div>

                    <div className="field">
                      <label htmlFor="dish-desc">Description</label>
                      <textarea
                        id="dish-desc"
                        rows={3}
                        required
                        minLength={3}
                        value={menuForm.description}
                        onChange={(e) =>
                          setMenuForm({ ...menuForm, description: e.target.value })
                        }
                        placeholder="Ingredients, flavor notes, or serving style..."
                      />
                    </div>

                    <button type="submit" className="btn btn-primary" disabled={busy}>
                      Save to MongoDB
                    </button>
                  </form>
                </section>

                <section className="card">
                  <h3>Menu Web Scraper</h3>
                  <form onSubmit={handleScrape}>
                    <div className="field">
                      <label htmlFor="scrape-url">Target Menu URL</label>
                      <input
                        id="scrape-url"
                        type="url"
                        required
                        value={scrapeUrl}
                        onChange={(e) => setScrapeUrl(e.target.value)}
                      />
                    </div>

                    <div className="stack" style={{ gap: '8px' }}>
                      <button type="submit" className="btn btn-primary" disabled={busy}>
                        Scrape &amp; Store in menu_data
                      </button>
                      <button
                        type="button"
                        className="btn btn-secondary"
                        onClick={() => setScrapeUrl(`${API_BASE_URL}/sample-menu-page`)}
                      >
                        Use Built-In Demo Menu URL
                      </button>
                    </div>
                  </form>
                  <p className="hint">
                    Fetches HTML with Axios, parses dishes with Cheerio, and inserts validated
                    records into <code>food.menu_data</code>.
                  </p>
                </section>
              </>
            )}
          </aside>

          <section>
            <div className="toolbar">
              <div className="filter-pills">
                {CATEGORIES.map((cat) => (
                  <button
                    key={cat}
                    type="button"
                    className={`filter-pill ${activeCategory === cat ? 'active' : ''}`}
                    onClick={() => {
                      setActiveCategory(cat);
                      fetchMenu(cat, search);
                    }}
                  >
                    {cat}
                  </button>
                ))}
              </div>

              <div style={{ display: 'flex', gap: '8px' }}>
                <input
                  className="search-input"
                  type="search"
                  placeholder="Search dishes..."
                  value={search}
                  onChange={(e) => {
                    const val = e.target.value;
                    setSearch(val);
                    fetchMenu(activeCategory, val);
                  }}
                />
                <button
                  type="button"
                  className="btn btn-secondary"
                  onClick={() => fetchMenu(activeCategory, search)}
                >
                  Refresh
                </button>
              </div>
            </div>

            {loadingMenu ? (
              <div className="card">Loading menu records from MongoDB...</div>
            ) : items.length === 0 ? (
              <div className="card">
                No menu items found in <code>food.menu_data</code>. Sign in and add a dish or run
                the Menu Web Scraper!
              </div>
            ) : (
              <div className="menu-grid">
                {items.map((item) => (
                  <article key={item._id} className="menu-card">
                    <div>
                      <div className="menu-card-top">
                        <h4>{item.name}</h4>
                        <span className="price">${Number(item.price).toFixed(2)}</span>
                      </div>
                      <p className="menu-desc">{item.description}</p>
                    </div>

                    <div className="menu-meta">
                      <div style={{ display: 'flex', gap: '6px', flexWrap: 'wrap' }}>
                        <span className="badge">{item.category}</span>
                        {item.source === 'scraped' && (
                          <span className="badge scraped">scraped</span>
                        )}
                      </div>
                      {user && (
                        <button
                          type="button"
                          className="btn btn-danger"
                          disabled={busy}
                          onClick={() => handleDelete(item._id)}
                        >
                          Delete
                        </button>
                      )}
                    </div>
                  </article>
                ))}
              </div>
            )}
          </section>
        </div>
      </main>
    </>
  );
}
