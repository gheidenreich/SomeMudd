import passport from "passport";
import { Strategy as GoogleStrategy } from "passport-google-oauth20";
import { config } from "../config.js";
import { isWhitelisted, getRoleForEmail } from "./whitelist.js";

export interface OAuthUser {
  googleId: string;
  email: string;
  displayName: string;
  role: string;
}

export function setupPassport(): void {
  passport.serializeUser((user, done) => {
    done(null, user);
  });

  passport.deserializeUser((user: OAuthUser, done) => {
    done(null, user);
  });

  if (!config.google.clientId || !config.google.clientSecret) {
    console.warn("[auth] Google OAuth not configured - set GOOGLE_CLIENT_ID and GOOGLE_CLIENT_SECRET");
    return;
  }

  passport.use(
    new GoogleStrategy(
      {
        clientID: config.google.clientId,
        clientSecret: config.google.clientSecret,
        callbackURL: config.google.callbackUrl,
      },
      (_accessToken, _refreshToken, profile, done) => {
        const email = profile.emails?.[0]?.value;
        if (!email) {
          return done(new Error("No email found in Google profile"));
        }

        if (!isWhitelisted(email)) {
          return done(new Error(`Email ${email} is not whitelisted`));
        }

        const user: OAuthUser = {
          googleId: profile.id,
          email,
          displayName: profile.displayName ?? email.split("@")[0],
          role: getRoleForEmail(email),
        };

        done(null, user);
      }
    )
  );
}
