const express = require('express');
const passport = require('passport');
const { Strategy: GoogleStrategy } = require('passport-google-oauth20');

const portals = {
  admin: '/admin/adminfunction.html',
  staff: '/staff/stffunction.html',
  patient: '/patient/patfunction.html'
};

function createAuth({ users, findPatientIdByEmail }) {
  const adminEmails = (process.env.ADMIN_EMAILS || '')
    .split(',')
    .map(email => email.trim().toLowerCase())
    .filter(Boolean);
  const staffEmails = (process.env.STAFF_EMAILS || '')
    .split(',')
    .map(email => email.trim().toLowerCase())
    .filter(Boolean);

  passport.use(new GoogleStrategy({
    clientID: process.env.GOOGLE_CLIENT_ID,
    clientSecret: process.env.GOOGLE_CLIENT_SECRET,
    callbackURL: process.env.GOOGLE_CALLBACK_URL,
    passReqToCallback: true
  }, async (request, _accessToken, _refreshToken, profile, done) => {
    try {
      const email = profile.emails?.[0]?.value?.trim().toLowerCase();
      if (!email || profile._json.email_verified !== true) return done(null, false);

      let user = await users.findOne({ email });
      if (!user) {
        const patientId = findPatientIdByEmail(email);
        const role = adminEmails.includes(email)
          ? 'admin'
          : staffEmails.includes(email) ? 'staff' : patientId ? 'patient' : null;
        if (!role) return done(null, false);

        user = {
          email,
          role,
          active: true,
          patientId: role === 'patient' ? patientId : null,
          createdAt: new Date()
        };
        await users.insertOne(user);
      }

      if (user.active !== true) return done(null, false);
      const requestedRole = request.session.oauthRole;
      if (requestedRole !== user.role) return done(null, false, { code: 'role-mismatch' });

      await users.updateOne({ email }, {
        $set: {
          googleId: profile.id,
          displayName: profile.displayName || email,
          lastLoginAt: new Date(),
          termsVersion: request.session.termsVersion,
          termsAcceptedAt: request.session.termsAcceptedAt
        }
      });
      done(null, {
        email,
        role: user.role,
        patientId: user.patientId,
        displayName: profile.displayName || email
      });
    } catch (error) {
      done(error);
    }
  }));

  passport.serializeUser((user, done) => done(null, user.email));
  passport.deserializeUser(async (email, done) => {
    try {
      const user = await users.findOne({ email });
      done(null, user && user.active === true
        ? { email: user.email, role: user.role, patientId: user.patientId, displayName: user.displayName }
        : false);
    } catch (error) {
      done(error);
    }
  });

  const router = express.Router();
  router.post('/google/start', (request, response) => {
    const { role, termsAccepted } = request.body || {};
    if (!Object.prototype.hasOwnProperty.call(portals, role)) {
      return response.status(400).json({ error: 'Choose a valid portal.' });
    }
    if (termsAccepted !== true) {
      return response.status(400).json({ error: 'Please read and accept the Terms and Conditions before signing in.' });
    }

    request.session.oauthRole = role;
    request.session.termsVersion = '2.0';
    request.session.termsAcceptedAt = new Date().toISOString();
    request.session.save(error => {
      if (error) return response.status(500).json({ error: 'Could not start Google sign-in.' });
      response.json({ authorizationUrl: '/auth/google' });
    });
  });

  router.get('/google', (request, response, next) => {
    if (!request.session.oauthRole || !request.session.termsAcceptedAt) {
      return response.redirect('/Log%20in/login.html?error=sign-in-expired');
    }
    passport.authenticate('google', {
      scope: ['profile', 'email'],
      prompt: 'select_account'
    })(request, response, next);
  });

  router.get('/callback/google', (request, response, next) => {
    passport.authenticate('google', (error, user, info) => {
      if (error) return next(error);
      if (!user) {
        const reason = info?.code === 'role-mismatch' ? 'role-mismatch' : 'not-authorized';
        return response.redirect(`/Log%20in/login.html?error=${reason}`);
      }
      request.logIn(user, loginError => {
        if (loginError) return next(loginError);
        const destination = portals[user.role];
        request.session.oauthRole = null;
        request.session.termsVersion = null;
        request.session.termsAcceptedAt = null;
        response.redirect(destination);
      });
    })(request, response, next);
  });

  router.get('/me', (request, response) => {
    if (!request.isAuthenticated()) return response.status(401).json({ error: 'Not signed in.' });
    const { email, role, patientId, displayName } = request.user;
    response.json({ email, role, patientId, displayName, authProvider: 'google' });
  });

  router.post('/logout', (request, response, next) => {
    request.logout(error => {
      if (error) return next(error);
      request.session.destroy(sessionError => {
        if (sessionError) return next(sessionError);
        response.clearCookie('connect.sid');
        response.status(204).end();
      });
    });
  });

  const requireRole = (...roles) => (request, response, next) => {
    if (!request.isAuthenticated()) return response.status(401).json({ error: 'Sign in required.' });
    if (!roles.includes(request.user.role)) return response.status(403).json({ error: 'You do not have access to this.' });
    next();
  };
  return { router, requireRole };
}

module.exports = { createAuth };