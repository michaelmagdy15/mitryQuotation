window.MITRIXO_TEMPLATES = (function () {
  const BRAND_PRESETS = {
    mitrixo: {
      key: 'mitrixo',
      prefix: 'MTX',
      brandName: 'MITRIXO',
      brandSubtitle: 'Enterprise Software & SaaS Studio · Cairo',
      brandWebsite: 'mitrixo.com',
      brandEmail: 'hello@mitrixo.com',
      brandPhone: '+20 100 068 0580'
    },
    mitry_visuals: {
      key: 'mitry_visuals',
      prefix: 'MV',
      brandName: 'Mitry Visuals',
      brandSubtitle: 'Visual Artist · Cairo',
      brandWebsite: 'mi5a.com',
      brandEmail: 'michaelmitry13@gmail.com',
      brandPhone: '+20 100 068 0580'
    }
  };

  const SERVICE_TEMPLATES = {
    lms_mvp: {
      name: 'Educational Platform MVP',
      meta: 'From 55,000 EGP',
      currency: 'EGP',
      timeline: '3–4 weeks from project kickoff',
      closing: 'Excited to build this educational platform with you. We will deliver the core MVP within 4 weeks and can upgrade features step-by-step.',
      items: [
        {
          desc: 'Milestone 1: Database Setup & Authentication — Supabase integration (Database schema, user tables, role management for Mentor/Student). Sign up/in screens.',
          qty: 1,
          rate: 15000
        },
        {
          desc: 'Milestone 2: Course Catalog & Video Streaming — Student onboarding survey (3 matching questions), course listing catalog, secure video streaming with Bunny.net HLS domain-locked player.',
          qty: 1,
          rate: 20000
        },
        {
          desc: 'Milestone 3: Quiz Engine & Top-Performers List — End-of-course multiple-choice quizzes, automatic score grading, and admin-only "Talent Roster" dashboard listing student details.',
          qty: 1,
          rate: 12000
        },
        {
          desc: 'Milestone 4: Manual Payment Integration & Deploy — Manual Vodafone Cash & InstaPay screenshot upload flow, admin enrollment approvals tab, Vercel & Supabase deployment.',
          qty: 1,
          rate: 8000
        }
      ]
    },
    web72: {
      name: 'Website in 72 Hours',
      meta: 'From $300 · 72hr',
      currency: 'USD',
      timeline: '72 hours from project kickoff',
      closing: 'Excited to get this live for you. Should be ready within 72 hours of kickoff.',
      items: [
        {
          desc: 'Website in 72 Hours — complete package. Includes: custom UI/UX design, fully responsive mobile-first build, SEO-optimized structure, contact form & analytics integration, unlimited revisions until you love it, and delivery in 72 hours or less. Stack: React, HTML/CSS, Formspree, Vercel.',
          qty: 1,
          rate: 300
        }
      ]
    },
    appdev: {
      name: 'Full App Development',
      meta: 'From $1,500',
      currency: 'USD',
      timeline: '4–8 weeks depending on scope',
      closing: "Looking forward to building this together. Let's schedule a kickoff call to walk through the full scope.",
      items: [
        {
          desc: 'Full App Development — end-to-end web/mobile application. Includes: React or React Native frontend, custom backend & REST API, user authentication & roles, database design & management, cloud deployment (GCP / Cloudflare), and post-launch support. Stack: React, Node.js, Firebase, Docker.',
          qty: 1,
          rate: 1500
        }
      ]
    },
    saas: {
      name: 'SaaS Development',
      meta: 'From $3,000',
      currency: 'USD',
      timeline: '8–12 weeks for MVP',
      closing: 'Ready to build something scalable. Excited to dig in once we lock the spec.',
      items: [
        {
          desc: 'SaaS Development — full-stack SaaS product built from scratch. Includes: multi-tenant SaaS architecture, Stripe / billing integration, admin panel & user management, analytics & usage dashboards, CI/CD pipeline & edge deployment. Stack: React, TypeScript, Cloudflare / D1, Stripe.',
          qty: 1,
          rate: 3000
        }
      ]
    },
    vfx: {
      name: 'Visual Effects',
      meta: 'VFX · Compositing',
      currency: 'EGP',
      timeline: '3–4 weeks from project kickoff',
      closing: 'Excited to bring this one to life. Let me know if anything needs adjusting.',
      items: [
        { desc: 'Pre-production & VFX breakdown', qty: 1, rate: 4000 },
        { desc: 'Rotoscoping & matte preparation', qty: 1, rate: 6000 },
        { desc: '3D tracking & camera solve', qty: 1, rate: 5000 },
        { desc: 'CGI integration & compositing', qty: 1, rate: 12000 },
        { desc: 'Cleanup, paint-out & color matching', qty: 1, rate: 5000 },
        { desc: 'Final color grading & delivery (incl. 2 rounds of revisions)', qty: 1, rate: 4000 }
      ]
    },
    video: {
      name: 'Video Editing',
      meta: 'Edit · Post Production',
      currency: 'EGP',
      timeline: '2–3 weeks from footage delivery',
      closing: "Can't wait to cut this together. The raw material sounds great.",
      items: [
        { desc: 'Footage ingest, organization & review', qty: 1, rate: 2500 },
        { desc: 'Rough cut & narrative structure', qty: 1, rate: 5000 },
        { desc: 'Fine cut + 2 rounds of revisions', qty: 1, rate: 6000 },
        { desc: 'Color grading', qty: 1, rate: 4000 },
        { desc: 'Sound design, mixing & music selection', qty: 1, rate: 4500 },
        { desc: 'Motion graphics, titles & lower-thirds', qty: 1, rate: 3500 },
        { desc: 'Final delivery — multiple formats & aspect ratios', qty: 1, rate: 2000 }
      ]
    },
    motion: {
      name: 'Motion Graphics',
      meta: 'Animation · Design',
      currency: 'EGP',
      timeline: '2–3 weeks from approval of styleframes',
      closing: 'Looking forward to making this move.',
      items: [
        { desc: 'Concept development & moodboard', qty: 1, rate: 3000 },
        { desc: 'Storyboard & styleframes', qty: 1, rate: 5000 },
        { desc: 'Design system & asset preparation', qty: 1, rate: 4000 },
        { desc: 'Animation (up to 30 seconds final duration)', qty: 1, rate: 12000 },
        { desc: 'Sound design & music', qty: 1, rate: 3000 },
        { desc: 'Final delivery + 2 rounds of revisions', qty: 1, rate: 2500 }
      ]
    },
    film: {
      name: 'Filmmaking & Direction',
      meta: 'Direction · Production',
      currency: 'EGP',
      timeline: '4–6 weeks including production days',
      closing: 'Looking forward to telling this story with you.',
      items: [
        { desc: 'Concept development & treatment', qty: 1, rate: 8000 },
        { desc: 'Pre-production planning (casting, locations, schedule)', qty: 1, rate: 10000 },
        { desc: 'Direction — production days', qty: 2, rate: 8000 },
        { desc: 'Post-production supervision', qty: 1, rate: 6000 },
        { desc: 'Color grade & sound mix supervision', qty: 1, rate: 4000 },
        { desc: 'Final delivery & deliverables package', qty: 1, rate: 3000 }
      ]
    },
    inzan: {
      name: 'Inzan Athletics Gym',
      meta: 'Quarterly Retainer',
      currency: 'EGP',
      timeline: 'Quarterly',
      closing: 'Looking forward to our continued partnership.',
      items: [
        { desc: 'Gym CRM Core & App CMS — Multi-tenant architecture, user roles, and CMS to modify the mobile app directly from the dashboard.', qty: 1, rate: 10000 },
        { desc: 'Member Management, Billing & Loyalty — Subscription tracking, automated renewals, referral tracking, and loyalty point system.', qty: 1, rate: 10000 },
        { desc: 'Class & PT Booking System — Calendar management, class/PT session scheduling, and member self-booking portal.', qty: 1, rate: 10000 },
        { desc: "The Earth's Kitchen Integration — In-app menu browsing, integrated ordering, and kitchen management dashboard.", qty: 1, rate: 8000 },
        { desc: 'Dashboard, Analytics & Hosting — Revenue metrics, PT/referral performance, server costs, and quarterly maintenance.', qty: 1, rate: 7000 }
      ]
    }
  };

  return { BRAND_PRESETS, SERVICE_TEMPLATES };
})();
