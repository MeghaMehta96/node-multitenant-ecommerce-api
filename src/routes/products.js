const express = require('express');
const { body } = require('express-validator');
const {
  getProducts,
  getProduct,
  createProduct,
  updateProduct,
  deleteProduct
} = require('../controllers/productController');
const { authenticate } = require('../middleware/auth');
const { authorize } = require('../middleware/rbac');
const { enforceTenantIsolation } = require('../middleware/tenantIsolation');

const router = express.Router();

router.use(authenticate, enforceTenantIsolation);

const productValidation = [
  body('name').trim().notEmpty().withMessage('Product name is required'),
  body('sku').trim().notEmpty().withMessage('SKU is required'),
  body('price').isFloat({ min: 0 }).withMessage('Price must be a non-negative number')
];

router.get('/', getProducts);
router.get('/:id', getProduct);
router.post('/', authorize('admin', 'vendor'), productValidation, createProduct);
router.patch('/:id', authorize('admin', 'vendor'), updateProduct);
router.delete('/:id', authorize('admin'), deleteProduct);

module.exports = router;
