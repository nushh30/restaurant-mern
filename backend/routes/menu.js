const express = require('express');
const mongoose = require('mongoose');
const { MenuItem, MENU_CATEGORIES } = require('../models/MenuItem');
const { authMiddleware } = require('../middleware/auth');

const router = express.Router();

// GET /api/menu - Retrieve all menu records from food.menu_data
router.get('/', async (req, res, next) => {
  try {
    const { category, search } = req.query;
    const filter = {};

    if (category && category !== 'All') {
      filter.category = category;
    }
    if (search && String(search).trim()) {
      const regex = new RegExp(String(search).trim(), 'i');
      filter.$or = [{ name: regex }, { description: regex }];
    }

    const items = await MenuItem.find(filter).sort({ createdAt: -1 });
    res.json({
      count: items.length,
      categories: MENU_CATEGORIES,
      items,
    });
  } catch (err) {
    next(err);
  }
});

// GET /api/menu/:id - Retrieve a single menu record
router.get('/:id', async (req, res, next) => {
  try {
    if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
      return res.status(400).json({ error: 'Invalid menu item ID' });
    }

    const item = await MenuItem.findById(req.params.id);
    if (!item) {
      return res.status(404).json({ error: 'Menu item not found' });
    }
    res.json({ item });
  } catch (err) {
    next(err);
  }
});

// POST /api/menu - Insert a new menu record
router.post('/', authMiddleware, async (req, res, next) => {
  try {
    const { name, description, price, category, isAvailable, imageUrl } = req.body;
    const item = await MenuItem.create({
      name,
      description,
      price: Number(price),
      category,
      isAvailable: isAvailable !== undefined ? Boolean(isAvailable) : true,
      imageUrl: imageUrl || '',
      source: 'manual',
      createdBy: req.user.id,
    });

    res.status(201).json({
      message: 'Menu item added to food.menu_data',
      item,
    });
  } catch (err) {
    next(err);
  }
});

// PUT /api/menu/:id - Update a menu record
router.put('/:id', authMiddleware, async (req, res, next) => {
  try {
    if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
      return res.status(400).json({ error: 'Invalid menu item ID' });
    }

    const item = await MenuItem.findByIdAndUpdate(
      req.params.id,
      req.body,
      { new: true, runValidators: true }
    );
    if (!item) {
      return res.status(404).json({ error: 'Menu item not found' });
    }

    res.json({ message: 'Menu item updated', item });
  } catch (err) {
    next(err);
  }
});

// DELETE /api/menu/:id - Delete a menu record
router.delete('/:id', authMiddleware, async (req, res, next) => {
  try {
    if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
      return res.status(400).json({ error: 'Invalid menu item ID' });
    }

    const deleted = await MenuItem.findByIdAndDelete(req.params.id);
    if (!deleted) {
      return res.status(404).json({ error: 'Menu item not found' });
    }

    res.json({
      message: 'Menu item deleted from food.menu_data',
      deletedId: deleted._id,
    });
  } catch (err) {
    next(err);
  }
});

module.exports = router;
