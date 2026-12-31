// Every screen of the app in one list: the side menu, the phone's bottom bar, the account menu and
// "Search or jump to" all read it.
import {
  CloudIcon,
  CropIcon,
  CrownIcon,
  FileBracesIcon,
  ChartColumnIcon,
  HouseIcon,
  ImageIcon,
  IndianRupeeIcon,
  LifeBuoyIcon,
  PackageIcon,
  ReceiptTextIcon,
  ScanSearchIcon,
  ShirtIcon,
  SmartphoneIcon,
  StoreIcon,
  TagsIcon,
  UserRoundIcon,
  WandSparklesIcon,
} from 'lucide-react';
import { UsersIcon } from '../ui/icons';

// match: the route names that light the item up. words: what else people may type to find it.
export const PAGES = {
  home: { path: '/dashboard', label: 'Home', Icon: HouseIcon, match: ['dashboard'], words: 'dashboard start' },
  bills: {
    path: '/',
    label: 'Bills & GST',
    Icon: ReceiptTextIcon,
    match: ['bills', 'bill', 'edit', 'new', 'parties', 'items', 'reports'],
    words: 'billing invoice estimate',
  },
  pnl: { path: '/pnl', label: 'Profit & Loss', short: 'Profit', Icon: IndianRupeeIcon, match: ['pnl'], words: 'p&l reconcile returns payment' },
  labels: { path: '/labels', label: 'Labels & packing', short: 'Labels', Icon: TagsIcon, match: ['labels'], words: 'sort shipping chart' },
  crop: { path: '/crop', label: 'Label cropper', Icon: CropIcon, match: ['crop'], words: 'cut size' },
  photos: { path: '/lowship', label: 'Product photos', Icon: ImageIcon, match: ['lowship'], words: 'image low shipping' },
  autolist: { path: '/autolist', label: 'Auto listing', Icon: WandSparklesIcon, match: ['autolist'], words: 'meesho catalogue form' },
  listing: { path: '/listing', label: 'Meesho listing', Icon: ShirtIcon, match: ['listing'], words: 'bulk catalogue excel' },
  lens: { path: '/lens', label: 'Meesho Lens', Icon: ScanSearchIcon, match: ['lens'], words: 'competitor price research' },
  parties: { path: '/parties', label: 'Parties', Icon: UsersIcon, match: ['parties'], words: 'customers buyers' },
  items: { path: '/items', label: 'Items', Icon: PackageIcon, match: ['items'], words: 'products hsn stock' },
  reports: { path: '/reports', label: 'GST summary', Icon: ChartColumnIcon, match: ['reports'], words: 'tax report hsn' },
  gstr1: { path: '/gstr1', label: 'GSTR-1 file', Icon: FileBracesIcon, match: ['gstr1'], words: 'gst return filing' },
  account: { path: '/account', label: 'My account', Icon: UserRoundIcon, match: ['account'], words: 'profile login password' },
  shop: { path: '/shop', label: 'Shop details', Icon: StoreIcon, match: ['shop'], words: 'gstin address logo bank backup settings' },
  shops: { path: '/shops', label: 'Shops & cloud backup', Icon: CloudIcon, match: ['shops'], words: 'sync gstin' },
  plan: { path: '/plan', label: 'Plan', Icon: CrownIcon, match: ['plan'], words: 'pro price payment' },
  app: { path: '/app', label: 'Get the app', Icon: SmartphoneIcon, match: ['app'], words: 'android install phone' },
  support: { path: '/support', label: 'Help & support', Icon: LifeBuoyIcon, match: ['support'], words: 'ticket chat assistant' },
};

export const SIDE_GROUPS = [
  { items: ['home'] },
  { title: 'Daily work', items: ['bills', 'gstr1', 'pnl', 'labels', 'crop'] },
  { title: 'Catalogue', items: ['photos', 'autolist', 'listing', 'lens'] },
];
export const ACCOUNT_ITEMS = ['account', 'shop', 'shops', 'plan', 'app'];
export const isOn = (page, route) => page.match.includes(route.name);
