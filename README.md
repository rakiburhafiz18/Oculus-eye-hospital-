# Oculus Eye Hospital — website and staff administration

## Live pages
- Public website: https://rakiburhafiz18.github.io/Oculus-eye-hospital-/
- Request an appointment: https://rakiburhafiz18.github.io/Oculus-eye-hospital-/appointment.html
- Hospital staff sign-in: https://rakiburhafiz18.github.io/Oculus-eye-hospital-/admin.html

## Daily hospital operation
1. Sign in with the authorized hospital website account (not the email account password).
2. Live appointments opens with today's scheduled appointments in Indian Standard Time. The date search shows earlier or future appointments; records are not deleted by filters.
3. Open pending requests, confirm the doctor and time with the patient, and save the appropriate status. Saved status is verified against the server response. Confirmed rows collapse to a numbered list with **Call patient** and **Details**.
4. Use the side menu to manage doctors, hospital counts, disease slides, advertisements, gallery, approved photos, contact details and visitor analytics.
5. Publish only content and clinical images the hospital is entitled to use. The online form requests contact details, not medical history. Booking requests do not automatically send confirmation messages.

## Deployment and access
GitHub Pages publishes the static site from the main branch. Supabase supplies authenticated administration and published public content. Browser code uses a publishable key, not privileged credentials. Appointment records are protected by row-level security; public submission has column-limited insert permission and must create a pending request. Admin read and update depend on the verified hospital-admin authorization claim. Keep credentials out of this repository.

## Release checks (19 December 2026)
- Live desktop: homepage, two public doctors, 21 disease slides, three published gallery photos and video loaded; no horizontal page overflow observed.
- Appointment page: doctor options loaded, required form fields and date limits present. Success, conflict and server-error handling exercised with simulated responses; no test appointment was submitted to production.
- Logged-out administration: login visible, appointment data and admin menu hidden. Database table and column permissions and row-level policies inspected.
- Inline script syntax, unique element IDs, and both external JavaScript files checked.
- Keep hospital approval of public content, credentials, services, opening hours, statistics and photo/video permissions as a release-owner responsibility. A real authenticated browser acceptance test and final mobile-device acceptance test remain the hospital's sign-off steps.
- Security advisory: leaked-password protection is disabled; this Supabase feature requires an eligible paid plan. See https://supabase.com/docs/guides/auth/password-security#password-strength-and-leaked-password-protection. No paid upgrade has been made.
