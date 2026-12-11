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

export const samplePages: PageRow[] = [
  page(1, "home", "Home", true, homeBlocks),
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
  page(3, "about-us", "About Us", false),
  page(4, "printing-services", "Printing Services", false),
  page(5, "how-to-order", "How to Order", false, howToOrderBlocks),
  page(6, "faqs", "FAQs", false),
  page(7, "recent-projects", "Recent Projects", false),
  page(8, "products", "All Products", true, productsBlocks),
  page(9, "reviews", "Customer Reviews", false, reviewsBlocks),
];

export const samplePageId = (slug: string) => {
  const found = samplePages.find((p) => p.slug === slug);
  if (!found) throw new Error(`Unknown sample page: ${slug}`);
  return found.id;
};
