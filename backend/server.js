const express = require('express');
const cors = require('cors');
const dotenv = require('dotenv');
const mongoose = require('mongoose');
const connectDB = require('./config/db');
const authRoutes = require('./routes/auth');
const menuRoutes = require('./routes/menu');
const scrapeRoutes = require('./routes/scrape');

dotenv.config();

const app = express();
const PORT = process.env.PORT || 5000;

const allowedOrigins = (process.env.CORS_ORIGIN || '')
  .split(',')
  .map((o) => o.trim())
  .filter(Boolean);

app.use(
  cors({
    origin(origin, callback) {
      if (!origin || allowedOrigins.length === 0 || allowedOrigins.includes(origin)) {
        return callback(null, true);
      }
      return callback(null, true);
    },
    credentials: true,
  })
);
app.use(express.json());

// Root & health endpoints
app.get('/', (req, res) => {
  res.json({
    service: 'Restaurant MERN API',
    database: mongoose.connection.name || 'food',
    collection: 'menu_data',
    status: mongoose.connection.readyState === 1 ? 'connected' : 'disconnected',
  });
});

app.get('/api/health', (req, res) => {
  res.json({
    status: 'ok',
    connected: mongoose.connection.readyState === 1,
    database: mongoose.connection.name || 'food',
    collection: 'menu_data',
    timestamp: new Date().toISOString(),
  });
});

// Built-in demo HTML restaurant menu page for scraping verification
app.get('/sample-menu-page', (req, res) => {
  res.type('html').send(`<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <title>Chef's Harvest Bistro - Sample Menu</title>
</head>
<body>
  <h1>Chef's Harvest Bistro Menu</h1>
  <section class="menu-list">
    <article class="menu-item" data-category="Appetizer">
      <h2 class="dish-name">Crispy Garlic Bruschetta</h2>
      <p class="dish-desc">Toasted sourdough topped with vine-ripened tomatoes, basil, and aged balsamic.</p>
      <span class="dish-category">Appetizer</span>
      <span class="dish-price">$8.50</span>
    </article>
    <article class="menu-item" data-category="Main Course">
      <h2 class="dish-name">Smoked Butter Chicken Bowl</h2>
      <p class="dish-desc">Charred tandoori chicken simmered in spiced tomato-cashew gravy with saffron rice.</p>
      <span class="dish-category">Main Course</span>
      <span class="dish-price">$16.99</span>
    </article>
    <article class="menu-item" data-category="Main Course">
      <h2 class="dish-name">Truffle Mushroom Risotto</h2>
      <p class="dish-desc">Creamy arborio rice slow-cooked with wild mushrooms, parmesan, and truffle oil.</p>
      <span class="dish-category">Main Course</span>
      <span class="dish-price">$18.25</span>
    </article>
    <article class="menu-item" data-category="Dessert">
      <h2 class="dish-name">Classic Tiramisu</h2>
      <p class="dish-desc">Espresso-soaked ladyfingers layered with whipped mascarpone and cocoa dust.</p>
      <span class="dish-category">Dessert</span>
      <span class="dish-price">$7.95</span>
    </article>
    <article class="menu-item" data-category="Beverage">
      <h2 class="dish-name">Mango Mint Cooler</h2>
      <p class="dish-desc">Fresh Alphonso mango puree shaken with crushed mint, lime, and sparkling water.</p>
      <span class="dish-category">Beverage</span>
      <span class="dish-price">$5.50</span>
    </article>
  </section>
</body>
</html>`);
});

// API Routes
app.use('/api/auth', authRoutes);
app.use('/api/menu', menuRoutes);
app.use('/api/scrape', scrapeRoutes);

// Global error handler
app.use((err, req, res, next) => {
  if (err.name === 'ValidationError') {
    const messages = Object.values(err.errors).map((e) => e.message);
    return res.status(400).json({ error: messages.join('; ') });
  }
  if (err.name === 'CastError') {
    return res.status(400).json({ error: 'Invalid identifier format' });
  }
  console.error('Server error:', err);
  res.status(err.status || 500).json({
    error: err.message || 'Internal server error',
  });
});

async function startServer() {
  try {
    await connectDB();
    app.listen(PORT, () => {
      console.log(`Restaurant API running on http://localhost:${PORT}`);
    });
  } catch (err) {
    console.error('Failed to connect to MongoDB:', err.message);
    process.exit(1);
  }
}

startServer();
