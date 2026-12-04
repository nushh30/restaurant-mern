const mongoose = require('mongoose');

const MENU_CATEGORIES = [
  'Appetizer',
  'Main Course',
  'Dessert',
  'Beverage',
  'Special',
];

/**
 * Mongoose schema for menu records stored in the "menu_data" collection.
 */
const menuItemSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, 'Dish name is required'],
      trim: true,
      minlength: [2, 'Dish name must be at least 2 characters'],
      maxlength: [100, 'Dish name cannot exceed 100 characters'],
    },
    description: {
      type: String,
      required: [true, 'Description is required'],
      trim: true,
      minlength: [3, 'Description must be at least 3 characters'],
      maxlength: [500, 'Description cannot exceed 500 characters'],
    },
    price: {
      type: Number,
      required: [true, 'Price is required'],
      min: [0.01, 'Price must be greater than 0'],
      max: [100000, 'Price is too high'],
    },
    category: {
      type: String,
      required: [true, 'Category is required'],
      enum: {
        values: MENU_CATEGORIES,
        message: `Category must be one of: ${MENU_CATEGORIES.join(', ')}`,
      },
      default: 'Main Course',
    },
    isAvailable: {
      type: Boolean,
      default: true,
    },
    imageUrl: {
      type: String,
      trim: true,
      default: '',
    },
    source: {
      type: String,
      enum: ['manual', 'scraped'],
      default: 'manual',
    },
    sourceUrl: {
      type: String,
      trim: true,
      default: '',
    },
    createdBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      default: null,
    },
  },
  {
    timestamps: true,
    collection: 'menu_data',
  }
);

const MenuItem = mongoose.model('MenuItem', menuItemSchema);

module.exports = { MenuItem, MENU_CATEGORIES };
