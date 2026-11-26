/** 使用指南的静态内容 */

export interface GuidePath {
  kicker: string;
  title: string;
  desc: string;
  href: string;
  action: string;
}

export const guidePaths: GuidePath[] = [
  {
    kicker: '01',
    title: '看一次执行',
    desc: '选一个算法，点播放。想停下按空格，想倒回去按 ←。伪代码高亮和变量会跟着一起退。',
    href: '#/lab/bubble',
    action: '打开工作台',
  },
  {
    kicker: '02',
    title: '读懂一个算法',
    desc: '详情页左边会自动演示一遍；右边是执行步骤，点哪一条，画布就跳到那一帧。',
    href: '#/a/merge',
    action: '看一个示例',
  },
  {
    kicker: '03',
    title: '比较两个算法',
    desc: '同一组输入，左右两边同时跑。下面是比较次数随规模变化的曲线，和一张横向对照表。',
    href: '#/compare',
    action: '打开对比台',
  },
];

export interface GuideAction {
  action: string;
  how: string;
  keys?: string[];
}

export const guideActions: GuideAction[] = [
  { action: '播放 / 暂停', how: '空格，或点中间那个 ▶', keys: ['Space'] },
  { action: '上一帧 / 下一帧', how: '两侧的 −1 与 +1', keys: ['←', '→'] },
  { action: '跳到任意一帧', how: '拖底部的进度条，松手即定位' },
  { action: '调速', how: '右下角切换 0.5x – 4x' },
  { action: '分享当前这一帧', how: '右上「分享这一帧」，链接里带 f=帧号' },
  { action: '导出报告', how: '右上「导出报告」，存成一张 PNG' },
];

export interface GuideTip {
  title: string;
  desc: string;
}

export const guideTips: GuideTip[] = [
  {
    title: '颜色是有含义的',
    desc: '红＝正在比较，橙＝正在交换，蓝＝正在写入（归并这类写回操作），紫＝枢轴或队列里的节点，绿＝已归位或已访问。看几帧就能对上。',
  },
  {
    title: '规模有上限：排序 64，图 12 个节点',
    desc: '这不是性能没调好。每一帧都存一份完整状态快照，规模再大帧数和内存都会失控，而演示价值并不会增加。',
  },
  {
    title: '用「启动.cmd」打开，别双击 index.html',
    desc: '浏览器不允许 file:// 加载模块脚本，双击会是一片白屏。用启动脚本起服务，或者部署到任意静态托管。',
  },
  {
    title: '链接里的 f 是帧号',
    desc: '#/lab/quick?in=5,3,8,1&f=87 打开就停在第 87 帧；把 f 删掉回到第一帧。同一个链接发给别人，看到的和你完全一样。',
  },
  {
    title: '拖动进度条会暂停播放',
    desc: '这是故意的——你要对着某一步细看，它不该自己往前跑。松手后按空格继续。',
  },
  {
    title: '详情页的步骤都能点',
    desc: '右侧每一条执行步骤对应一段伪代码，点它就跳到该行第一次出现的那一帧，省得自己拖。',
  },
  {
    title: '归并的「移动」不等于「交换」',
    desc: '归并是拷贝后写回，不是两两交换。所以它的计数项叫移动，数值比同规模的交换次数大得多，看表时别混。',
  },
  {
    title: '这些数字不是估的',
    desc: '计数由算法自己数出来，同一组输入任何时候算都得到同一个数，因此能和理论边界对上。耗时受机器和浏览器影响太大，不在展示范围内——完整口径见仓库里的 docs/METHOD.md。',
  },
  {
    title: '全部在本地计算',
    desc: '不上传任何数据，断网也能完整运行。分享链接只带输入定义和帧号，不含你的任何使用记录。',
  },
];
