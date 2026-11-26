/** 参考页的静态内容：复杂度速查表 + 术语表 */

export interface ComplexityRow {
  id: string;
  name: string;
  best: string;
  avg: string;
  worst: string;
  space: string;
  stable: string;
  inplace: string;
  note: string;
}

export const complexityRows: ComplexityRow[] = [
  {
    id: 'bubble',
    name: '冒泡排序',
    best: 'O(n²)',
    avg: 'O(n²)',
    worst: 'O(n²)',
    space: 'O(1)',
    stable: '稳定',
    inplace: '原地',
    note: '标准版比较次数恒为 n(n-1)/2；加提前退出后有序输入可降到 O(n)',
  },
  {
    id: 'quick',
    name: '快速排序',
    best: 'O(n log n)',
    avg: 'O(n log n)',
    worst: 'O(n²)',
    space: 'O(log n)',
    stable: '不稳定',
    inplace: '原地',
    note: 'Lomuto 分区在已排序输入上退化：n=64 时比较 2016 次，与冒泡相同',
  },
  {
    id: 'merge',
    name: '归并排序',
    best: 'O(n log n)',
    avg: 'O(n log n)',
    worst: 'O(n log n)',
    space: 'O(n)',
    stable: '稳定',
    inplace: '非原地',
    note: '比较次数有确界：n=64 时 192（最好）到 321（最坏），随机输入约 260–320',
  },
  {
    id: 'bfs',
    name: '广度优先搜索',
    best: 'O(V + E)',
    avg: 'O(V + E)',
    worst: 'O(V + E)',
    space: 'O(V)',
    stable: '—',
    inplace: '—',
    note: '无权图上的最短路；每个节点只入队一次，每条边只检查两次',
  },
  {
    id: 'dijkstra',
    name: 'Dijkstra',
    best: 'O(V² + E)',
    avg: 'O(V² + E)',
    worst: 'O(V² + E)',
    space: 'O(V)',
    stable: '—',
    inplace: '—',
    note: '本实现用线性扫描选最小，V ≤ 12；换成二叉堆是 O((V+E) log V)',
  },
];

export interface GlossaryEntry {
  term: string;
  en: string;
  desc: string;
}


export const glossary: GlossaryEntry[] = [
  {
    term: '比较次数',
    en: 'comparisons',
    desc: '两个元素相互比较的总次数。与「交换次数」不同，它由算法结构决定，通常可以精确推导。',
  },
  {
    term: '交换 / 移动次数',
    en: 'swaps / moves',
    desc: '改变数组元素位置的次数。交换型算法（冒泡、快排）用 swap，写回型算法（归并）用 move。',
  },
  {
    term: '原地排序',
    en: 'in-place',
    desc: '只使用 O(1) 或 O(log n) 的额外空间。归并需要 O(n) 辅助数组，所以不是原地排序。',
  },
  {
    term: '稳定排序',
    en: 'stable',
    desc: '相等元素排序后保持原有的相对顺序。归并稳定，快排、堆排不稳定。',
  },
  {
    term: '上界 / 下界',
    en: 'upper / lower bound',
    desc: '某一类输入的比较次数的最大值和最小值。例如归并 n=64 是 [192, 321]。',
  },
  {
    term: '最坏情况',
    en: 'worst case',
    desc: '在所有合法输入中表现最差的那一个。快排的最坏情况是每次枢轴都取到极值。',
  },
  {
    term: '退化',
    en: 'degenerate',
    desc: '算法在特定输入下复杂度劣化。Lomuto 快排在已排序输入上退化到 O(n²)。',
  },
  {
    term: '枢轴',
    en: 'pivot',
    desc: '快排分区时的基准元素。分区后它左侧全部更小、右侧全部更大，位置就此确定。',
  },
  {
    term: '分区',
    en: 'partition',
    desc: '把区间重排成「小于枢轴 / 枢轴 / 不小于枢轴」三段的过程。',
  },
  {
    term: 'Lomuto 分区',
    en: 'Lomuto partition',
    desc: '单游标扫描的分区方案，枢轴取末元素。写法简单，但对有序输入会退化。',
  },
  {
    term: '分治',
    en: 'divide and conquer',
    desc: '把问题拆成规模更小的同类子问题，分别求解后合并。归并排序是典型分治。',
  },
  {
    term: '帧',
    en: 'frame',
    desc: '本项目的最小执行单位：一条伪代码行 + 一份完整状态快照 + 计数。播放器只是索引帧数组。',
  },
  {
    term: '帧寻址',
    en: 'frame addressing',
    desc: '用 URL 里的 f 参数直接定位到某一帧。前提是帧生成必须是纯函数，同输入必然同序列。',
  },
  {
    term: '纯函数约束',
    en: 'purity',
    desc: 'build() 内禁用 Math.random 与 Date.now，随机数只能由 seed 派生。这条换来了可复现的分享链接。',
  },
  {
    term: '确定性计数',
    en: 'deterministic count',
    desc: '同一输入必然同一结果的统计量。可以预生成、可以当测试断言，和墙钟耗时相对。',
  },
  {
    term: '邻接表',
    en: 'adjacency list',
    desc: '图的存储方式：每个节点存一份邻居列表。本项目的顺序与边声明顺序一致，保证帧序列可复现。',
  },
  {
    term: '松弛',
    en: 'relax',
    desc: '若 dist[u] + w(u,v) < dist[v]，就更新 dist[v] 并记下前驱。Dijkstra 的核心操作。',
  },
  {
    term: '前驱表',
    en: 'predecessor map',
    desc: '记录每个节点是从哪个节点走过来的。收尾时从终点顺着前驱回溯，就得到最短路径。',
  },
];
