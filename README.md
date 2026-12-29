# Nestward Pest Care

A complete, responsive pest-control website concept with an original editable SVG logo, licensed real photographs, fifteen homepage sections, four linked pages (Home, About, Services, Contact Us), service filtering, a service finder, service plan cards, assessment checklist, illustrative feedback and quote-request flow. Built as a reusable portfolio source by Abdul Maanay.

## Run locally
Requires Node.js 20 or later. No runtime dependencies. 

    npm run build
    npm test
    npm start

Open http://127.0.0.1:3000. Use the supplied preview form with example details. To enable persistent enquiry intake on a trusted Node server, set ENABLE_REQUESTS=1 and run npm start; the API then saves requests to a restricted data/requests.jsonl file outside the web root. The status endpoint enables the live UI. No email or external service is configured. Use HTTPS, appropriate reverse-proxy controls and access restrictions before accepting real requests; configure a privacy policy, real company/contact details and staff workflow before marketing it as an operating business. Default request intake is disabled; the contact form prepares a local example download rather than claiming it sent an enquiry. Set PORT and HOST as required. The site uses no client-side trackers.

## Structure
- src/build.mjs: builds all four HTML pages from shared layout.
- src/content.mjs: service descriptions and FAQs.
- public/assets: CSS, accessible browser JS, original vector mark, fonts and imagery.
- dist/: generated website, suitable for static-preview deployment.
- server.mjs: Node HTTP server and validated request API; local preview or server-side storage.
- tests/: automated checks for pages, assets, validation, persistence and origin restrictions.

## Photography
Photos are illustrative stock imagery, not photographs of Nestward employees or customer sites. Pexels source pages (Pexels licence https://www.pexels.com/license/):
- https://www.pexels.com/photo/modern-minimalist-white-house-exterior-39846269/
- https://www.pexels.com/photo/smoke-used-for-pest-control-19789841/ (Garda Pest Control Indonesia)
- https://www.pexels.com/photo/pest-exterminator-fogging-the-yard-19789837/ (Garda Pest Control Indonesia)
- https://www.pexels.com/photo/professional-fumigation-in-warehouse-setting-32055757/ (Cristian Aragón)
- https://www.pexels.com/photo/a-person-holding-a-sprayer-4098923/ (Matilda Wormwood)
- https://www.pexels.com/photo/person-fumigating-a-room-4176544/
- https://www.pexels.com/photo/person-in-white-protective-clothing-fumigating-a-couch-4176609/
- https://www.pexels.com/photo/a-macro-shot-of-a-termite-12895278/ (Jimmy Chan)
- https://www.pexels.com/photo/close-up-of-a-cockroach-19357266/ (Erik Karits)
- https://www.pexels.com/photo/close-up-photo-of-ant-1104975/
- https://www.pexels.com/photo/white-house-under-blue-sky-10628468/

DM Sans and Manrope fonts are provided with their SIL Open Font License files. Confirm brand/name availability and replace stock imagery as necessary before commercial launch.

Replace clearly labelled example testimonials with independently verified customer reviews before business launch.

## Screenshots

![Desktop homepage](docs/desktop-hero.jpg)

[View the complete homepage](docs/full-page.jpg).
