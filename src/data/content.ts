import type { Coupon, ShippingAddress, StoreLocation } from '../types/mall.js';

export interface HeroSlide {
  id: string;
  brandBadge: string;
  headline: string;
  subheadline: string;
  ctaLabel: string;
  image: string;
  filter: {
    title: string;
    onlyNew?: boolean;
    categoryGroup?: 'racing' | 'girls' | 'boys' | 'women' | 'men' | 'gear' | 'pickleball';
    brandId?: string;
  };
}

export const HERO_SLIDES: HeroSlide[] = [
  {
    id: 'parka-2026',
    brandBadge: 'ZOKE 洲克 · 2026冬季泳池系列',
    headline: '加绒长棉服',
    subheadline: '起水就能穿 · 防风速干保暖科技',
    ctaLabel: '立即选购',
    image: '/images/hero-parka.jpg',
    filter: { title: '2026 新品专区', onlyNew: true },
  },
  {
    id: 'racing-pro',
    brandBadge: 'Speedo & arena · 国际泳联认证',
    headline: '极速流光竞速服',
    subheadline: '紫向荣耀 · 低阻高压缩比赛战袍',
    ctaLabel: '进入快速泳装',
    image: '/images/hero-racing.jpg',
    filter: { title: '快速泳装专区', categoryGroup: 'racing' },
  },
  {
    id: 'gear-season',
    brandBadge: '专业常训队推荐器材',
    headline: '寒假特训装备季',
    subheadline: '脚蹼 / 呼吸管 / 镀膜泳镜 满300减40',
    ctaLabel: '查看训练装备',
    image: '/images/promo-warmpants.jpg',
    filter: { title: '游泳训练装备', categoryGroup: 'gear' },
  },
];

export const DEFAULT_ADDRESSES: ShippingAddress[] = [
  {
    id: 'addr-1',
    name: '林思远',
    phone: '138****6029',
    region: '四川省 成都市 武侯区',
    detail: '奥体中心北门锦悦路88号 3栋1204',
    isDefault: true,
  },
  {
    id: 'addr-2',
    name: '陈教练（少儿泳队）',
    phone: '139****4180',
    region: '重庆市 渝北区',
    detail: '金开大道游泳健身中心B馆器材室',
  },
];

export const INITIAL_COUPONS: Coupon[] = [
  {
    id: 'cpn-welcome-20',
    title: '全场通用满减券',
    subtitle: '含新品及IP联名款可用',
    amount: 20,
    minSpend: 199,
    expiresAt: '2027-01-31',
    used: false,
  },
  {
    id: 'cpn-gear-30',
    title: '训练装备专享券',
    subtitle: '泳镜/脚蹼/呼吸管适用',
    amount: 30,
    minSpend: 260,
    expiresAt: '2027-01-31',
    used: false,
  },
];

export const MEMBER_WELCOME_COUPON: Coupon = {
  id: 'cpn-vip-50',
  title: '会员激活专属礼券',
  subtitle: '激活即赠 · 全场无品牌限制',
  amount: 50,
  minSpend: 399,
  expiresAt: '2027-03-31',
  used: false,
};

export const STORE_LOCATIONS: StoreLocation[] = [
  {
    id: 'st-cd-1',
    name: '跃浪体育 · 成都猛追湾游泳馆旗舰店',
    city: '成都',
    address: '成都市成华区猛追湾街22号游泳中心一楼西侧',
    hours: '09:00 - 21:00',
    distance: '1.2 km',
    phone: '028-8431-9088',
    services: ['专业鲨鱼皮试穿', '队服印字定制', '泳镜度数验配'],
  },
  {
    id: 'st-cd-2',
    name: '跃浪体育 · 高新奥体中心体验馆',
    city: '成都',
    address: '成都市高新区天府四街大源体育公园2号馆106',
    hours: '09:30 - 21:30',
    distance: '5.8 km',
    phone: '028-8519-3320',
    services: ['匹克球试打', '少儿装备选码', '线上订门店自提'],
  },
  {
    id: 'st-cq-1',
    name: '跃浪体育 · 重庆奥体游泳馆专柜',
    city: '重庆',
    address: '重庆市九龙坡区袁家岗奥体中心游泳跳水馆入口处',
    hours: '09:00 - 20:30',
    distance: '286 km',
    phone: '023-6861-5519',
    services: ['俱乐部团购接待', '专业器材团采'],
  },
  {
    id: 'st-xa-1',
    name: '跃浪体育 · 西安奥体中心旗舰馆',
    city: '西安',
    address: '西安市国际港务区奥体大道游泳跳水馆南门商业区',
    hours: '09:30 - 20:30',
    distance: '642 km',
    phone: '029-8807-4128',
    services: ['竞赛装备试穿', '长训队装备补给'],
  },
];

