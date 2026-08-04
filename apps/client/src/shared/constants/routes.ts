/** 全局路由常量，统一管理所有页面路径 */
export const ROUTES = {
  home: '/',
  ziwei: '/ziwei',
  mingPan: '/ming-pan',
  liuyao: '/liuyao',
  meihua: '/meihua',
  bazi: '/bazi',
  hehun: '/hehun',
  jiaqu: '/jiaqu',
  download: '/download',
  about: '/about',
  mine: '/mine',
} as const;

/** 顶部 6 功能页路径顺序（用于移动端左右滑动切页，AppShell 会引用） */
export const FUNCTION_PATHS: string[] = [
  ROUTES.ziwei, ROUTES.liuyao, ROUTES.meihua, ROUTES.bazi, ROUTES.hehun, ROUTES.jiaqu,
];
