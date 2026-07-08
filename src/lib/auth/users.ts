import bcrypt from "bcryptjs";

/**
 * Demo user directory.
 *
 * These are INTENTIONALLY public demo accounts (shown on the login page and
 * documented in SECURITY.md): passwords are still bcrypt-hashed and verified
 * exactly like production credentials would be, so the auth path is real.
 */

/** Authorization role gating the ops and volunteer surfaces. */
export type Role = "staff" | "volunteer";

/** A seeded demo account (bcrypt-hashed) standing in for a real IdP. */
export interface DemoUser {
  readonly email: string;
  readonly name: string;
  readonly role: Role;
  /** Assigned post for volunteers (drives the Volunteer Hub). */
  readonly post?: string;
  readonly passwordHash: string;
}

const DEMO_USERS: readonly DemoUser[] = [
  {
    email: "ops@stadiumiq.demo",
    name: "Marcus",
    role: "staff",
    // WorldCup2026!
    passwordHash: "$2b$10$oouOv/qMIKg9uWioEzznAu/NlGXTkT1sxckMBi27vstR6gwT6nrfq",
  },
  {
    email: "volunteer@stadiumiq.demo",
    name: "Yuki",
    role: "volunteer",
    post: "gate-c",
    // GateC2026!
    passwordHash: "$2b$10$xAjluAgk9fY0VBM/yIQ9.uUfmPpJ0F7wTY7gclmryaFWz2vnPhnMK",
  },
];

/** Burned when the email is unknown so both failure paths cost a compare. */
const DUMMY_HASH = "$2b$10$oouOv/qMIKg9uWioEzznAu/NlGXTkT1sxckMBi27vstR6gwT6nrfq";

/**
 * Verify credentials. Unknown email and wrong password are indistinguishable
 * to the caller (same null, comparable timing) — no user enumeration.
 */
export async function verifyCredentials(email: string, password: string): Promise<DemoUser | null> {
  const normalized = email.trim().toLowerCase();
  const user = DEMO_USERS.find((candidate) => candidate.email === normalized);
  const matches = await bcrypt.compare(password, user?.passwordHash ?? DUMMY_HASH);
  return user && matches ? user : null;
}
