/**
 * SAMPLE DATA — rows for public.pages.
 * "home" and "contact" are system pages (they exist in the migration).
 * The homepage layout follows the design Rachelle chose (modelled on the
 * reference site's catalogue page); all copy here is original placeholder text.
 */
import type { BlockRow, PageRow } from "@/lib/types";
import { sampleId, SAMPLE_TIME } from "./ids";
import { sampleCategoryId, sampleTagId } from "./catalog";
import { sampleMediaId } from "./media";

function page(n: number, slug: string, title: string, is_system: boolean, blocks: BlockRow[] = []): PageRow {
  return {
    id: sampleId("e1", n),
    slug,
    title,
    is_system,
    status: "published",
    content: { blocks },
    seo_title: null,
    seo_description: null,
    og_image_id: null,
    published_at: SAMPLE_TIME,
    created_by: null,
    updated_by: null,
    created_at: SAMPLE_TIME,
    updated_at: SAMPLE_TIME,
  };
}

/**
 * Homepage hero (layout modelled on the reference). Copy is original.
 * PLACEHOLDER: badges ("Low minimum order", "Delivery in Singapore") and the
 * product pictures are samples; confirm the wording and swap in real photos.
 */
const homeBlocks: BlockRow[] = [
  {
    id: "home-hero",
    type: "hero_slider",
    visible: true,
    props: {
      layout: "split",
      heading: "Custom Merch & Packaging for Your Brand",
      heading_highlight: "Merch & Packaging",
      lead: "Quality printing, fair prices",
      text:
        "Custom T-shirts, stickers, corporate gifts and packaging for businesses, schools and events in " +
        "Singapore. Check prices in seconds with our Instant Price Quote.",
      button_label: "Browse all products",
      button_link: "/products",
      note: "Free quote, no obligation",
      badges: [
        { icon: "bolt", label: "Instant price quote" },
        { icon: "package", label: "Low minimum order" },
        { icon: "truck", label: "Delivery in Singapore" },
      ],
      rating: { value: 4.7, label: "6 Google reviews", link: "/reviews" },
      slides: [
        {
          image_id: sampleMediaId("hero/gift-box.webp"),
          alt: "Black magnetic gift box with a curated corporate gift set",
          headline: "Corporate Gift Boxes",
          text: "Curated gift sets in your own branded box",
          link: "/category/corporate-gifts",
        },
        {
          image_id: sampleMediaId("hero/frenchy-tshirt.webp"),
          alt: "White T-shirt with a custom front and back print",
          headline: "Custom T-Shirts",
          text: "Front and back prints for your brand",
          link: "/category/t-shirts",
        },
        {
          image_id: sampleMediaId("hero/tote-bag.webp"),
          alt: "Canvas tote bag with a custom printed illustration",
          headline: "Custom Tote Bags",
          text: "Reusable bags for events and giveaways",
          link: "/category/tote-bags",
        },
        {
          image_id: sampleMediaId("hero/wine-box.webp"),
          alt: "Premium wine gift box with handle, shown open",
          headline: "Premium Wine Boxes",
          text: "Luxury packaging for special gifts",
          link: "/category/rigid-gift-boxes",
        },
      ],
      autoplay_seconds: 5,
    },
  },
  {
    id: "home-categories",
    type: "category_grid",
    visible: true,
    props: {
      heading: "",
      style: "circles",
      show_counts: true,
      category_ids: [
        "t-shirts",
        "polo-shirts",
        "hoodies",
        "die-cut-stickers",
        "sticker-sheets",
        "mailer-boxes",
        "drinkware",
        "tote-bags",
      ].map(sampleCategoryId),
    },
  },
  {
    id: "home-best-sellers",
    type: "product_row",
    visible: true,
    props: {
      heading: "Best Sellers",
      source: "tag",
      tag_id: sampleTagId("best-sellers"),
      limit: 5,
      show_count: true,
      see_more_label: "See more",
    },
  },
  {
    id: "home-new-arrivals",
    type: "product_row",
    visible: true,
    props: {
      heading: "New Arrivals",
      source: "tag",
      tag_id: sampleTagId("new-arrivals"),
      sort: "newest",
      limit: 5,
      show_count: true,
      see_more_label: "See more",
    },
  },
];

