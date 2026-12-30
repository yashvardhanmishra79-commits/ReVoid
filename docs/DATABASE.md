# ReVoid Database Design

## Implemented collections

The application uses Mongoose models for `User`, `Tournament`,
`TournamentRegistration`, `Match`, `MatchResult`, and `AuditLog`.

- Users have unique normalized username and email indexes, plus a sparse unique
  Free Fire UID index. Password and one-time-token hashes are excluded from
  normal queries and serialization.
- Tournaments store lifecycle state, compatibility, format, dates, capacity,
  counters, and internal registration participant claims.
- Registrations have a unique `(tournament, user)` index and an index supporting
  status-based roster queries.
- Match results have a unique `(match, registration)` index.
- Audit logs record privileged operations without storing credentials.

## Registration integrity

Tournament registration writes participant claims and capacity counters with an
atomic update to the tournament document. This prevents concurrent requests from
claiming the same captain or teammate and prevents the registered counter from
exceeding capacity. Registration records, claims, counters and audit events are
wrapped in a MongoDB transaction when the deployment supports transactions.
Standalone development MongoDB does not support transactions; registration uses
the same atomic claim/counter reservation and compensates reservations if the
subsequent registration write fails.

Production startup requires a replica set or `mongos`. MongoDB Atlas provides a
transaction-capable replica set. No destructive migration is needed: the
internal claim arrays default to empty, and legacy registrations remain
protected by a database conflict check until they are next changed. Existing
data is not deleted or rewritten on startup.

`registeredCount` counts registered tournament entries (teams/solo entries), not
individual players. `participantIds` and `activeRegistrationIds` are internal
coordination fields and are never returned by API serializers.

## Validation and compatibility

Schemas use explicit types, enums, limits and indexes. FFI and FFM compatibility
is an explicit tournament property; a unified User profile is used for both.
Payment collection and payouts remain disabled. No production database
credentials are stored in this repository.
