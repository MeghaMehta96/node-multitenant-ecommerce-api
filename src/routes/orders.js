const express = require('express');
const { getOrders, getOrder, createOrder, updateOrderStatus } = require('../controllers/orderController');
const { authenticate } = require('../middleware/auth');
const { authorize } = require('../middleware/rbac');
const { enforceTenantIsolation } = require('../middleware/tenantIsolation');

const router = express.Router();

router.use(authenticate, enforceTenantIsolation);

router.get('/', getOrders);
router.get('/:id', getOrder);
router.post('/', authorize('customer'), createOrder);
router.patch('/:id/status', authorize('admin', 'vendor'), updateOrderStatus);

module.exports = router;