const productsBlocks: BlockRow[] = [
  {
    id: "products-intro",
    type: "rich_text",
    visible: true,
    props: {
      heading: "All Custom Products",
      style: "callout",
      html:
        "<p>Looking for <strong>custom T-shirts</strong>, <strong>stickers</strong>, <strong>corporate gifts</strong> " +
        "or <strong>packaging</strong>? Browse everything we make below, check prices with our " +
        "<strong>Instant Price Quote</strong> and add what you like to your enquiry list.</p>",
    },
  },
  {
    id: "products-best-sellers",
    type: "product_row",
    visible: true,
    props: { heading: "Best Sellers", source: "tag", tag_id: sampleTagId("best-sellers"), limit: 5, show_count: true, see_more_label: "See more" },
  },
  {
    id: "products-new-arrivals",
    type: "product_row",
    visible: true,
    props: { heading: "New Arrivals", source: "tag", tag_id: sampleTagId("new-arrivals"), sort: "newest", limit: 5, show_count: true, see_more_label: "See more" },
  },
  {
    id: "products-by-category",
    type: "category_rows",
    visible: true,
    props: { level: "sub", limit: 5, show_count: true, see_more_label: "See more" },
  },
];

const orderCta: BlockRow = {
  id: "order-cta",
  type: "cta_banner",
  visible: true,
  props: {
    heading: "Ready to order?",
    text: "Send us your design and quantity for a free, no-obligation quote.",
    buttons: [
      { label: "Browse products", href: "/products", style: "solid" },
      { label: "Contact us", href: "/contact", style: "outline" },
    ],
    show_whatsapp: true,
  },
};

/**
 * REAL customer reviews from VMOM's Google Business Profile, copied word for word
 * from Rachelle's screenshots (Dec 2026). Years are approximate: Google only showed
 * "a year ago", "6 years ago" etc. Only 5 of the 6 reviews were visible; the
 * reviews without written text are rating-only on Google.
 */
const reviewsBlocks: BlockRow[] = [
  {
    id: "reviews-intro",
    type: "rich_text",
    visible: true,
    props: {
      heading: "Customer Reviews",
      style: "callout",
      html: "<p>See what our customers say about <strong>working with VMOM</strong>. These reviews come from our <strong>Google</strong> business profile.</p>",
    },
  },
  {
    id: "reviews-google",
    type: "testimonials",
    visible: true,
    props: {
      heading: "",
      summary: { name: "VMOM Pte Ltd", rating: 4.7, review_count: 6, source_label: "Google", link: "https://www.google.com/maps/place/VMOM+Pte+Ltd/data=!4m2!3m1!1s0x0:0xe6e4a0fbc6614408" },
      items: [
        {
          name: "A K",
          rating: 5,
          date_label: "Google review · 2025",
          text:
            "Started using them last year, they quality of printing is very good, and I really like the paper material " +
            "options, very thick and good. I've had menus printed and name cards. No issues, team is very helpful!",
          reply:
            "Thank you so much for your kind words! We're thrilled to hear that you're happy with our print quality and " +
            "paper options. It's always a pleasure working with you, and we truly appreciate your support. If you ever " +
            "need anything else, our team is always here to help! >KS<",
        },
        {
          name: "G. Cesaratto",
          rating: 5,
          date_label: "Google review · 2020",
          text:
            "They provide a great service, especially for those in the F&B industry. Ask for Keng Swee, the owner. " +
            "He is knowledgeable and competent.",
        },
        { name: "JR Hickman", rating: 5, date_label: "Google review · 2019" },
        { name: "Francis Sim", rating: 5, date_label: "Google review · 2017" },
        { name: "MC LAU", rating: 3, date_label: "Google review · 2017" },
      ],
    },
  },
  orderCta,
];

