# Antigravity Task: On-page SEO for Google Ads Quality Score (YogHer landing page)

## CONTEXT (read fully before touching anything)
- Project: Next.js 14 App Router, `output: 'export'` (static HTML), Tailwind, TypeScript.
- The landing page is `app/page.tsx` (YogherPage). Section copy lives in `lib/content.ts` -> `yogherContent`.
- `npm run build` = `next build && node scripts/postbuild.js`. The postbuild script inlines CSS, rewrites paths and DELETES and recreates `website-live-out.zip`.
- Google Ads are LIVE on this page. Lead flow (form -> WhatsApp redirect), GTM (GTM-KLPCCBJZ + GTM-M6L27NP2), gtag `generate_lead` and Meta Pixel `Lead` events must keep working exactly as they do now.
- Goal: get the target keywords onto the page naturally (better Ad Relevance + Landing Page Experience) without changing the hero, the design, or any functionality.

## TARGET KEYWORDS
Primary: online yoga classes for women, online yoga classes for beginners, online yoga for beginners, online yoga classes for ladies
Secondary: best online yoga classes for women, best online yoga classes for beginners, best online yoga for beginners, best yoga online for beginners, beginner online yoga, online yoga beginner, online yoga class for women, good yoga for beginners

Rules: natural grammar only, no keyword stuffing, no exact phrase used more than 3 times on the page, and no hidden or tiny text. Copy must sound human and written for Indian women. "Best" claims only inside natural sentences (e.g. "one of the best ways for beginners to start"), never as a fake superlative claim.

## DO NOT TOUCH (hard rules)
Do not modify these files at all:
- `app/layout.tsx` (GTM scripts, gtag stub, root metadata. It is shared with privacy/terms/refund pages)
- `components/LeadForm.tsx`, `components/Analytics.tsx`, `components/StickyMobileCTA.tsx`, `components/Header.tsx`, `components/Footer.tsx`, `components/PricingToggle.tsx`
- `components/sections/HeroYogher.tsx`, except the `alt` text of the hero image (see Step 5). No other change in that file.
- `app/api/**`, `app/privacy`, `app/terms`, `app/refund-policy`, `app/robots.ts`, `app/sitemap.ts`
- `next.config.mjs`, `scripts/postbuild.js`, `tailwind.config.ts`, `package.json` (no new dependencies)

Never change: `yogherContent.hero` (h1, sub, CTAs), any existing H2 text, pricing, phone/WhatsApp numbers, section order of existing sections, ids/anchors (`#plans`, `#classes`, `#reviews`, `#faq`, `#diet`), colours, fonts, or existing FAQ questions/answers.
Never add: canonical tag, noindex, redirects, popups, new scripts/trackers, aggregateRating/Review schema, or invented testimonials/customer quotes.

## STEP 0 - Safety setup (before any edit)
1. `git status` must be clean. Create a branch: `git checkout -b seo/quality-score-keywords`.
2. Copy `website-live-out.zip` to `website-live-out.BACKUP-before-seo.zip` (postbuild will overwrite the original).
3. Run `npm run build` once BEFORE changes. Save the result (pass/fail) and copy `out/index.html` to `scratch/index.before-seo.html` for comparison. If the build already fails before your changes, STOP and report to me. Do not "fix" it by deleting or editing the API route or config.

## STEP 1 - Page-level metadata (app/page.tsx only)
Add `export const metadata: Metadata` in `app/page.tsx` (import `type { Metadata } from "next"`). Do NOT edit layout.tsx.
- Use `title: { absolute: "Online Yoga Classes for Women & Beginners | YogHer" }`. It must be `absolute` so the layout template does not create "... | YogHer | YogHer".
- description (<=155 chars): "Live online yoga classes for women and beginners on Google Meet. Weight loss, PCOS, body toning and stress relief with certified women coaches."
- keywords: the primary keywords plus the existing ones from layout (weight loss yoga, PCOS yoga classes, women only yoga).
- openGraph: Next.js REPLACES the whole openGraph object (shallow merge), so re-include `type: "website"`, `locale: "en_IN"`, `siteName: "YogHer"`, the same `url` and `images` that layout.tsx uses, plus the new title/description.
- twitter: re-include `card` and `images` the same as layout, plus the new title/description.
- Do not add `alternates.canonical`.
- Charset, viewport and `lang="en"` are already output by Next/layout. Only verify them in the built HTML; do not add duplicates.

## STEP 2 - New section: "Online Yoga for Beginners" (new file)
Create `components/sections/BeginnerYogaSection.tsx` (server component, no "use client", no new libraries, no images). Put its copy in `lib/content.ts` as a NEW key `yogherContent.beginnerSection` so existing keys stay untouched.
Insert it in `app/page.tsx` between `<Programs />` and `<HowItWorks />`. Do not move any other section.

Styling: copy patterns that already exist in `Programs.tsx` / `FAQSection.tsx`: section wrapper `w-full py-16 sm:py-24`, alternating background (`bg-softpink` so it contrasts with the white Programs section), `max-w-[1200px] mx-auto px-4 sm:px-6`, eyebrow span classes, H2 classes, `text-muted` paragraphs, cards with `bg-white rounded-card border border-cotton p-5 sm:p-6 shadow-sm`. Use only existing Tailwind tokens.

