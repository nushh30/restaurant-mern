const express = require('express');
const axios = require('axios');
const cheerio = require('cheerio');
const { MenuItem, MENU_CATEGORIES } = require('../models/MenuItem');
const { authMiddleware } = require('../middleware/auth');

const router = express.Router();

function normalizeCategory(raw) {
  if (!raw) return 'Special';
  const lower = raw.toLowerCase();
  if (lower.includes('appetizer') || lower.includes('starter')) return 'Appetizer';
  if (lower.includes('dessert') || lower.includes('sweet')) return 'Dessert';
  if (lower.includes('beverage') || lower.includes('drink')) return 'Beverage';
  if (lower.includes('main')) return 'Main Course';
  if (MENU_CATEGORIES.includes(raw.trim())) return raw.trim();
  return 'Special';
}

function parsePrice(text) {
  if (!text) return null;
  const match = String(text).replace(/,/g, '').match(/(\d+(?:\.\d{1,2})?)/);
  if (!match) return null;
  const value = Number(match[1]);
  return Number.isFinite(value) && value > 0 ? value : null;
}

function extractMenuItems($, sourceUrl) {
  const candidates = [];
  const selectors = ['.menu-item', '[data-menu-item]', 'article', '.dish-card', '.card'];

  for (const selector of selectors) {
    const nodes = $(selector);
    if (nodes.length === 0) continue;

    nodes.each((_, el) => {
      const card = $(el);
      const name = (
        card.find('.dish-name, .item-name, h2, h3, h4').first().text() || ''
      ).trim();
      const description = (
        card.find('.dish-desc, .description, p').first().text() || ''
      ).trim();
      const priceText = (
        card.find('.dish-price, .price, [data-price]').first().text() ||
        card.text()
      ).trim();
      const categoryRaw = (
        card.attr('data-category') ||
        card.find('.dish-category, .category').first().text() ||
        ''
      ).trim();
      const imageUrl = (card.find('img').first().attr('src') || '').trim();

      const price = parsePrice(priceText);
      if (name.length >= 2 && price) {
        candidates.push({
          name: name.slice(0, 100),
          description: (description || `Imported from ${sourceUrl}`).slice(0, 500),
          price,
          category: normalizeCategory(categoryRaw),
          imageUrl,
          source: 'scraped',
          sourceUrl,
        });
      }
    });

    if (candidates.length > 0) break;
  }

  return candidates;
}

// POST /api/scrape - Scrape menu items from a URL and store them in food.menu_data
router.post('/', authMiddleware, async (req, res, next) => {
  try {
    const { url } = req.body;
    if (!url || typeof url !== 'string') {
      return res.status(400).json({ error: 'A valid HTTP/HTTPS URL is required' });
    }

    let parsedUrl;
    try {
      parsedUrl = new URL(url.trim());
    } catch {
      return res.status(400).json({ error: 'Invalid URL format' });
    }

    if (!['http:', 'https:'].includes(parsedUrl.protocol)) {
      return res.status(400).json({ error: 'Only http:// and https:// URLs are supported' });
    }

    const response = await axios.get(parsedUrl.toString(), {
      timeout: 10000,
      headers: {
        'User-Agent': 'RestaurantMERNBot/1.0 (+https://render.com)',
        Accept: 'text/html,application/xhtml+xml',
      },
    });

    const $ = cheerio.load(response.data);
    const extracted = extractMenuItems($, parsedUrl.toString());

    if (extracted.length === 0) {
      return res.status(422).json({
        error: 'No menu items with dish names and prices were detected on that page.',
      });
    }

    const inserted = [];
    let skipped = 0;

    for (const entry of extracted.slice(0, 20)) {
      const exists = await MenuItem.findOne({ name: entry.name });
      if (exists) {
        skipped += 1;
        continue;
      }
      const created = await MenuItem.create({
        ...entry,
        createdBy: req.user.id,
      });
      inserted.push(created);
    }

    res.status(201).json({
      message: `Scraped ${extracted.length} items: saved ${inserted.length} new record(s) to food.menu_data${skipped ? `, skipped ${skipped} existing` : ''}.`,
      found: extracted.length,
      insertedCount: inserted.length,
      skippedCount: skipped,
      items: inserted,
    });
  } catch (err) {
    if (axios.isAxiosError(err)) {
      return res.status(502).json({
        error: `Failed to fetch target URL: ${err.message}`,
      });
    }
    next(err);
  }
});

module.exports = router;