/** PLACEHOLDER COPY: lead times and steps should be checked by VMOM. */
const howToOrderBlocks: BlockRow[] = [
  {
    id: "how-intro",
    type: "rich_text",
    visible: true,
    props: {
      heading: "How to Order",
      style: "callout",
      html: "<p>Ordering <strong>custom merch</strong> with VMOM is simple. <strong>Just 4 easy steps!</strong></p>",
    },
  },
  {
    id: "how-steps",
    type: "process_steps",
    visible: true,
    props: {
      heading: "",
      steps: [
        {
          title: "Enquiry",
          html:
            "<p>Choose your products and check prices with the <strong>Instant Price Quote</strong>. " +
            "Add them to your <a href=\"/enquiry\">enquiry list</a> and send it to us, or " +
            "<a href=\"/contact\">contact us</a> directly.</p>" +
            "<p>Have your logo ready? Send it in <strong>high resolution</strong> (AI, PDF, SVG or a 300 dpi image) " +
            "to speed things up.</p>" +
            "<p>Need ideas? See our <a href=\"/recent-projects\">Recent Projects</a>.</p>",
        },
        {
          title: "Confirm details",
          html:
            "<p>We confirm the <strong>final price</strong>, <strong>print method</strong>, <strong>lead time</strong> " +
            "and <strong>design</strong> with you.</p>" +
            "<p>We then prepare a <strong>digital mock-up for your approval</strong> before anything is produced.</p>",
        },
        {
          title: "Production",
          html:
            "<p>Once you approve the mock-up, we start production.</p>" +
            "<p>Ready-stock items usually take about <strong>7–14 working days</strong> after artwork approval. " +
            "Custom-made items take about <strong>3–4 weeks</strong>.</p>" +
            "<p>Read what <a href=\"/reviews\">our customers say</a> about us.</p>",
        },
        {
          title: "Delivery",
          html: "<p>When your order is ready, we <strong>deliver it to you</strong> or arrange a time for you to collect it. Easy!</p>",
        },
      ],
    },
  },
  orderCta,
];

/**
 * PLACEHOLDER COPY (sample text Rachelle asked for, Dec 2026) for About Us,
 * Printing Services, FAQs and Recent Projects. Facts used: minimum orders,
 * lead times, S$30 delivery and 9% GST from the rest of the site. Edit in the admin.
 */
const aboutBlocks: BlockRow[] = [
  {
    id: "about-intro",
    type: "rich_text",
    visible: true,
    props: {
      heading: "About Us",
      style: "callout",
      html:
        "<p><strong>VMOM</strong> is a Singapore printing company that helps businesses, schools and event organisers " +
        "create <strong>custom merch, corporate gifts and packaging</strong> that people actually keep and use.</p>",
    },
  },
  {
    // PLACEHOLDER picture: a sample product photo; swap in a photo of the team or workshop.
    id: "about-story",
    type: "image_text",
    visible: true,
    props: {
      heading: "Who we are",
      image_id: sampleMediaId("hero/gift-box.webp"),
      alt: "",
      image_side: "right",
      button_label: "See our products",
      button_link: "/products",
      html:
        "<p>From team T-shirts and embroidered polo shirts to stickers, gift sets and premium boxes, we handle your order " +
        "from the first idea to the finished product. Our team checks your artwork, recommends the best print method for " +
        "your budget, and sends you a mock-up to approve before anything is produced.</p>" +
        "<p>We work with companies of every size, from small start-ups and F&amp;B outlets to large organisations " +
        "planning events, staff uniforms and client gifts.</p>",
    },
  },
  {
    id: "about-why",
    type: "features",
    visible: true,
    props: {
      heading: "Why choose VMOM",
      intro: "",
      items: [
        { icon: "bolt", title: "Instant price quote", text: "See your price per piece in seconds, right on the product page." },
        { icon: "package", title: "Low minimum order", text: "T-shirts and polo shirts start from just 20 pieces." },
        { icon: "pencil", title: "Mock-up before production", text: "You see and approve your design before we print a single piece." },
        { icon: "printer", title: "The right print method", text: "Silkscreen, DTF or embroidery: we recommend what suits your design and budget." },
        { icon: "gift", title: "Everything in one place", text: "Apparel, stickers, corporate gifts and packaging from one team." },
        { icon: "chat", title: "Friendly local team", text: "Visit us in Defu, or chat with us on WhatsApp." },
      ],
    },
  },
  orderCta,
];

