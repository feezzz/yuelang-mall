import { BRANDS } from '../../src/data/brands.ts';
import { HERO_SLIDES, INITIAL_COUPONS } from '../../src/data/content.ts';
import { PRODUCTS } from '../../src/data/products.ts';

export const SEED_BRANDS = BRANDS;
export const SEED_BANNERS = HERO_SLIDES;
export const SEED_PRODUCTS = PRODUCTS;
export const SEED_COUPONS = INITIAL_COUPONS;

export const SEED_EXTRA_MEMBERS = [
  {
    id: 'member-coach-chen',
    openid: 'wx_openid_coach_chen_01',
    nickname: '陈教练 · 猛追湾泳队',
    phone: '139****4180',
    is_activated: 1,
    level_name: '跃浪黑金会员',
    discount_rate: 0.95,
    points: 680,
    checked_in_date: '',
    check_in_streak: 4,
    is_distributor: 1,
  },
  {
    id: 'member-zhou-min',
    openid: 'wx_openid_zhou_min_02',
    nickname: '周敏妈妈',
    phone: '136****8821',
    is_activated: 1,
    level_name: '跃浪黑金会员',
    discount_rate: 0.95,
    points: 240,
    checked_in_date: '',
    check_in_streak: 2,
    is_distributor: 0,
  },
];

export const SEED_ORDERS = [
  {
    id: 'YL202612159031',
    member_id: 'member-coach-chen',
    status: 'to_ship',
    subtotal: 848,
    discount: 42.4,
    coupon_discount: 30,
    total: 775.6,
    address_name: '陈教练（少儿泳队）',
    address_phone: '139****4180',
    address_region: '重庆市 渝北区',
    address_detail: '金开大道游泳健身中心B馆器材室',
    carrier: '',
    tracking_no: '',
    remark: '请附带1份队服尺码对照表',
    refund_reason: '',
    created_at: '2026-12-15 16:42',
    items: [
      {
        product_id: 'p-racing-w01',
        title: 'Speedo速比涛 极速流光系列专业竞赛连体五分快速泳衣 国际泳联认证抗氯',
        image: '/images/prod-tech-suit-women.jpg',
        color: '极光紫拼深海蓝',
        size: 'M (30)',
        unit_price: 689,
        quantity: 1,
      },
      {
        product_id: 'p-fins-01',
        title: 'ZOKE洲克 教练推荐专业游泳训练短脚蹼 液态硅胶防磨脚自由泳打腿神器',
        image: '/images/prod-fins.jpg',
        color: '深海蓝',
        size: '36-38码',
        unit_price: 159,
        quantity: 1,
      },
    ],
  },
  {
    id: 'YL202612148112',
    member_id: 'member-zhou-min',
    status: 'to_receive',
    subtotal: 508,
    discount: 25.4,
    coupon_discount: 20,
    total: 462.6,
    address_name: '周敏',
    address_phone: '136****8821',
    address_region: '四川省 成都市 高新区',
    address_detail: '天府二街鹭洲国际 2栋903',
    carrier: '顺丰速运',
    tracking_no: 'SF1689520918',
    remark: '',
    refund_reason: '',
    created_at: '2026-12-14 11:18',
    items: [
      {
        product_id: 'p-parka-01',
        title: 'ZOKE洲克 2026新款起水加绒长款防水保暖棉服 男女童通用泳池换衣斗篷',
        image: '/images/hero-parka.jpg',
        color: '活力橘拼深蓝',
        size: '140cm',
        unit_price: 369,
        quantity: 1,
      },
      {
        product_id: 'p-girl-01',
        title: 'ZOKE洲克 女童专业训练连体三角泳衣 抗氯速干赤兔系列少儿游泳队服',
        image: '/images/prod-kids-girl-suit.jpg',
        color: '元气珊瑚红',
        size: '140cm',
        unit_price: 139,
        quantity: 1,
      },
    ],
  },
  {
    id: 'YL202612127405',
    member_id: 'member-zhou-min',
    status: 'refund',
    subtotal: 149,
    discount: 7.45,
    coupon_discount: 0,
    total: 141.55,
    address_name: '周敏',
    address_phone: '136****8821',
    address_region: '四川省 成都市 高新区',
    address_detail: '天府二街鹭洲国际 2栋903',
    carrier: '顺丰速运',
    tracking_no: 'SF1689411209',
    remark: '',
    refund_reason: '买错近视度数，希望退款重拍400度',
    created_at: '2026-12-12 20:05',
    items: [
      {
        product_id: 'p-goggles-01',
        title: 'SWANS史旺斯 竞技电镀防雾防UV专业泳镜 高清大框不漏水比赛训练通用',
        image: '/images/prod-goggles.jpg',
        color: '极光蓝绿镀膜/亮黄带',
        size: '近视200度',
        unit_price: 149,
        quantity: 1,
      },
    ],
  },
];

export const SEED_GROUP_BUY_LEADS = [
  {
    id: 'lead-1001',
    org_name: '成都锦城青少年游泳俱乐部',
    contact: '138****9912（王领队）',
    quantity_range: '50 套以上',
    status: 'new',
    admin_note: '',
    created_at: '2026-12-16 15:20',
  },
  {
    id: 'lead-1002',
    org_name: '西安曲江第一中学游泳校队',
    contact: '186****3307（李老师）',
    quantity_range: '20-50 套',
    status: 'contacted',
    admin_note: '已发送 ZOKE 棉服+抗氯五分队服阶梯报价单',
    created_at: '2026-12-14 09:45',
  },
];

export const SEED_DISTRIBUTORS = [
  {
    id: 'dist-1001',
    member_id: 'member-zhou-min',
    name: '周敏',
    phone: '136****8821',
    team: '高新泳妈团购群主',
    status: 'pending',
    commission_rate: 0.08,
    created_at: '2026-12-16 10:12',
  },
];
