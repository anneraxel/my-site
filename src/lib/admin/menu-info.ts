/** What each menu's levels mean on the website, shown in the menu editor. */
export const MENU_INFO: Record<string, { label: string; where: string; levels: string[]; maxDepth: number }> = {
  header: {
    label: "Main navigation",
    where: "The menu at the top of every page.",
    levels: [
      "Top-bar link, or the title of a drop-down. Its description and link fill the drop-down's bottom bar.",
      "A group inside the drop-down.",
      "Links in the group. Give them pictures to show picture cards; without pictures they show as a list with icons.",
    ],
    maxDepth: 3,
  },
  footer: {
    label: "Footer links",
    where: "The link columns at the bottom of every page.",
    levels: ["Column heading.", "Links in the column."],
    maxDepth: 2,
  },
  sidebar: {
    label: "Homepage sidebar",
    where: "The category cards beside the homepage content.",
    levels: ["Card heading.", "Links in the card.", "Sub-links that fold out under a link."],
    maxDepth: 3,
  },
};
