import express from "express";
import session from "express-session";
import passport from "passport";
import { config } from "../config.js";
import { setupPassport } from "../auth/google-oauth.js";
import type { OAuthUser } from "../auth/google-oauth.js";

export function createHttpServer() {
  const app = express();

  // Session middleware
  app.use(
    session({
      secret: config.session.secret,
      resave: false,
      saveUninitialized: false,
      cookie: { maxAge: 7 * 24 * 60 * 60 * 1000 }, // 7 days
    })
  );

  // Passport
  setupPassport();
  app.use(passport.initialize());
  app.use(passport.session());

  // Auth routes
  app.get("/auth/google", passport.authenticate("google", { scope: ["profile", "email"] }));

  app.get(
    "/auth/google/callback",
    passport.authenticate("google", { failureRedirect: "/auth/failed" }),
    (_req, res) => {
      res.redirect("/");
    }
  );

  app.get("/auth/failed", (_req, res) => {
    res.status(403).send("Authentication failed. Your email may not be whitelisted.");
  });

  app.get("/auth/logout", (req, res) => {
    req.logout(() => {
      res.redirect("/");
    });
  });

  app.get("/auth/me", (req, res) => {
    if (req.isAuthenticated()) {
      res.json(req.user as OAuthUser);
    } else {
      res.status(401).json({ error: "Not authenticated" });
    }
  });

  // Health check
  app.get("/health", (_req, res) => {
    res.json({ status: "ok", uptime: process.uptime() });
  });

  // Basic client page (minimal for now - connect via WebSocket)
  app.get("/", (req, res) => {
    if (!req.isAuthenticated()) {
      res.send(`
        <!DOCTYPE html>
        <html>
        <head><title>SomeMudd</title></head>
        <body style="background:#1a1a2e;color:#eee;font-family:monospace;display:flex;justify-content:center;align-items:center;height:100vh;margin:0">
          <div style="text-align:center">
            <h1>SomeMudd</h1>
            <p>A living world awaits.</p>
            <a href="/auth/google" style="color:#4af;font-size:1.2em">Sign in with Google</a>
          </div>
        </body>
        </html>
      `);
      return;
    }

    const user = req.user as OAuthUser;
    res.send(`
      <!DOCTYPE html>
      <html>
      <head>
        <title>SomeMudd</title>
        <style>
          * { margin: 0; padding: 0; box-sizing: border-box; }
          body { background: #0a0a1a; color: #c8c8d4; font-family: 'Courier New', monospace; height: 100vh; display: flex; flex-direction: column; }
          #header { padding: 8px 16px; background: #1a1a2e; border-bottom: 1px solid #333; display: flex; justify-content: space-between; align-items: center; }
          #header span { color: #8af; }
          #header a { color: #666; text-decoration: none; }
          #output { flex: 1; overflow-y: auto; padding: 16px; white-space: pre-wrap; line-height: 1.5; }
          #input-bar { padding: 8px 16px; background: #1a1a2e; border-top: 1px solid #333; display: flex; }
          #input { flex: 1; background: #0a0a1a; color: #eee; border: 1px solid #444; padding: 8px 12px; font-family: inherit; font-size: 14px; outline: none; }
          #input:focus { border-color: #8af; }
          .event { color: #7a7; }
          .error { color: #e55; }
          .system { color: #8af; }
        </style>
      </head>
      <body>
        <div id="header">
          <span>SomeMudd</span>
          <span>${user.displayName} (${user.role})</span>
          <a href="/auth/logout">logout</a>
        </div>
        <div id="output"></div>
        <div id="input-bar">
          <input id="input" type="text" placeholder="Enter command..." autofocus />
        </div>
        <script>
          const output = document.getElementById('output');
          const input = document.getElementById('input');
          const protocol = location.protocol === 'https:' ? 'wss:' : 'ws:';
          const ws = new WebSocket(protocol + '//' + location.host + '/ws');

          function ansiToHtml(text) {
            return text
              .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
              .replace(/\\x1b\\[0m/g, '</span>')
              .replace(/\\x1b\\[1;33m/g, '<span style="color:#fd0;font-weight:bold">')
              .replace(/\\x1b\\[1;36m/g, '<span style="color:#4df;font-weight:bold">')
              .replace(/\\x1b\\[1;32m/g, '<span style="color:#4f4;font-weight:bold">')
              .replace(/\\x1b\\[33m/g, '<span style="color:#da0">')
              .replace(/\\x1b\\[0;90m/g, '<span style="color:#666">')
              .replace(/\\x1b\\[1m/g, '<span style="font-weight:bold">');
          }

          function appendOutput(html, className) {
            const div = document.createElement('div');
            if (className) div.className = className;
            div.innerHTML = html;
            output.appendChild(div);
            output.scrollTop = output.scrollHeight;
          }

          ws.onopen = () => appendOutput('<span style="color:#8af">Connected to SomeMudd.</span>', 'system');
          ws.onclose = () => appendOutput('<span style="color:#e55">Disconnected.</span>', 'error');

          ws.onmessage = (e) => {
            const msg = JSON.parse(e.data);
            switch (msg.type) {
              case 'output': appendOutput(ansiToHtml(msg.text)); break;
              case 'event': appendOutput(ansiToHtml(msg.text), 'event'); break;
              case 'error': appendOutput(ansiToHtml(msg.text), 'error'); break;
              case 'system': appendOutput(ansiToHtml(msg.text), 'system'); break;
            }
          };

          input.addEventListener('keydown', (e) => {
            if (e.key === 'Enter' && input.value.trim()) {
              const cmd = input.value.trim();
              appendOutput('<span style="color:#666">&gt; ' + cmd + '</span>');
              ws.send(JSON.stringify({ type: 'command', input: cmd }));
              input.value = '';
            }
          });
        </script>
      </body>
      </html>
    `);
  });

  return app;
}