Content (you may lightly polish, keep the meaning and keywords):
- Eyebrow: "New to yoga?"
- H2: "Online Yoga Classes for Women, Perfect for Beginners"
- Paragraph 1: "Never done yoga before? You are in the right place. YogHer runs live online yoga classes for women across India and 12+ countries, with certified women coaches who guide every posture step by step. Most of our members started as complete beginners."
- Paragraph 2: "Unlike recorded videos, our online yoga classes for beginners happen live on Google Meet. Your coach sees you, corrects your alignment and gives easier variations whenever you need them, so you build confidence safely from day one."
- 4 cards (title + 1 line):
  1. "Beginner-friendly from day one" / "Simple, step-by-step online yoga for beginners. No flexibility or experience needed."
  2. "Women-only, comfortable space" / "Online yoga classes for ladies, taught only by women coaches, so you can practise without hesitation."
  3. "Goal-based batches" / "Weight loss, fat loss, PCOS, body toning and stress relief, all in one live membership."
  4. "Flexible timings at home" / "Batches from 5 AM to 9 PM, Monday to Saturday. Join from your living room on Google Meet."
- Layout: text on top, cards in `grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4`. Must look clean at 360px width with no horizontal overflow.
- Optional single CTA link to `#plans` using the SAME classes as the hero primary button. No new form and no WhatsApp link.

## STEP 3 - Testimonials / reviews section (keyword in supporting text only)
In `components/sections/VideoReelsSection.tsx`, change ONLY the `descText` string for the feedback mode (`isFeedbackOnly` branch and the matching non-classes fallback). Keep the H2 `headingText` and everything else exactly as is.
New descText: "Real stories from women who started as beginners in our online yoga classes: weight loss results, more energy and daily habits that stick."
Do not edit any reel title, video id or testimonial content.

## STEP 4 - FAQ: append 3 new questions + FAQPage schema
In `lib/content.ts`, APPEND these to the end of `yogherContent.faqs` (keep the existing 5 untouched and in the same order):
1. Q: "Are YogHer online yoga classes only for women?"
   A: "Yes. YogHer offers online yoga classes for women only, taught by certified women coaches. It is a comfortable, private space where ladies of every age and fitness level can practise with confidence."
2. Q: "Is online yoga good for beginners?"
   A: "Yes, live online yoga is one of the easiest ways for beginners to start. Because classes happen live on Google Meet, your coach can watch your form, correct alignment and give simpler variations, which a recorded video cannot do."
3. Q: "What do I need to join an online yoga class?"
   A: "Just a yoga mat, a phone or laptop with Google Meet and a little open space at home. After you join, you get your batch link and can start your first online yoga class the next morning."
The FAQ component already maps over the array. No change to `FAQSection.tsx` is needed.

## STEP 5 - Structured data + alt text
In `app/page.tsx`, render ONE `<script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(schema) }} />` inside the page fragment, using `@graph` with:
- `Organization`: name "YogHer", url "https://yogher.in", logo "https://yogher.in/brand/yogher-logo.png"
- `Service`: name "Online Yoga Classes for Women", serviceType "Online yoga classes", provider -> the Organization, areaServed "IN", audience `{ "@type": "PeopleAudience", "suggestedGender": "female" }`, description mentioning beginners, weight loss, PCOS, body toning and stress relief.
- `FAQPage`: built by mapping `yogherContent.faqs` (so it always matches the visible FAQ text exactly).
No ratings, reviews, prices or offers in the schema.

Alt text (attribute value only, nothing else in those files):
- `HeroYogher.tsx` (both hero images): "Woman attending a live online yoga class for beginners at home on Google Meet". Keep `priority`, `sizes`, `fill`, classes and src unchanged.
- `Programs.tsx` (both alt usages): `${program.title} online yoga class for women`.

## STEP 6 - Verification (mandatory, report every item)
1. `npm run build` passes with zero new errors or warnings compared with Step 0.
2. In the new `out/index.html`, check:
   - exactly ONE `<h1>` and its text is unchanged ("Online Live Yoga Classes for Indian Women Across The Globe")
   - `<title>` is the new title and appears once; there is one meta description; charset and viewport are present once each; `lang="en"` is present
   - both `GTM-KLPCCBJZ` and `GTM-M6L27NP2` are present, the same count as in `scratch/index.before-seo.html`
   - `wa.me/918679244416` is present, the same count as before
   - JSON-LD parses: extract it and run `JSON.parse` in node with no error; FAQPage has 8 questions
   - no `canonical`, no `noindex`
   - keyword counts: print the count of each primary keyword (case-insensitive); none above 3
3. Diff `scratch/index.before-seo.html` against the new `out/index.html` and summarise it. The only differences should be the metadata, the new section, the descText, 3 FAQs, JSON-LD, alt texts and CSS hashes.
4. Run `npm run dev` and check at 360px, 390px, 768px and 1440px: hero looks identical, the new section has no overflow, the sticky mobile CTA does not overlap the new section content, and FAQ accordions open/close.
5. Submit the lead form once in dev with test data and confirm it still redirects to WhatsApp with the prefilled message. Do NOT submit real data repeatedly.
6. Run Lighthouse (mobile) on before vs after builds and report Performance / Accessibility / SEO. No score may drop by more than 2 points.
7. Take screenshots (mobile 390 + desktop 1440) of the new section and save them to `scratch/screenshots/after-seo-*.png`, following the existing `scratch/take_screenshots.js` pattern.

## STEP 7 - Delivery (do NOT deploy to production yourself)
- Commit on branch `seo/quality-score-keywords` with a clear message. Do NOT merge or push to `main`, because pushing main may auto-deploy the live site.
- You may push the branch to get a Vercel Preview URL.
- Give me: the list of files changed, a short diff summary, the verification checklist results, Lighthouse before/after, and screenshot paths. Then wait for my approval.
- If anything in this task conflicts with the hard rules, or a step would require touching a forbidden file, STOP and ask instead of improvising.
