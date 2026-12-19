require('dotenv').config();

const crypto = require('node:crypto');
const path = require('node:path');
const bcrypt = require('bcryptjs');
const express = require('express');
const session = require('express-session');

const app = express();
const usersByEmail = new Map();
const production = process.env.NODE_ENV === 'production';
const sessionSecret = process.env.SESSION_SECRET ||
  (production ? '' : 'local-only-session-secret-change-before-deploy');

if (!sessionSecret) {
  throw new Error('SESSION_SECRET must be set when NODE_ENV=production.');
}

app.use(express.json());
app.use(express.urlencoded({ extended: false }));
app.use(session({
  name: 'cookie-session-demo',
  secret: sessionSecret,
  resave: false,
  saveUninitialized: false,
  cookie: {
    httpOnly: true,
    sameSite: 'lax',
    secure: production,
    maxAge: 1000 * 60 * 60 * 24
  }
}));
app.use(express.static(path.join(__dirname, 'public')));

function toPublicUser(user) {
  return { id: user.id, name: user.name, email: user.email };
}

function currentUser(req) {
  const email = req.session.userEmail;
  return email ? usersByEmail.get(email) : null;
}

function requireLogin(req, res, next) {
  const user = currentUser(req);
  if (!user) {
    return res.status(401).json({ error: 'Please log in to continue.' });
  }
  req.user = user;
  next();
}

function startSession(req, user, res, statusCode) {
  req.session.regenerate((error) => {
    if (error) {
      return res.status(500).json({ error: 'Unable to start a session.' });
    }
    req.session.userEmail = user.email;
    res.status(statusCode).json({ user: toPublicUser(user) });
  });
}

function validEmail(email) {
  return email.length <= 254 && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
}

app.get('/api/me', (req, res) => {
  const user = currentUser(req);
  res.json({ user: user ? toPublicUser(user) : null });
});

app.post('/api/register', async (req, res, next) => {
  try {
    const body = req.body || {};
    const name = String(body.name || '').trim();
    const email = String(body.email || '').trim().toLowerCase();
    const password = String(body.password || '');

    if (name.length < 2 || name.length > 80 || !validEmail(email) ||
        password.length < 8 || Buffer.byteLength(password, 'utf8') > 72) {
      return res.status(400).json({
        error: 'Enter a name, valid email, and password between 8 and 72 bytes.'
      });
    }
    if (usersByEmail.has(email)) {
      return res.status(409).json({ error: 'An account already uses that email.' });
    }

    const user = {
      id: crypto.randomUUID(),
      name,
      email,
      passwordHash: await bcrypt.hash(password, 10)
    };
    usersByEmail.set(email, user);
    startSession(req, user, res, 201);
  } catch (error) {
    next(error);
  }
});

app.post('/api/login', async (req, res, next) => {
  try {
    const body = req.body || {};
    const email = String(body.email || '').trim().toLowerCase();
    const password = String(body.password || '');
    const user = usersByEmail.get(email);

    if (!user || !(await bcrypt.compare(password, user.passwordHash))) {
      return res.status(401).json({ error: 'Email or password is incorrect.' });
    }
    startSession(req, user, res, 200);
  } catch (error) {
    next(error);
  }
});

app.get('/api/private', requireLogin, (req, res) => {
  res.json({ message: `Your session is active, ${req.user.name}.` });
});

app.post('/api/logout', (req, res) => {
  req.session.destroy((error) => {
    if (error) {
      return res.status(500).json({ error: 'Unable to end the session.' });
    }
    res.clearCookie('cookie-session-demo', {
      httpOnly: true,
      sameSite: 'lax',
      secure: production
    });
    res.json({ ok: true });
  });
});

if (require.main === module) {
  const port = Number(process.env.PORT || 3000);
  app.listen(port, () => {
    console.log(`Cookie session demo listening at http://localhost:${port}`);
  });
}

module.exports = { app, usersByEmail };
