const express = require('express');
const { register, login } = require('../controllers/authController');

const router = express.Router();

// POST /api/auth/register - 注册
router.post('/register', register);

// POST /api/auth/login - 登录
router.post('/login', login);

module.exports = router;