export const POINTS_MALL_ITEMS = [
  {
    id: 'pm-1',
    title: '防雾泳镜专用喷剂 15ml',
    points: 180,
    stock: 46,
    image: '/images/prod-goggles.jpg',
    tag: '热兑',
  },
  {
    id: 'pm-2',
    title: '跃浪硅胶防水耳塞鼻夹套装',
    points: 120,
    stock: 82,
    image: '/images/prod-swim-cap.jpg',
    tag: '实用',
  },
  {
    id: 'pm-3',
    title: '全场满299减40元大额券',
    points: 250,
    stock: 99,
    image: '/images/hero-racing.jpg',
    tag: '超值',
    couponAmount: 40,
    couponMinSpend: 299,
  },
  {
    id: 'pm-4',
    title: '专业干湿分离网眼训练背袋',
    points: 420,
    stock: 19,
    image: '/images/prod-fins.jpg',
    tag: '限量',
  },
];

export const SWIM_ARTICLES = {
  news: [
    {
      id: 'n1',
      title: '2026 全国青少年冬季游泳锦标赛器材合规指南发布',
      date: '2026-12-10',
      reads: '3,842',
      summary: '新版赛规明确 U12 组别仅允许穿着非覆膜抗氯训练款泳衣，U14 及以上组别可使用带认证标识的竞速连体泳衣。',
    },
    {
      id: 'n2',
      title: '西南区游泳俱乐部冬季长训团购补贴计划开启',
      date: '2026-12-04',
      reads: '2,190',
      summary: '满 15 套起享专属队服印制与起水保暖棉服团购阶梯价，最快 72 小时直发全国训练基地。',
    },
    {
      id: 'n3',
      title: 'JOOLA 优拉 2026 碳纤维匹克球拍西南巡回体验日回顾',
      date: '2026-11-26',
      reads: '1,655',
      summary: '跨界陆地体能与手眼协调训练，越来越多游泳俱乐部将匹克球纳入课余热身项目。',
    },
  ],
  tips: [
    {
      id: 't1',
      title: '如何给孩子挑选合适尺码的快速泳衣？教练总结 3 步法',
      date: '装备干货',
      reads: '6,420',
      summary: '竞速泳衣看重贴合压缩感，先测身高与胸臀围，日常训练建议比比赛尺码大一码，兼顾舒适度与耐用性。',
    },
    {
      id: 't2',
      title: '泳镜起雾别用手擦！正确清洗和防雾层保养技巧',
      date: '养护攻略',
      reads: '5,108',
      summary: '新泳镜内壁自带亲水防雾镀层，下水前用冷水轻润即可，切忌手指摩擦或用热水冲洗。',
    },
    {
      id: 't3',
      title: '短脚蹼 vs 长脚蹼：少儿打腿专项训练该怎么选？',
      date: '器材选型',
      reads: '4,290',
      summary: '短硅胶脚蹼能保持接近真实自由泳频率的打腿节奏，保护脚踝，适合 7 岁以上青少年日常打腿强化。',
    },
  ],
};

export const COMPANY_HONORS = [
  { year: '1997-2026', title: '专注水运动 29 年', sub: '西南/西北核心总代' },
  { year: 'TOP 10', title: '一线品牌官方授权', sub: '正品防伪可溯源' },
  { year: '300+', title: '合作游泳俱乐部', sub: '队服全案定制服务' },
];
