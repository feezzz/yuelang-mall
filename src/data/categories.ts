import type { AudienceGroup, IpCollection } from '../types/mall.js';

export const IP_COLLECTIONS: IpCollection[] = [
  {
    id: 'pony',
    name: '小马宝莉',
    subtitle: '童趣虹彩联名',
    bgColor: '#FDF2F8',
    accentColor: '#EC4899',
    tag: '人气',
  },
  {
    id: 'kuromi',
    name: '酷洛米',
    subtitle: '暗黑甜酷限定',
    bgColor: '#F5F3FF',
    accentColor: '#7C3AED',
    tag: '爆款',
  },
  {
    id: 'pochacco',
    name: '帕恰狗',
    subtitle: '元气训练系列',
    bgColor: '#F0F9FF',
    accentColor: '#0284C7',
  },
  {
    id: 'melody',
    name: '美乐蒂',
    subtitle: '粉漾少女联名',
    bgColor: '#FFF1F2',
    accentColor: '#F43F5E',
  },
  {
    id: 'hangyodon',
    name: '人鱼汉顿',
    subtitle: '趣萌泳池搭档',
    bgColor: '#ECFEFF',
    accentColor: '#0891B2',
  },
  {
    id: 'chiikawa',
    name: 'Speedo | 吉伊',
    subtitle: '萌趣水感限定',
    bgColor: '#FEFCE8',
    accentColor: '#CA8A04',
    tag: '新品',
  },
  {
    id: 'dragon',
    name: '龙腾系列',
    subtitle: '国风竞技战袍',
    bgColor: '#FEF2F2',
    accentColor: '#B91C1C',
  },
  {
    id: 'club-pro',
    name: '特训专供',
    subtitle: '俱乐部定制款',
    bgColor: '#EEF2FF',
    accentColor: '#1D4ED8',
  },
  {
    id: 'cute-pack',
    name: '小可爱系列',
    subtitle: '低龄启蒙泳装',
    bgColor: '#FAF5FF',
    accentColor: '#9333EA',
  },
  {
    id: 'cinnamoroll',
    name: '玉桂狗',
    subtitle: '云朵轻柔系列',
    bgColor: '#EFF6FF',
    accentColor: '#2563EB',
  },
];

export interface HomeShelfItem {
  label: string;
  image: string;
  subCategory?: string;
  isAll?: boolean;
}

export interface HomeShelf {
  id: AudienceGroup;
  title: string;
  items: HomeShelfItem[];
}

export const HOME_SHELVES: HomeShelf[] = [
  {
    id: 'racing',
    title: '快速泳装',
    items: [
      { label: 'ALL全部', image: '/images/hero-racing.jpg', isAll: true },
      { label: '快速泳衣', image: '/images/prod-tech-suit-women.jpg', subCategory: '快速泳衣' },
      { label: '快速泳裤', image: '/images/prod-jammer-men.jpg', subCategory: '快速泳裤' },
      { label: '快速泳帽', image: '/images/prod-swim-cap.jpg', subCategory: '快速泳帽' },
    ],
  },
  {
    id: 'girls',
    title: '女童专区',
    items: [
      { label: '快速泳衣', image: '/images/prod-tech-suit-women.jpg', subCategory: '快速泳衣' },
      { label: '三角泳衣', image: '/images/prod-kids-girl-suit.jpg', subCategory: '三角泳衣' },
      { label: '平角泳衣', image: '/images/prod-kids-girl-suit.jpg', subCategory: '平角泳衣' },
      { label: '五分泳衣', image: '/images/prod-tech-suit-women.jpg', subCategory: '五分泳衣' },
      { label: '休闲系列', image: '/images/prod-casual-women.jpg', subCategory: '休闲系列' },
    ],
  },
  {
    id: 'boys',
    title: '男童专区',
    items: [
      { label: '快速泳裤', image: '/images/prod-jammer-men.jpg', subCategory: '快速泳裤' },
      { label: '男童套装', image: '/images/prod-kids-boy-set.jpg', subCategory: '男童套装' },
      { label: '三角泳裤', image: '/images/prod-jammer-men.jpg', subCategory: '三角泳裤' },
      { label: '平角泳裤', image: '/images/prod-kids-boy-set.jpg', subCategory: '平角泳裤' },
      { label: '五分泳裤', image: '/images/prod-jammer-men.jpg', subCategory: '五分泳裤' },
    ],
  },
  {
    id: 'women',
    title: '女士专区',
    items: [
      { label: '快速泳衣', image: '/images/prod-tech-suit-women.jpg', subCategory: '快速泳衣' },
      { label: '三角泳衣', image: '/images/prod-kids-girl-suit.jpg', subCategory: '三角泳衣' },
      { label: '平角泳衣', image: '/images/prod-tech-suit-women.jpg', subCategory: '平角泳衣' },
      { label: '五分泳衣', image: '/images/prod-tech-suit-women.jpg', subCategory: '五分泳衣' },
      { label: '时尚休闲', image: '/images/prod-casual-women.jpg', subCategory: '时尚休闲' },
    ],
  },
  {
    id: 'men',
    title: '男士专区',
    items: [
      { label: '快速泳裤', image: '/images/prod-jammer-men.jpg', subCategory: '快速泳裤' },
      { label: '平角泳裤', image: '/images/prod-jammer-men.jpg', subCategory: '平角泳裤' },
      { label: '五分泳裤', image: '/images/prod-jammer-men.jpg', subCategory: '五分泳裤' },
      { label: '专业泳镜', image: '/images/prod-goggles.jpg', subCategory: '专业泳镜' },
      { label: '训练装备', image: '/images/prod-fins.jpg', subCategory: '训练脚蹼' },
    ],
  },
];

export interface CategorySidebarItem {
  id: string;
  label: string;
  type: 'new' | 'ip' | 'brand' | 'gear' | 'pickleball';
  brandId?: string;
}

export const CATEGORY_SIDEBAR: CategorySidebarItem[] = [
  { id: 'new', label: '新品上新', type: 'new' },
  { id: 'ip', label: '热销IP', type: 'ip' },
  { id: 'speedo', label: '速比涛', type: 'brand', brandId: 'speedo' },
  { id: 'arena', label: '阿瑞娜', type: 'brand', brandId: 'arena' },
  { id: 'zoke', label: '洲克', type: 'brand', brandId: 'zoke' },
  { id: 'lining', label: '李宁', type: 'brand', brandId: 'lining' },
  { id: 'anta', label: '安踏', type: 'brand', brandId: 'anta' },
  { id: 'yuelang', label: '跃浪自有', type: 'brand', brandId: 'yuelang' },
  { id: 'qiyuwang', label: '旗鱼王', type: 'brand', brandId: 'qiyuwang' },
  { id: 'balneaire', label: '范德安', type: 'brand', brandId: 'balneaire' },
  { id: 'swans', label: 'SWANS', type: 'brand', brandId: 'swans' },
  { id: 'gear', label: '训练装备', type: 'gear' },
  { id: 'pickleball', label: '匹克球', type: 'pickleball' },
];
