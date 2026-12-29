const { Admin, User } = require('../models');

// For API calls: answer 401 and say which login page to open
async function requireUser(req, res, next) {
  req.user = req.session.userId && (await User.findById(req.session.userId));
  if (!req.user) return res.status(401).json({ error: 'Please log in first', login: '/' });
  next();
}

async function requireAdmin(req, res, next) {
  const admin = req.session.adminId && (await Admin.exists({ _id: req.session.adminId }));
  if (!admin) return res.status(401).json({ error: 'Please log in as admin first', login: '/adminlogin.html' });
  next();
}

// For pages: go to the login page
function requireUserPage(req, res, next) {
  if (!req.session.userId) return res.redirect('/');
  next();
}

function requireAdminPage(req, res, next) {
  if (!req.session.adminId) return res.redirect('/adminlogin.html');
  next();
}

module.exports = { requireUser, requireAdmin, requireUserPage, requireAdminPage };
