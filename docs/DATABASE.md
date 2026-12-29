# ReVoid Database Design

## Current database behavior

The backend connects to MongoDB through Mongoose. The health endpoint reports the
current connection state. No domain collections are created by Milestone 1.

## Planned collections

Future milestones will introduce collections for:

- Users and authentication credentials
- Player profiles and game identities
- Tournament definitions
- Tournament registrations
- Matches and match participants
- Results and leaderboard snapshots
- Administrative audit events

## Current User collection

Milestone 2 adds a User collection with:

- username and normalized email
- Argon2id passwordHash
- USER/SUPER_ADMIN role
- email verification and active status
- unified displayName, ign, freeFireUid, avatar and bio
- passwordChangedAt and authSessionVersion
- hashed email verification and password reset tokens with expirations

Username and email have unique indexes. Free Fire UID has a sparse unique index.
UID validation accepts 8 to 20 digits; this is a conservative format policy and
must be reviewed against verified provider requirements before future tournament
logic.

Password hashes and security token hashes are excluded from normal queries and
API serialization.

Milestone 3 uses the existing unified User collection. FFI/FFM compatibility
remains tournament configuration and does not create separate profiles.

## Compatibility rule

FFI and FFM compatibility must be stored as explicit tournament configuration.
The platform must not infer compatibility or assume cross-version participation.

## Design principles

- Use Mongoose schemas with explicit validation.
- Store immutable audit-sensitive events when required.
- Use indexes for frequent query paths.
- Keep authorization and role checks outside Mongoose schema concerns.
- Avoid embedding unbounded arrays.
- Document migrations and backward compatibility before schema changes.

No production database credentials are stored in this repository.
