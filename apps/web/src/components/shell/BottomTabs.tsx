import { TabBar, type Tab } from "./TabBar";

const TABS: Tab[] = [
  { href: "/", label: "Home", icon: "home" },
  { href: "/marketplace", label: "Explore", icon: "search" },
  { href: "/car-wash", label: "Car wash", icon: "car" },
  { href: "/messages", label: "Chats", icon: "chat" },
  { href: "/account", label: "Account", icon: "user" },
];

/** Customer bottom tabs from the mobile designs. */
export function BottomTabs() {
  return <TabBar tabs={TABS} />;
}
