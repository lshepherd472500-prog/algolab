import { goBack } from '../app/router';

/** 顶栏返回按钮：回到上一个访问过的页面，没有历史就回算法库 */
export function BackButton() {
  return (
    <button
      type="button"
      className="back-btn"
      onClick={goBack}
      onMouseDown={(e) => e.preventDefault()}
      title="返回上一页"
      aria-label="返回上一页"
    >
      ←
    </button>
  );
}
