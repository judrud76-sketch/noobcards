# Noob Cards (noobcards.org)

## Setup on Netlify (about 20 minutes)
1. GitHub: make a free account, create a new repository called noobcards, choose "uploading an existing file", and drag in everything in this folder (keep the folders).
2. Netlify: make a free account, Add new site, Import an existing project, GitHub, pick noobcards. Leave the build settings as they are and deploy.
3. Password: in Netlify go to Site configuration, Environment variables, Add a variable. Key ADMIN_PASSWORD, value your password. Then Deploys, Trigger deploy.
4. Domain: Domain management, Add a domain, noobcards.org. Remove the forwarding at your registrar and add the DNS records Netlify shows you.

## Using it
- Shop: https://noobcards.org
- Admin: https://noobcards.org/#admin (or the Admin link in the footer)

## Card scanner
The scanner uses Netlify's built-in AI (AI Gateway), billed to the Netlify team's credits. No key needed.
Limits: SCAN_LIMIT_PER_HOUR (default 5 per visitor) and SCAN_LIMIT_PER_DAY (default 25 for the whole site).
To use your own Anthropic key instead, add ANTHROPIC_API_KEY in Netlify environment variables.

## Files
- index.html: the site
- data/cards.json: starting card list (used until the first Publish from the Admin page)
- images/cards: starting card photos
- netlify/functions: server code for cards, photos, password check and scanner
