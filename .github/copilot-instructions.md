# ReVoid Permanent Project Rules

1. Use JavaScript ES modules for both client and server code.
2. Follow the existing `client/src` and `server/src` architecture.
3. Prefer reusable React components over duplicated UI.
4. Keep controllers thin and focused on HTTP concerns.
5. Keep business logic inside services.
6. Validate all backend inputs before processing them.
7. Never trust frontend authorization decisions.
8. Follow secure authentication practices, including server-side enforcement and safe cookie handling.
9. Use proper HTTP status codes for all API responses.
10. Handle errors consistently through the centralized error middleware.
11. Write tests for critical business logic.
12. Never expose sensitive user information in responses or logs.
13. Never hardcode secrets or credentials.
14. Avoid unnecessary dependencies and abstractions.
15. Do not modify unrelated functionality.
16. Explain significant architectural decisions in code or documentation.
17. Preserve existing working features during changes.
18. Use descriptive, consistent naming conventions.
19. Maintain responsive, accessible UI behavior.
20. Never implement real-money payment collection or payouts until applicable legal and regulatory requirements have been verified.

## Mobile-first policy

21. Design every feature mobile-first.
22. Support viewport widths starting at 320px.
23. Use responsive Tailwind utilities and avoid fixed-width layouts that cause overflow.
24. Make navigation touch-friendly and use a mobile drawer for dashboard sidebars.
25. Adapt tables for narrow screens.
26. Make charts, dialogs, forms and cards responsive.
27. Avoid hover-only interactions.
28. Respect mobile safe areas.
29. Test portrait and landscape layouts.
30. Maintain keyboard and screen-reader accessibility.

Required viewport checks are 320px, 360px, 375px, 390px, 430px, 768px, 1024px,
1280px and 1440px. A feature is not complete until it works properly at these
viewport sizes.

## Authentication and account rules

31. Every user has one unified player profile; never create separate FFI and FFM accounts or profiles.
32. Never allow public registration as SUPER_ADMIN or client-supplied role escalation.
33. Keep password hashes, auth tokens, reset tokens and verification tokens out of API responses and logs.
34. Store only secure hashes of password-reset and email-verification tokens.
35. Use server-side authorization for every protected operation.
36. Use HttpOnly authentication cookies and verify JWT signature, expiration, issuer, audience and session version.
37. Require CSRF protection for authenticated state-changing requests.
38. Never rely on CORS alone as CSRF protection.
39. Use secure, appropriate SameSite cookie settings for the actual frontend/backend deployment topology.
40. Provision SUPER_ADMIN accounts only through the controlled CLI and refuse overwrite or promotion.
41. Do not claim email delivery works unless a real provider is configured and tested.
42. Keep email verification policy configurable and do not block development by default.
43. Use generic password-reset responses to avoid account enumeration.
44. Test authentication, authorization, profile updates and password security before marking a feature complete.
