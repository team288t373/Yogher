import OfferStrip from "@/components/sections/OfferStrip";
import Header from "@/components/Header";
import HeroYogher from "@/components/sections/HeroYogher";
import StatsBand from "@/components/sections/StatsBand";
import FocusSection from "@/components/sections/FocusSection";
import Programs from "@/components/sections/Programs";
import HowItWorks from "@/components/sections/HowItWorks";
import MembershipIncludes from "@/components/sections/MembershipIncludes";
import Coaches from "@/components/sections/Coaches";
import VideoReelsSection from "@/components/sections/VideoReelsSection";
import PlansSection from "@/components/sections/PlansSection";
import FAQSection from "@/components/sections/FAQSection";
import FinalCTA from "@/components/sections/FinalCTA";
import Footer from "@/components/Footer";
import StickyMobileCTA from "@/components/StickyMobileCTA";
import type { YogherLandingPage } from "@/lib/landingPages";

export default function YogherPageTemplate({ page }: { page?: YogherLandingPage }) {
  return (
    <>
      {/* 1. Offer strip */}
      <OfferStrip />

      {/* 2. Header */}
      <Header brand="yogher" />

      <main className="flex-1 flex flex-col">
        {/* 3. Hero with free diet plan lead form */}
        <HeroYogher h1={page?.h1} sub={page?.sub} defaultGoal={page?.defaultGoal} />

        {/* 4. Inside Our Meeting / Google Meet live sessions (Right after Form) */}
        <VideoReelsSection mode="classes" id="classes" heading={page?.classesHeading} />

        {/* 5. Stats band */}
        <StatsBand />

        {/* 6. Ad-group focus section (shown only on ad-group landing pages) */}
        {page && <FocusSection {...page.focus} />}

        {/* 7. Programs */}
        <Programs heading={page?.programsHeading} programTitles={page?.programTitles} />

        {/* 8. How it works */}
        <HowItWorks heading={page?.howHeading} />

        {/* 9. Every membership includes */}
        <MembershipIncludes heading={page?.includesHeading} />

        {/* 10. Coaches (Updated with all certified women coaches) */}
        <Coaches heading={page?.coachesHeading} firstNames={page?.firstCoaches} />

        {/* 11. Client Feedback Videos (Neeche, right before Plans) */}
        <VideoReelsSection
          mode="feedback"
          id="reviews"
          heading={page?.reviewsHeading}
          firstIds={page?.firstReviews}
        />

        {/* 12. Plans (Group & 1-on-1 toggle) */}
        <PlansSection heading={page?.plansHeading} />

        {/* 13. FAQ */}
        <FAQSection
          heading={page?.faqHeading}
          faqs={page?.faqs}
          skipQuestions={page?.skipFaqs}
        />

        {/* 14. Final CTA with background photo */}
        <FinalCTA heading={page?.finalHeading} text={page?.finalText} />
      </main>

      {/* 15. Footer */}
      <Footer brand="yogher" />

      {/* 16. Sticky Mobile CTA */}
      <StickyMobileCTA brand="yogher" />
    </>
  );
}
