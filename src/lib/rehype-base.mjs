// 마크다운 본문의 루트 상대 경로(/uploads/... 등)에 사이트 base 경로를 붙이는 rehype 플러그인
export default function rehypeBase({ base = '' } = {}) {
  const prefix = base.replace(/\/$/, '');
  const fix = (v) =>
    typeof v === 'string' && v.startsWith('/') && !v.startsWith('//') && prefix && !v.startsWith(prefix + '/')
      ? prefix + v
      : v;
  const walk = (node) => {
    if (node.type === 'element' && node.properties) {
      for (const key of ['src', 'href']) {
        if (key in node.properties) node.properties[key] = fix(node.properties[key]);
      }
    }
    if (node.children) node.children.forEach(walk);
  };
  return (tree) => walk(tree);
}