const printingServicesBlocks: BlockRow[] = [
  {
    id: "services-intro",
    type: "rich_text",
    visible: true,
    props: {
      heading: "Printing Services",
      style: "callout",
      html:
        "<p>We offer a range of <strong>printing and branding methods</strong>, so your logo looks its best on every product.</p>",
    },
  },
  {
    id: "services-methods",
    type: "features",
    visible: true,
    props: {
      heading: "Our printing methods",
      intro: "",
      items: [
        { icon: "printer", title: "Silkscreen printing", text: "Bold, long-lasting colour for logos with 1 or 2 colours. Great value for larger quantities." },
        { icon: "image", title: "DTF printing", text: "Full-colour designs, gradients and photos printed on fabric with fine detail." },
        { icon: "shirt", title: "Embroidery", text: "A premium stitched finish for polo shirts, caps and uniforms." },
        { icon: "sticker", title: "Stickers & labels", text: "Die-cut, kiss-cut, vinyl and transparent stickers in any shape and size." },
        { icon: "package", title: "Packaging printing", text: "Branded mailer boxes, rigid gift boxes, folding cartons and paper bags." },
        { icon: "gift", title: "Corporate gift branding", text: "Your logo on drinkware, bags, stationery and other giveaways." },
      ],
    },
  },
  {
    id: "services-help",
    type: "rich_text",
    visible: true,
    props: {
      heading: "Not sure which method to choose?",
      style: "plain",
      html:
        "<p>Tell us about your design, quantity and deadline, and we will recommend the best option for your budget. " +
        "<a href=\"/contact\">Contact us</a> or send an enquiry from any product page.</p>",
    },
  },
  {
    id: "services-quote",
    type: "enquiry_form",
    visible: true,
    props: {
      heading: "Get a Free Quote",
      intro: "Tell us what you need and we will reply with a price and the best printing method for your design.",
      submit_label: "Send Enquiry",
      ask_company: true,
      ask_quantity: true,
    },
  },
];

const faqBlocks: BlockRow[] = [
  {
    id: "faq-intro",
    type: "rich_text",
    visible: true,
    props: {
      heading: "Frequently Asked Questions",
      style: "callout",
      html: "<p>Quick answers to common questions. Can't find yours? <a href=\"/contact\">Contact us</a> and we'll be happy to help.</p>",
    },
  },
  {
    id: "faq-list",
    type: "faq",
    visible: true,
    props: {
      heading: "",
      items: [
        {
          question: "What is the minimum order quantity?",
          answer_html:
            "<p>Most T-shirts and polo shirts start from <strong>20 pieces</strong>. Custom-made items start from " +
            "<strong>50 pieces</strong>. The minimum for each product is shown on its page.</p>",
        },
        {
          question: "How do I get a price?",
          answer_html:
            "<p>Open any product and use the <strong>Instant Price Quote</strong>: choose a quantity and logo option to see " +
            "your price per piece. For more than 200 pieces, or for custom-made items, add the product to your " +
            "<a href=\"/enquiry\">enquiry list</a> and we will send you a quote.</p>",
        },
        {
          question: "Do your prices include GST?",
          answer_html: "<p>Yes. Prices shown on our website include <strong>9% GST</strong>.</p>",
        },
        {
          question: "How much is delivery?",
          answer_html:
            "<p>Delivery to 1 location in Singapore is <strong>S$30</strong>. It is not included in the product price. " +
            "You can also collect your order from us; <a href=\"/contact\">contact us</a> to arrange a time.</p>",
        },
        {
          question: "How long will my order take?",
          answer_html:
            "<p>Ready-stock items usually take about <strong>7–14 working days</strong> after you approve the artwork. " +
            "Custom-made items take about <strong>3–4 weeks</strong>. Have a tight deadline? Tell us when you enquire.</p>",
        },
        {
          question: "What file should I send for my logo?",
          answer_html:
            "<p>A <strong>high-resolution</strong> file works best: AI, PDF, SVG or a 300 dpi image. " +
            "Only have a small picture? Send it anyway and we will advise you.</p>",
        },
        {
          question: "Will I see my design before it is produced?",
          answer_html: "<p>Yes. We send you a <strong>digital mock-up</strong> to approve before production starts.</p>",
        },
        {
          question: "Can I see a sample first?",
          answer_html: "<p>Yes. <a href=\"/contact\">Contact us</a> to arrange a sample viewing at our office.</p>",
        },
        {
          question: "Where are you located?",
          answer_html:
            "<p>See our <a href=\"/contact\">Contact page</a> for our address, opening hours and map.</p>",
        },
      ],
    },
  },
  orderCta,
];

/** PLACEHOLDER: no project photos yet. Once there are photos, add image_text sections in the admin. */
const recentProjectsBlocks: BlockRow[] = [
  {
    id: "projects-intro",
    type: "rich_text",
    visible: true,
    props: {
      heading: "Recent Projects",
      style: "callout",
      html:
        "<p>A look at the kinds of <strong>custom merch and packaging</strong> we make for our customers. " +
        "Photos of our recent work are coming soon.</p>",
    },
  },
  {
    id: "projects-types",
    type: "features",
    visible: true,
    props: {
      heading: "What we make",
      intro: "",
      items: [
        { icon: "shirt", title: "Staff uniforms", text: "Embroidered polo shirts and T-shirts for teams and outlets." },
        { icon: "star", title: "Event T-shirts", text: "Matching tees for company events, runs, school camps and launches." },
        { icon: "gift", title: "Corporate gift sets", text: "Curated gifts in branded boxes for clients and staff." },
        { icon: "package", title: "Product packaging", text: "Mailer boxes, premium gift boxes and paper bags with your brand." },
        { icon: "sticker", title: "Stickers & labels", text: "Product labels, packaging seals and promotional stickers." },
        { icon: "bag", title: "Tote bags", text: "Reusable printed bags for events, giveaways and retail." },
      ],
    },
  },
  orderCta,
];

export const samplePages: PageRow[] = [
  {
    ...page(1, "home", "Home", true, homeBlocks),
    // The homepage title is used in full (no " | VMOM" added). Suggested by Claude, Dec 2026.
    seo_title: "Custom Merch, Corporate Gifts & Packaging Singapore | VMOM",
    seo_description: "Custom T-shirts, polo shirts, stickers, corporate gifts and packaging in Singapore. Low minimum order and instant price quotes. Get a free quote today.",
  },
  page(2, "contact", "Contact Us", true, [
    {
      id: "contact-intro",
      type: "rich_text",
      visible: true,
      props: {
        heading: "Contact Us",
        style: "callout",
        html: "<p><strong>Get in touch with us</strong> today! We're <strong>happy to help</strong> with your enquiries.</p>",
      },
    },
    {
      id: "contact-main",
      type: "contact_form",
      visible: true,
      props: {
        details_heading: "Contact Us",
        form_heading: "Send Us A Message",
        form_intro: "Send us your question and we'll get back to you as soon as we can.",
        address_note: "",
        show_map: true,
      },
    },
  ]),
  page(3, "about-us", "About Us", false, aboutBlocks),
  page(4, "printing-services", "Printing Services", false, printingServicesBlocks),
  page(5, "how-to-order", "How to Order", false, howToOrderBlocks),
  page(6, "faqs", "FAQs", false, faqBlocks),
  page(7, "recent-projects", "Recent Projects", false, recentProjectsBlocks),
  page(8, "products", "All Products", true, productsBlocks),
  page(9, "reviews", "Customer Reviews", false, reviewsBlocks),
];

export const samplePageId = (slug: string) => {
  const found = samplePages.find((p) => p.slug === slug);
  if (!found) throw new Error(`Unknown sample page: ${slug}`);
  return found.id;
};
